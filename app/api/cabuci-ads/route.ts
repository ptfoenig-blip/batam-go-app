import { capacityStart, capacitySettle, CapacityUploadError } from '../../lib/cabuci-capacity-upload-s5c';
import {empty as tickerEmpty,validate as tickerValidate,eligible as tickerEligible} from '../../lib/cabuci-ticker-v1521';
import { v151Active, v151DirectBlocked, v151DownstreamActor } from '../../lib/cabuci-admin-session-v151';
import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import {inspectCabuciMp4} from "../../lib/cabuci-mp4-inspect-v1521d4b4b2";
import { activeCampaign, validCampaign, DISTRICT_TARGETS, CATEGORY_TARGETS, FORMATS, THEMES, PLACEMENTS, TARGETS, MAX_IMAGE_BYTES, MAX_CAMPAIGNS, SLOT_POLICY_FIELDS, DEFAULT_SLOT_POLICY, validSlotPolicy } from "../../cabuci-advertising";
import type { Campaign } from "../../cabuci-advertising";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// V12.7.1: a literal projection preserves Supabase select type inference.
// Keep in sync with the shared TARGETING_FIELDS projection.
const TARGETING_FIELDS = "id,format,theme,placement,title,description,cta,target,priority,enabled,archived,starts_at,ends_at,updated_at,image_hash,audience_district,audience_category,frequency_cap";
const TABLE = "cabuci_ad_campaigns";
const POLICY_TABLE = "cabuci_ad_slot_policy";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers });
class ApiError extends Error { constructor(message: string, public status = 400) { super(message); } }
// V12.2: explicit Supabase gateway credentials; never forward caller JWT to the privileged client.
function env(name: string) {
 const v = process.env[name]?.trim();
 if (!v) throw new ApiError(`Konfigurasi V12 ${name} belum tersedia.`, 503);
 return v;
}
function keyKind(key: string): "SECRET" | "PUBLISHABLE" | "LEGACY_SERVICE_ROLE" | "LEGACY_ANON" | "UNKNOWN" {
 if (key.startsWith("sb_secret_") && key.length > 10) return "SECRET";
 if (key.startsWith("sb_publishable_") && key.length > 15) return "PUBLISHABLE";
 try {
  const parts = key.split(".");
  if (parts.length === 3) {
   const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
   if (payload.role === "service_role") return "LEGACY_SERVICE_ROLE";
   if (payload.role === "anon") return "LEGACY_ANON";
  }
 } catch { /* format check only; Supabase verifies credentials */ }
 return "UNKNOWN";
}
function gatewayClient(privileged: boolean) {
 const url = env("CABUCI_ADS_SUPABASE_URL");
 const key = env(privileged ? "CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY" : "CABUCI_ADS_SUPABASE_ANON_KEY");
 const kind = keyKind(key);
 if (privileged ? kind !== "SECRET" && kind !== "LEGACY_SERVICE_ROLE" : kind !== "PUBLISHABLE" && kind !== "LEGACY_ANON") {
  throw new ApiError(privileged ? "Konfigurasi SERVICE_ROLE_KEY bukan Secret Key/service_role yang valid." : "Konfigurasi ANON_KEY bukan Publishable Key/anon yang valid.", 503);
 }
 let base: URL;
 try { base = new URL(url); } catch { throw new ApiError("URL Supabase tidak valid.", 503); }
 if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || base.pathname !== "/") throw new ApiError("URL Supabase harus berupa HTTPS Project URL tanpa path tambahan.", 503);
 const opaque = kind === "SECRET" || kind === "PUBLISHABLE";
 const gatewayFetch: typeof fetch = async (input, init) => {
  const target = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (target.origin !== base.origin) throw new Error("Unexpected Supabase request origin");
  const h = new Headers(input instanceof Request ? input.headers : undefined);
  new Headers(init?.headers).forEach((v,k) => h.set(k,v));
  h.set("apikey", key);
  if (privileged) {
   if (opaque) h.delete("Authorization");
   else h.set("Authorization", `Bearer ${key}`);
  } else if (opaque && h.get("Authorization")?.replace(/^Bearer\s+/i, "") === key) {
   // Remove only SDK's API-key-as-Bearer fallback; keep real user JWTs.
   h.delete("Authorization");
  }
  return fetch(input, { ...init, headers: h, redirect: "error" });
 };
 return createClient(base.origin, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: gatewayFetch } });
}
function db() { return gatewayClient(true); }
function authClient() { return gatewayClient(false); }
function permitted(id: string) { return env("CABUCI_ADS_ADMIN_IDS").split(",").map(x => x.trim().toLowerCase()).includes(id.toLowerCase()); }
async function adminId(req: Request,operation?:unknown) {
 if(v151Active()){const actor=v151DownstreamActor(req,'ads',operation);if(!actor)throw new ApiError("Akses admin tidak diizinkan.",403);return actor;}
 const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if (!token) throw new ApiError("Login admin diperlukan.", 401);
 const { data, error } = await authClient().auth.getUser(token);
 if (error || !data.user) throw new ApiError("Sesi tidak valid atau telah berakhir. Login ulang.", 401);
 if (!permitted(data.user.id)) throw new ApiError("Akun tidak memiliki izin Advertising Admin.", 403);
 return data.user.id;
}
function fail(e: unknown) { if (e instanceof CapacityUploadError) return reply({error:e.message},e.status); if (e instanceof ApiError) return reply({ error: e.message }, e.status); console.error("CABUCI V12 unexpected operation failure"); return reply({ error: "Operasi advertising gagal. Periksa konfigurasi dan log server." }, 500); }
// Validate the returned shape rather than asserting SDK error types as campaigns.
function checkedCampaigns(value: unknown): Campaign[] {
 if (!Array.isArray(value) || !value.every(validCampaign)) throw new ApiError("Struktur data campaign tidak valid.", 503);
 return value;
}
const record = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== "object" || Array.isArray(v)) throw new ApiError("Data tidak valid."); return v as Record<string, unknown>; };
function text(v: unknown, max: number, required = true) { if (typeof v !== "string" || v.trim().length > max || (required && !v.trim())) throw new ApiError("Panjang teks tidak valid."); return v.trim(); }
function choice<T extends string>(v: unknown, values: readonly T[]): T { if (typeof v !== "string" || !values.includes(v as T)) throw new ApiError("Pilihan tidak valid."); return v as T; }
function date(v: unknown) { if (v === null || v === "") return null; if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(v) || !Number.isFinite(Date.parse(v))) throw new ApiError("Jadwal tidak valid."); return new Date(v).toISOString(); }
function jpeg(v: unknown) {
 if (typeof v !== "string" || v.length > 320000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(v)) throw new ApiError("Foto harus JPEG terkompresi.");
 const bytes = Buffer.from(v, "base64");
 if (bytes.length < 10 || bytes.length > MAX_IMAGE_BYTES || bytes.toString("base64") !== v || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 || bytes[bytes.length-2] !== 255 || bytes[bytes.length-1] !== 217) throw new ApiError("JPEG tidak valid atau terlalu besar.");
 return { image_data: v, image_hash: createHash("sha256").update(bytes).digest("hex") };
}
// CABUCI_SPONSOR_ADMIN_V135 — configuration only, no public delivery.
const SPONSOR_PLACEMENT_V135='cabuci_chat_sponsor_placements_v135';
function sponsorAdminPreview(req:Request){
 return process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&new URL(req.url).origin==='https://batam-go-app-git-staging-batam-go.vercel.app'&&process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')==='https://ovtkimgnklricbyyrvln.supabase.co';
}
function analyticsScope() { return process.env.VERCEL_ENV === "production" ? "production" : process.env.VERCEL_ENV === "preview" ? "preview" : "development"; }
function reportDate(v: unknown) {
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ApiError("Tanggal laporan tidak valid.");
 const t=Date.parse(v+"T00:00:00Z"); if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==v) throw new ApiError("Tanggal laporan tidak valid."); return v;
}
async function recordAnalytics(req: Request,body: Record<string,unknown>) {
 if(req.headers.get("sec-fetch-site") && req.headers.get("sec-fetch-site")!=="same-origin") throw new ApiError("Origin tidak diizinkan.",403);
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new ApiError("Format request tidak valid.",415);
 const origin=req.headers.get("origin");
 if(origin) { let host:string; try { const parsed=new URL(origin); if(!["https:","http:"].includes(parsed.protocol)) throw new Error(); host=parsed.host; } catch {throw new ApiError("Origin tidak valid.",403);} if(host!==new URL(req.url).host && host!==req.headers.get("host")) throw new ApiError("Origin tidak diizinkan.",403); }
 if(req.headers.get("sec-gpc")==="1"||req.headers.get("dnt")==="1") return reply({accepted:0});
 const visitor=body.visitor;
 if(typeof visitor!=="string"||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(visitor)) throw new ApiError("Visitor tidak valid.");
 if(!Array.isArray(body.events)||body.events.length<1||body.events.length>12) throw new ApiError("Batch analytics tidak valid.");
 const events=body.events.map(v=>{const e=record(v);return {id:text(e.id,80),kind:choice(e.kind,["impression","click"] as const),district:choice(e.district??"unknown",[...DISTRICT_TARGETS,"unknown"] as const),category:choice(e.category??"unknown",[...CATEGORY_TARGETS,"unknown"] as const)};});
 const hash=createHash("sha256").update("cabuci-v125:"+analyticsScope()+":"+visitor.toLowerCase()).digest("hex");
 const {data,error}=await db().rpc("cabuci_ad_record_events_v127",{p_scope:analyticsScope(),p_visitor:hash,p_events:events});
 if(error) throw new ApiError("Analytics belum tersedia.",503);
 return reply({accepted:data});
}
// CABUCI V14.5: staging-only delivery; private objects never exposed directly.
const popupPolicies='cabuci_popup_policy_v145',popupCampaigns='cabuci_popup_campaigns_v145';
const popupPublicFields='id,placement,queue_position,title,cta,target,priority,enabled,archived,starts_at,ends_at,audience_district,audience_category,frequency_cap,media_kind,updated_at';
const popupPolicyFields='placement,enabled,rotation,session_idle_seconds,allow_first_launch,interval_mode,min_interval_seconds,initial_browse_seconds,visible_seconds,max_per_session,max_per_day,updated_at';
// V14.5 popup analytics: a signed, short-lived delivery receipt, not a billing ledger.
const popupEventTable='cabuci_popup_events_v145';
const popupUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const popupMac=(s:string)=>createHmac('sha256',env('CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY')).update('cabuci-popup-v145:'+s).digest('base64url');
const popupHash=(s:string)=>createHmac('sha256',env('CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY')).update('cabuci-popup-preview:'+s).digest('hex');
function popupOptOut(req:Request){return req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1';}
function popupReceipt(req:Request,body:Record<string,unknown>,campaign:string,placement:string){
 if(popupOptOut(req)||!popupUuid(body.visitor)||!popupUuid(body.session))return null;
 const payload=Buffer.from(JSON.stringify({delivery_id:randomUUID(),campaign_id:campaign,placement,visitor_hash:popupHash('visitor:'+body.visitor),session_hash:popupHash('session:'+body.visitor+':'+body.session),iat:Date.now()})).toString('base64url');
 return payload+'.'+popupMac(payload);
}
async function popupRecordEvent(req:Request,body:Record<string,unknown>){
 if(!sponsorAdminPreview(req)||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('sec-fetch-site')==='cross-site')throw new ApiError('Tidak tersedia.',404);
 if(popupOptOut(req))return reply({ok:true,accepted:false});
 const kind=choice(body.kind,['impression','click','dismiss'] as const),token=text(body.receipt,1500);
 const parts=token.split('.');if(parts.length!==2||!parts.every(x=>/^[A-Za-z0-9_-]+$/.test(x)))throw new ApiError('Tanda penayangan tidak valid.',403);
 const mac=Buffer.from(popupMac(parts[0])),got=Buffer.from(parts[1]);if(mac.length!==got.length||!timingSafeEqual(mac,got))throw new ApiError('Tanda penayangan tidak valid.',403);
 let v:Record<string,unknown>;try{v=record(JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8')));}catch{throw new ApiError('Tanda penayangan tidak valid.',403);}
 const age=Date.now()-Number(v.iat),placement=choice(v.placement,['opening','floating'] as const);
 if(!popupUuid(v.delivery_id)||!popupUuid(v.campaign_id)||typeof v.visitor_hash!=='string'||! /^[a-f0-9]{64}$/.test(v.visitor_hash)||typeof v.session_hash!=='string'||! /^[a-f0-9]{64}$/.test(v.session_hash)||!Number.isFinite(age)||age<0||age>(kind==='impression'?300000:86400000)||(kind==='impression'&&age<1000))throw new ApiError('Tanda penayangan kedaluwarsa atau tidak valid.',403);
 const {error}=await db().from(popupEventTable).upsert({delivery_id:v.delivery_id,campaign_id:v.campaign_id,placement,visitor_hash:v.visitor_hash,session_hash:v.session_hash,kind,scope:'preview'},{onConflict:'delivery_id,kind',ignoreDuplicates:true});
 if(error)throw new ApiError('Statistik popup belum tersedia.',503);
 return reply({ok:true,accepted:true});
}
async function popupAnalyticsReport(client:ReturnType<typeof db>,body:Record<string,unknown>){
 const days=body.days;if(days!==1&&days!==7&&days!==30)throw new ApiError('Periode tidak valid.');
 const now=Date.now(),today=new Date(now+25200000).toISOString().slice(0,10),start=new Date(Date.parse(today+'T00:00:00Z')-25200000-(days-1)*86400000).toISOString(),end=new Date(now).toISOString();
 const names=await client.from(popupCampaigns).select('id,title,placement').eq('scope','preview').limit(201);
 if(names.error||!names.data||names.data.length>200)throw new ApiError('Daftar campaign belum tersedia.',503);
 type Counts={impression:number;click:number;dismiss:number};
 const blank=():Counts=>({impression:0,click:0,dismiss:0});
 const rows=names.data.map(c=>({...c,...blank()})),lookup=new Map(rows.map(c=>[c.id,c]));
 const totals={opening:blank(),floating:blank()};
 // Bounded report, never silently truncate a count. PostgREST pages are at most 500 rows.
 let seen=0;for(let offset=0;offset<=10000;offset+=500){
  const result=await client.from(popupEventTable).select('delivery_id,kind,campaign_id,placement').eq('scope','preview').gte('created_at',start).lte('created_at',end).order('delivery_id').order('kind').range(offset,offset+499);
  if(result.error||!result.data)throw new ApiError('Statistik popup belum tersedia.',503);
  seen+=result.data.length;if(seen>10000)throw new ApiError('Periode terlalu besar. Pilih periode lebih pendek.',422);
  for(const e of result.data){const p=choice(e.placement,['opening','floating'] as const),k=choice(e.kind,['impression','click','dismiss'] as const);totals[p][k]++;const c=lookup.get(e.campaign_id);if(c)c[k]++;}
  if(result.data.length<500)break;
 }
 return reply({ok:true,scope:'preview',days,start,end,totals,campaigns:rows,events:seen});
}
async function popupConfig(req:Request){
 if(!sponsorAdminPreview(req))throw new ApiError('Tidak tersedia.',404);
 const client=db();
 const [p,c]=await Promise.all([client.from(popupPolicies).select(popupPolicyFields).eq('scope','preview'),client.from(popupCampaigns).select(popupPublicFields).eq('scope','preview').eq('enabled',true).eq('archived',false).order('queue_position').limit(200)]);
 if(p.error||c.error||p.data?.length!==2||!c.data)throw new ApiError('Iklan belum tersedia.',503);
 const maps=await Promise.all([liveMmMap(client,'opening',c.data.filter(x=>x.placement==='opening').map(x=>x.id)),liveMmMap(client,'floating',c.data.filter(x=>x.placement==='floating').map(x=>x.id))]).catch(()=>null);
 const campaigns=c.data.filter(x=>activeCampaign(x)&&p.data!.some(y=>y.enabled&&y.placement===x.placement)).map(x=>{const mm=maps?.[x.placement==='opening'?0:1].get(x.id);return mm?{...x,mm}:x;}).filter(x=>x.media_kind||('mm' in x&&x.mm));
 return reply({ok:true,policies:p.data,campaigns});
}
async function popupDeliveryMedia(req:Request,body:Record<string,unknown>){
 if(!sponsorAdminPreview(req)||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('sec-fetch-site')==='cross-site')throw new ApiError('Tidak tersedia.',404);
 const id=text(body.id,36),version=text(body.version,80);
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))throw new ApiError('ID tidak valid.');
 const district=choice(body.district,[...DISTRICT_TARGETS,'unknown'] as const),category=choice(body.category,[...CATEGORY_TARGETS,'unknown'] as const);
 const client=db();
 const found=await client.from(popupCampaigns).select('id,placement,enabled,archived,starts_at,ends_at,updated_at,audience_district,audience_category,media_kind,media_mime,media_path,media_bytes,media_sha256,media_duration_ms,poster_path,poster_bytes').eq('scope','preview').eq('id',id).eq('updated_at',version).maybeSingle();
 const row=found.data;
 if(found.error||!row||!activeCampaign(row)||!(row.audience_district==='all'||row.audience_district===district)||!(row.audience_category==='all'||row.audience_category===category))throw new ApiError('Iklan tidak tersedia.',404);
 const policy=await client.from(popupPolicies).select('enabled').eq('scope','preview').eq('placement',row.placement).maybeSingle();
 if(policy.error||!policy.data?.enabled)throw new ApiError('Iklan tidak tersedia.',404);
 if(body.snapshot!==undefined){const mm=(await liveMmMap(client,choice(row.placement,['opening','floating'] as const),[id])).get(id);if(!mm||body.snapshot!==mm.snapshot)throw new ApiError('Versi berubah.',409);return reply({ok:true,id,version,mm,receipt:popupReceipt(req,body,id,row.placement)});}
 if(!row.media_kind)throw new ApiError('Media tidak tersedia.',404);
 const valid=(p:unknown)=>typeof p==='string'&&p.startsWith('preview/'+id+'/')&&/^preview\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4)$/.test(p);
 if(!valid(row.media_path)||!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(row.media_mime??''))throw new ApiError('Media tidak tersedia.',404);
 const bucket=client.storage.from('cabuci-popup-preview-v145');
 const result=await bucket.download(row.media_path!);
 if(result.error||!result.data)throw new ApiError('Media belum tersedia.',503);
 const bytes=Buffer.from(await result.data.arrayBuffer());
 if(bytes.length!==row.media_bytes||bytes.length>(row.placement==='opening'?750000:200000)||createHash('sha256').update(bytes).digest('hex')!==row.media_sha256)throw new ApiError('Media tidak valid.',503);
 let poster:string|null=null;
 if(row.poster_path){
  if(!valid(row.poster_path))throw new ApiError('Poster tidak valid.',503);
  const p=await bucket.download(row.poster_path);if(p.error||!p.data)throw new ApiError('Poster belum tersedia.',503);
  const b=Buffer.from(await p.data.arrayBuffer());if(b.length!==row.poster_bytes||b.length>40000||b[0]!==255||b[1]!==216)throw new ApiError('Poster tidak valid.',503);
  poster='data:image/jpeg;base64,'+b.toString('base64');
 }
 return reply({ok:true,id,version,kind:row.media_kind,mime:row.media_mime,media:`data:${row.media_mime};base64,${bytes.toString('base64')}`,poster,duration_ms:row.media_duration_ms,receipt:popupReceipt(req,body,id,row.placement)});
}

// STEP15D4B: isolated, staged artwork rotation, with existing admin permission checks.
const SLIDER_TABLE="cabuci_campaign_slider_v1521d4b";
function sliderPayload(row:{version:string;enabled:boolean;autoplay:boolean;seconds:number;media:string[]}|null){return row?{version:row.version,enabled:row.enabled,autoplay:row.autoplay,seconds:row.seconds,media:row.media}:{version:null,enabled:false,autoplay:true,seconds:5,media:[]};}
async function sliderAdmin(req:Request,body:Record<string,unknown>,actor:string,client:ReturnType<typeof db>){
 if(!sponsorAdminPreview(req))throw new ApiError("Tidak tersedia.",404);
 const id=text(body.id,80);const campaign=await client.from(TABLE).select("id,archived,format").eq("id",id).maybeSingle();
 if(campaign.error||!campaign.data||campaign.data.archived)throw new ApiError("Campaign tidak tersedia.",404);
 const fields="version,enabled,autoplay,seconds,media";
 if(body.action==="preview") {const r=await client.from(SLIDER_TABLE).select(fields).eq("campaign_id",id).eq("scope","preview").maybeSingle();if(r.error)throw new ApiError("Penyimpanan carousel belum tersedia.",503);return reply({ok:true,slider:sliderPayload(r.data)});}
 if(body.action!=="save")throw new ApiError("Aksi carousel tidak valid.");
 const s=record(body.slider);if(typeof s.enabled!=="boolean"||typeof s.autoplay!=="boolean"||typeof s.seconds!=="number"||!Number.isInteger(s.seconds)||s.seconds<3||s.seconds>15||!Array.isArray(s.media)||s.media.length>4||(s.enabled&&s.media.length<2)||!(s.version===null||typeof s.version==="string"&&/^[a-f0-9-]{36}$/i.test(s.version)))throw new ApiError("Konfigurasi carousel tidak valid.");
 const slides=s.media.map(v=>{const j=jpeg(v);if(Buffer.from(j.image_data,"base64").length>60000)throw new ApiError("Foto carousel maksimal 60 KB setelah kompresi.");return j;});
 const sharp=(await import('sharp')).default;
 for(const slide of slides){try{const img=sharp(Buffer.from(slide.image_data,'base64'),{limitInputPixels:1000000,failOn:'error'});const meta=await img.metadata();if(meta.format!=='jpeg'||!meta.width||!meta.height||meta.width>1000||meta.height>1000)throw Error('dimensi');await img.raw().toBuffer();}catch{throw new ApiError('JPEG carousel rusak atau melebihi 1000 × 1000 px.');}}
 const hashes=slides.map(x=>x.image_hash);if(new Set(hashes).size!==hashes.length)throw new ApiError("Gunakan foto berbeda.");
 const values={enabled:s.enabled,autoplay:s.autoplay,seconds:s.seconds,media:slides.map(x=>x.image_data),hashes,version:randomUUID(),updated_by:actor,updated_at:new Date().toISOString()};
 const r=s.version===null?await client.from(SLIDER_TABLE).insert({...values,campaign_id:id,scope:"preview"}).select(fields).single():await client.from(SLIDER_TABLE).update(values).eq("campaign_id",id).eq("scope","preview").eq("version",s.version).select(fields).maybeSingle();
 if(r.error)throw new ApiError(r.error.code==="23505"?"Carousel telah berubah. Muat ulang.":"Carousel gagal disimpan.",r.error.code==="23505"?409:503);
 if(!r.data)throw new ApiError("Carousel telah berubah. Muat ulang.",409);return reply({ok:true,slider:sliderPayload(r.data)});
}
async function sliderImage(req:Request,client:ReturnType<typeof db>){
 if(!sponsorAdminPreview(req))throw new ApiError("Tidak tersedia.",404);
 const p=new URL(req.url).searchParams,id=text(p.get("slider_image"),80),version=text(p.get("version"),36),i=p.get("slide");
 if(!/^[a-f0-9-]{36}$/i.test(version)||i===null||! /^[0-3]$/.test(i))throw new ApiError("Media tidak tersedia.",404);
 const [c,s]=await Promise.all([client.from(TABLE).select("enabled,archived,starts_at,ends_at").eq("id",id).maybeSingle(),client.from(SLIDER_TABLE).select("enabled,media,hashes").eq("campaign_id",id).eq("scope","preview").eq("version",version).maybeSingle()]);
 if(c.error||s.error||!c.data||!activeCampaign(c.data)||!s.data?.enabled||!Array.isArray(s.data.media)||s.data.media.length<2||!s.data.media[Number(i)])throw new ApiError("Media tidak tersedia.",404);
 const j=jpeg(s.data.media[Number(i)]);if(j.image_hash!==s.data.hashes[Number(i)]||Buffer.from(j.image_data,"base64").length>60000)throw new ApiError("Media tidak valid.",404);
 return new Response(new Uint8Array(Buffer.from(j.image_data,"base64")),{headers:{...headers,"Content-Type":"image/jpeg","Content-Disposition":'inline; filename="slide.jpg"',"Cross-Origin-Resource-Policy":"same-origin"}});
}
// STEP15D4B4B1: private multimedia draft gateway, existing admin auth only.
const MM_TABLE='cabuci_multimedia_drafts_v1521d4b4a',MM_POLICY='cabuci_multimedia_policy_v1521d4b4a',MM_BUCKET='cabuci-multimedia-preview-v1521';
const MM_FIELDS='id,scope,placement,campaign_id,version,media,autoplay,interval_seconds,fit,delivery_enabled';
const MM_POLICY_FIELDS='max_media,max_total_bytes,max_image_bytes,max_animation_bytes,max_video_bytes,max_video_ms,default_interval_seconds';
type MmMedia={kind:'image'|'animation'|'video';mime:string;path:string;bytes:number;width:number;height:number;duration_ms:number;sha256:string};
async function multimediaAdmin(req:Request,body:Record<string,unknown>,actor:string,client:ReturnType<typeof db>){
 if(!sponsorAdminPreview(req))throw new ApiError('Tidak tersedia.',404);
 const campaignId=text(body.id,80),op=choice(body.op,['read','media','append','reorder','remove','settings','publication','prepare','pause','resume','rollback','publish','live_pause','live_resume','live_rollback'] as const);
 const placement=choice(body.placement??'commercial_feed',['commercial_feed','opening','floating'] as const);
 const isPopup=placement!=='commercial_feed',read=op==='read'||op==='media'||op==='publication';
 if(body.action!==(isPopup?(read?'popup_media_preview':'popup_media_upload'):(read?'preview':'save')))throw new ApiError('Aksi tidak valid.',400);
 if(isPopup&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(campaignId))throw new ApiError('ID popup tidak valid.',400);
 const c=isPopup?await client.from('cabuci_popup_campaigns_v145').select('id,placement,archived').eq('scope','preview').eq('placement',placement).eq('id',campaignId).maybeSingle():await client.from(TABLE).select('id,format,archived').eq('id',campaignId).maybeSingle();
 if(c.error)throw new ApiError('Campaign belum tersedia.',503);
 if(!c.data||c.data.archived)throw new ApiError('Campaign tidak ditemukan.',404);
 const [r,p]=await Promise.all([client.from(MM_TABLE).select(MM_FIELDS).eq('scope','preview').eq('placement',placement).eq('campaign_id',campaignId).maybeSingle(),client.from(MM_POLICY).select(MM_POLICY_FIELDS).eq('scope','preview').single()]);
 if(r.error||p.error||!p.data)throw new ApiError('Penyimpanan multimedia belum tersedia.',503);
 const policy=p.data,row=r.data;
 if(row&&row.delivery_enabled!==false)throw new ApiError('Status penayangan tidak valid.',503);
 const items=(row?.media??[]) as MmMedia[];
 if(!Array.isArray(items)||items.length>8)throw new ApiError('Daftar media tidak valid.',503);
 const result=(d:typeof row)=>reply({ok:true,scope:'preview',delivery_enabled:false,policy,format:isPopup?placement:(c.data&&'format' in c.data?c.data.format:undefined),draft:d?{version:d.version,media:(d.media as MmMedia[]).map(({path,...m})=>({...m,id:path.split('/').pop()})),autoplay:d.autoplay,interval_seconds:d.interval_seconds,fit:d.fit}:{version:null,media:[],autoplay:true,interval_seconds:policy.default_interval_seconds,fit:'contain'}});
 if(op==='read')return result(row);
 // Immutable publication candidates. No public renderer or production activation in this step.
 if(['publication','prepare','pause','resume','rollback','publish','live_pause','live_resume','live_rollback'].includes(op)){
  const load=async()=>{
   const r=await client.from('cabuci_mm_publication_v1521u2b').select('revision,current_id,previous_id,paused,updated_at,live_id,live_previous_id,live_paused').eq('scope','preview').eq('placement',placement).eq('campaign_id',campaignId).maybeSingle();
   if(r.error)throw new ApiError('Versi publikasi belum tersedia.',503);
   if(!r.data)return {revision:null,current_id:null,previous_id:null,paused:false,updated_at:null,draft_version:null,count:0,live_id:null,live_previous_id:null,live_paused:true};
   const x=await client.from('cabuci_mm_snapshots_v1521u2b').select('draft_version,media').eq('id',r.data.current_id).eq('scope','preview').eq('placement',placement).eq('campaign_id',campaignId).single();
   if(x.error||!x.data||!Array.isArray(x.data.media))throw new ApiError('Versi publikasi tidak valid.',503);
   return {...r.data,draft_version:x.data.draft_version,count:x.data.media.length};
  };
  const current=await load();
  if(op==='publication')return reply({ok:true,publication:current,renderer_enabled:true});
  if(body.expected!==current.revision)throw new ApiError('Versi berubah. Muat ulang.',409);
  if(['publish','live_pause','live_resume','live_rollback'].includes(op)){
   const changed=await client.rpc('cabuci_mm_live_change_v1521u2b2',{p_placement:placement,p_campaign:campaignId,p_expected:current.revision,p_operation:op,p_actor:actor});
   if(changed.error||!changed.data)throw new ApiError('Status tayang belum pasti. Muat ulang.',503);
   if(changed.data.conflict)throw new ApiError('Versi berubah. Muat ulang.',409);
   if(changed.data.ok!==true)throw new ApiError('Perubahan belum terkonfirmasi.',503);
   return reply({ok:true,publication:await load(),renderer_enabled:true});
  }
  if(op!=='prepare'&&!current.current_id)throw new ApiError('Belum ada versi publikasi.',409);
  if(op==='rollback'&&!current.previous_id)throw new ApiError('Belum ada versi sebelumnya.',409);
  let snapshot:string|null=null,manifest:MmMedia[]|null=null;
  if(op==='prepare'){
   if(!row||body.version!==row.version||!items.length||items.length>policy.max_media)throw new ApiError('Draf berubah atau kosong. Muat ulang.',409);
   if(current.draft_version===row.version&&!current.paused)throw new ApiError('Draf ini sudah disiapkan.',409);
   const total=items.reduce((n,m)=>n+m.bytes,0);
   if(total>policy.max_total_bytes||items.some(m=>m.bytes>(m.kind==='video'?policy.max_video_bytes:m.kind==='animation'?policy.max_animation_bytes:policy.max_image_bytes)||(m.kind==='video'&&m.duration_ms>policy.max_video_ms)))throw new ApiError('Media melampaui batas saat ini.',400);
   snapshot=randomUUID();manifest=[];
   const bucket=client.storage.from(MM_BUCKET),written:string[]=[];
   try{
    for(const m of items){
     if(!m.path.startsWith('preview/'+row.id+'/')||!/^preview\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4)$/.test(m.path)||m.bytes<1||m.bytes>500000)throw new ApiError('Media tidak valid.',503);
     const dl=await bucket.download(m.path);if(dl.error||!dl.data)throw new ApiError('Media gagal disalin. Muat ulang.',503);
     const bytes=Buffer.from(await dl.data.arrayBuffer());if(bytes.length!==m.bytes||createHash('sha256').update(bytes).digest('hex')!==m.sha256)throw new ApiError('Integritas media tidak valid.',503);
     const path='preview/'+snapshot+'/'+randomUUID()+'.'+m.path.split('.').pop();
     await capacityStart('commercial',MM_BUCKET,path,bytes.length);
     const upload=await bucket.upload(path,bytes,{contentType:m.mime,upsert:false});if(upload.error)throw new ApiError('Salinan media gagal dibuat.',503);
     await capacitySettle('commercial',MM_BUCKET,path,bytes.length);written.push(path);
     manifest.push({...m,path});
    }
   }catch(e){if(written.length)await bucket.remove(written).catch(()=>{});throw e;}
  }
  const result=await client.rpc('cabuci_mm_prepare_v1521u2b',{p_placement:placement,p_campaign:campaignId,p_expected:current.revision,p_operation:op,p_draft:op==='prepare'?row?.version:null,p_snapshot:snapshot,p_media:manifest,p_actor:actor});
  // Never delete copies after an ambiguous RPC failure: it may already be committed.
  if(result.error||!result.data)throw new ApiError('Status simpan belum pasti. Muat ulang sebelum mengulang.',503);
  if(result.data.conflict){if(manifest?.length)await client.storage.from(MM_BUCKET).remove(manifest.map(m=>m.path)).catch(()=>{});throw new ApiError('Data berubah. Muat ulang.',409);}
  if(result.data.ok!==true)throw new ApiError('Status publikasi belum pasti. Muat ulang.',503);
  return reply({ok:true,publication:await load(),renderer_enabled:true});
 }
 if(op==='media'){
  if(!row||body.version!==row.version)throw new ApiError('Media berubah. Muat ulang.',409);
  const i=body.index;if(typeof i!=='number'||!Number.isInteger(i)||i<0||i>=items.length)throw new ApiError('Media tidak ditemukan.',404);
  const m=items[i];if(!m.path.startsWith('preview/'+row.id+'/')||m.bytes>500000)throw new ApiError('Media tidak valid.',503);
  const dl=await client.storage.from(MM_BUCKET).download(m.path);if(dl.error||!dl.data)throw new ApiError('Media gagal dimuat.',503);
  const b=Buffer.from(await dl.data.arrayBuffer());if(b.length!==m.bytes||createHash('sha256').update(b).digest('hex')!==m.sha256)throw new ApiError('Media tidak valid.',503);
  return reply({ok:true,version:row.version,index:i,src:`data:${m.mime};base64,${b.toString('base64')}`});
 }
 if(body.version!==(row?.version??null))throw new ApiError('Data berubah. Muat ulang.',409);
 let next=items.slice(),autoplay=row?.autoplay??true,interval_seconds=row?.interval_seconds??policy.default_interval_seconds,fit=row?.fit??'contain';
 const id=row?.id??randomUUID();let uploaded:string|null=null;
 const bucket=client.storage.from(MM_BUCKET);
 if(op==='append'){
  if(next.length>=Math.min(8,policy.max_media))throw new ApiError('Jumlah media sudah maksimal.',400);
  const mime=choice(body.mime,['image/jpeg','image/png','image/webp','image/gif','video/mp4'] as const);
  const raw=body.media;if(typeof raw!=='string'||raw.length>(mime==='video/mp4'?666668:334000)||! /^[A-Za-z0-9+/]+={0,2}$/.test(raw))throw new ApiError('File terlalu besar atau tidak valid.',400);
  const bytes=Buffer.from(raw,'base64');if(!bytes.length||bytes.length>(mime==='video/mp4'?500000:250000)||bytes.toString('base64')!==raw)throw new ApiError('File tidak valid.',400);
  let kind:MmMedia['kind']='image',width=0,height=0,duration_ms=0;
  if(mime==='video/mp4'){
   try{({width,height,duration_ms}=inspectCabuciMp4(bytes,Math.min(15000,policy.max_video_ms)));kind='video';}catch(e){throw new ApiError(e instanceof Error?e.message:'Video tidak valid.',400);}
  }else{
  const sharp=(await import('sharp')).default;
  try{
   const img=sharp(bytes,{animated:true,limitInputPixels:24000000,failOn:'error'});const m=await img.metadata();
   const expected={'image/jpeg':'jpeg','image/png':'png','image/webp':'webp','image/gif':'gif'}[mime];
   if(m.format!==expected)throw Error('format');
   const frames=m.pages??1;width=m.width??0;height=m.pageHeight??m.height??0;
   if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1280||height>1280||frames<1||frames>120||width*height*frames>24000000)throw Error('dimensi');
   if(frames>1){if(mime!=='image/gif'&&mime!=='image/webp')throw Error('animasi');kind='animation';duration_ms=(m.delay??[]).reduce((a,b)=>a+Math.max(20,b),0);if(!Number.isInteger(duration_ms)||duration_ms<1||duration_ms>120000)throw Error('durasi');}
   else if(mime==='image/gif')throw Error('GIF statis');
   await img.raw().toBuffer();
  }catch{throw new ApiError('Media rusak/tidak sesuai. Maks. 1280 × 1280 px; animasi maks. 120 frame dan 120 detik.',400);}
  }
  const cap=kind==='video'?Math.min(500000,policy.max_video_bytes):kind==='animation'?Math.min(250000,policy.max_animation_bytes):Math.min(60000,policy.max_image_bytes);
  if(bytes.length>cap)throw new ApiError('Ukuran media melebihi '+Math.floor(cap/1000)+' KB.',400);
  if(next.reduce((n,m)=>n+m.bytes,0)+bytes.length>Math.min(4000000,policy.max_total_bytes))throw new ApiError('Total kapasitas melebihi batas.',400);
  const sha256=createHash('sha256').update(bytes).digest('hex');if(next.some(m=>m.sha256===sha256))throw new ApiError('Media yang sama sudah ada.',400);
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4'}[mime];
  const path=`preview/${id}/${randomUUID()}.${ext}`;
  await capacityStart('commercial',MM_BUCKET,path,bytes.length);
  const put=await bucket.upload(path,bytes,{contentType:mime,cacheControl:'0',upsert:false});if(put.error)throw new ApiError('Upload media gagal.',503);
  await capacitySettle('commercial',MM_BUCKET,path,bytes.length);
  uploaded=path;next.push({kind,mime,path,bytes:bytes.length,width,height,duration_ms,sha256});
 }else if(op==='reorder'){
  if(!row||!Array.isArray(body.order)||body.order.length!==items.length||!body.order.every(i=>typeof i==='number'&&Number.isInteger(i)&&i>=0&&i<items.length)||new Set(body.order).size!==items.length)throw new ApiError('Urutan tidak valid.',400);
  next=(body.order as number[]).map(i=>items[i]);
 }else if(op==='remove'){
  const i=body.index;if(!row||typeof i!=='number'||!Number.isInteger(i)||i<0||i>=items.length)throw new ApiError('Media tidak ditemukan.',404);
  // STEP15S1D4: remove the manifest reference only; retain the physical object.
  next.splice(i,1);
 }else if(op==='settings'){
  if(typeof body.autoplay!=='boolean'||typeof body.interval_seconds!=='number'||!Number.isInteger(body.interval_seconds)||body.interval_seconds<3||body.interval_seconds>15)throw new ApiError('Pengaturan tidak valid.',400);
  autoplay=body.autoplay;interval_seconds=body.interval_seconds;fit=choice(body.fit,['contain','cover'] as const);
 }
 const values={media:next,autoplay,interval_seconds,fit,version:randomUUID(),updated_by:actor,updated_at:new Date().toISOString()};
 const saved=row?await client.from(MM_TABLE).update(values).eq('id',id).eq('scope','preview').eq('version',row.version).eq('delivery_enabled',false).select(MM_FIELDS).maybeSingle():await client.from(MM_TABLE).insert({...values,id,scope:'preview',placement,campaign_id:campaignId,delivery_enabled:false}).select(MM_FIELDS).single();
 // Do not delete potentially committed uploads on ambiguous transport errors.
 if(saved.error){if(uploaded&&saved.error.code==='23505')await bucket.remove([uploaded]).catch(()=>{});throw new ApiError('Status simpan belum pasti. Muat ulang sebelum mengulangi.',503);}
 if(!saved.data){if(uploaded)await bucket.remove([uploaded]).catch(()=>{});throw new ApiError('Data berubah. Muat ulang.',409);}
 // Previously committed media remains in storage for the private retention inventory.
 // Unresolved objects are not approved for physical deletion.
 return result(saved.data);
}

// Smart Ticker: isolated staging configuration, no changes to ad slots.
const TICKER_TABLE='cabuci_ticker_v1521';
async function tickerPublic(req:Request){
 if(!sponsorAdminPreview(req))return reply({config:tickerEmpty});
 const q=new URL(req.url).searchParams,category=choice(q.get('category'),[...CATEGORY_TARGETS,'unknown'] as const),district=choice(q.get('district'),[...DISTRICT_TARGETS,'unknown'] as const);
 const r=await db().from(TICKER_TABLE).select('live').eq('scope','preview').single();if(r.error||!r.data)return reply({config:tickerEmpty});
 try{const c=tickerValidate(r.data.live);return reply({config:{enabled:c.enabled,position:c.position,messages:tickerEligible(c,category,district)}});}catch{return reply({config:tickerEmpty});}
}
async function tickerAdmin(req:Request,body:Record<string,unknown>,actor:string,client:ReturnType<typeof db>){
 if(!sponsorAdminPreview(req))throw new ApiError('Tidak tersedia.',404);
 const op=choice(body.ticker,['read','save','publish','pause','rollback'] as const);
 if(body.action!==(op==='read'?'preview':'save'))throw new ApiError('Aksi tidak valid.',400);
 if(op==='read'){const r=await client.from(TICKER_TABLE).select('revision,draft,live,previous').eq('scope','preview').single();if(r.error||!r.data)throw new ApiError('Smart Ticker belum tersedia.',503);return reply({ok:true,state:r.data});}
 if(typeof body.revision!=='number'||!Number.isSafeInteger(body.revision)||body.revision<0)throw new ApiError('Muat ulang pengaturan.',409);
 let config=null;if(op==='save'||op==='publish'){try{config=tickerValidate(body.config);}catch(e){throw new ApiError(e instanceof Error?e.message:'Data tidak valid.',400);}}
 const r=await client.rpc('cabuci_ticker_change_v1521',{p_revision:body.revision,p_operation:op,p_config:config,p_actor:actor});if(r.error||!r.data)throw new ApiError('Pengaturan gagal disimpan.',503);if(r.data.conflict)throw new ApiError('Data telah berubah. Muat ulang sebelum menyimpan.',409);return reply({ok:true,state:r.data});
}

// U2B2: only explicitly published immutable snapshots, staging delivery.
type MmPlace='commercial_feed'|'opening'|'floating';
async function liveMmMap(client:ReturnType<typeof db>,placement:MmPlace,ids:string[]){
 const map=new Map<string,{snapshot:string;autoplay:boolean;seconds:number;fit:'contain'|'cover';items:{kind:string;duration_ms:number}[]}>();
 if(!ids.length)return map;
 const rows=await client.from('cabuci_mm_publication_v1521u2b').select('campaign_id,live_id').eq('scope','preview').eq('placement',placement).eq('live_paused',false).not('live_id','is',null).in('campaign_id',ids);
 if(rows.error||!rows.data)return map;
 const publishedRows=rows.data;const keys=publishedRows.map(x=>x.live_id).filter((x):x is string=>typeof x==='string');if(!keys.length)return map;
 const snaps=await client.from('cabuci_mm_snapshots_v1521u2b').select('id,campaign_id,media,autoplay,interval_seconds,fit').eq('scope','preview').eq('placement',placement).in('id',keys);
 if(snaps.error||!snaps.data)return map;
 for(const x of snaps.data){if(!publishedRows.some(p=>p.live_id===x.id&&p.campaign_id===x.campaign_id)||!Array.isArray(x.media)||x.media.length<1||x.media.length>8||!Number.isInteger(x.interval_seconds)||x.interval_seconds<3||x.interval_seconds>15||typeof x.autoplay!=='boolean'||(x.fit!=='contain'&&x.fit!=='cover'))continue;
 const items=(x.media as MmMedia[]).map(m=>({kind:m.kind,duration_ms:m.duration_ms}));if(items.some(m=>!['image','animation','video'].includes(m.kind)||!Number.isInteger(m.duration_ms)||m.duration_ms<0))continue;
 map.set(x.campaign_id,{snapshot:x.id,autoplay:x.autoplay,seconds:x.interval_seconds,fit:x.fit,items});}
 return map;
}
async function mmLiveMedia(req:Request){
 if(!sponsorAdminPreview(req)||req.headers.get('sec-fetch-site')==='cross-site')throw new ApiError('Tidak tersedia.',404);
 const q=new URL(req.url).searchParams,id=text(q.get('mm_id'),80),placement=choice(q.get('placement'),['commercial_feed','opening','floating'] as const),snapshot=text(q.get('snapshot'),36);
 const district=choice(q.get('district'),[...DISTRICT_TARGETS,'unknown'] as const),category=choice(q.get('category'),[...CATEGORY_TARGETS,'unknown'] as const);
 const client=db(),fields='enabled,archived,starts_at,ends_at,audience_district,audience_category';
 const c=placement==='commercial_feed'?await client.from(TABLE).select(fields).eq('id',id).maybeSingle():await client.from(popupCampaigns).select(fields).eq('scope','preview').eq('placement',placement).eq('id',id).maybeSingle();
 if(c.error||!c.data||!activeCampaign(c.data)||!(c.data.audience_district==='all'||c.data.audience_district===district)||!(c.data.audience_category==='all'||c.data.audience_category===category))throw new ApiError('Iklan tidak tersedia.',404);
 if(placement!=='commercial_feed'){const p=await client.from(popupPolicies).select('enabled').eq('scope','preview').eq('placement',placement).maybeSingle();if(p.error||!p.data?.enabled)throw new ApiError('Iklan tidak tersedia.',404);}
 const row=await client.from('cabuci_mm_publication_v1521u2b').select('live_id').eq('scope','preview').eq('placement',placement).eq('campaign_id',id).eq('live_paused',false).eq('live_id',snapshot).maybeSingle();
 if(row.error||!row.data)throw new ApiError('Versi tidak tayang.',404);
 if(q.get('status')==='1')return reply({ok:true});
 const n=q.get('slide');if(n===null||!/^\d$/.test(n))throw new ApiError('Slide tidak valid.',404);
 const s=await client.from('cabuci_mm_snapshots_v1521u2b').select('media').eq('scope','preview').eq('placement',placement).eq('campaign_id',id).eq('id',snapshot).maybeSingle();
 const m=Array.isArray(s.data?.media)?(s.data.media as MmMedia[])[Number(n)]:null;
 if(s.error||!m||!m.path.startsWith('preview/'+snapshot+'/')||!/^preview\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4)$/.test(m.path)||!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(m.mime)||m.bytes<1||m.bytes>500000)throw new ApiError('Media tidak tersedia.',404);
 const dl=await client.storage.from(MM_BUCKET).download(m.path);if(dl.error||!dl.data)throw new ApiError('Media belum tersedia.',503);
 const b=Buffer.from(await dl.data.arrayBuffer());if(b.length!==m.bytes||createHash('sha256').update(b).digest('hex')!==m.sha256)throw new ApiError('Media tidak valid.',503);
 return new Response(new Uint8Array(b),{headers:{...headers,'Content-Type':m.mime,'Content-Disposition':'inline','Cross-Origin-Resource-Policy':'same-origin'}});
}

export async function GET(req: Request) {
 if(new URL(req.url).searchParams.get("ticker")==="1"){try{return await tickerPublic(req);}catch{return reply({config:tickerEmpty});}}
 try {
  if(new URL(req.url).searchParams.get("popup_config")==="1")return await popupConfig(req);
  if(new URL(req.url).searchParams.has("mm_id"))return await mmLiveMedia(req);
  const client = db(); if(new URL(req.url).searchParams.has("slider_image"))return await sliderImage(req,client); const imageId = new URL(req.url).searchParams.get("image");
  if (imageId !== null) {
   if (!imageId || imageId.length > 80) throw new ApiError("Foto tidak ditemukan.", 404);
   const { data, error } = await client.from(TABLE).select("enabled,archived,starts_at,ends_at,image_data").eq("id", imageId).maybeSingle();
   if (error) throw new ApiError("Layanan gambar belum tersedia.", 503);
   if (!data || !activeCampaign(data) || !data.image_data) throw new ApiError("Foto tidak ditemukan.", 404);
   return new Response(new Uint8Array(Buffer.from(data.image_data, "base64")), { headers: { ...headers, "Content-Type": "image/jpeg", "Content-Disposition": 'inline; filename="campaign.jpg"' } });
  }
  const { data, error, status } = await client.from(TABLE).select(TARGETING_FIELDS).eq("enabled", true).eq("archived", false).order("priority", { ascending: false }).order("id").limit(MAX_CAMPAIGNS);
  if (error) {
   const rawCode = typeof error.code === "string" ? error.code : "";
   const code = /^(?:PGRST[0-9]{3}|[0-9A-Z]{5})$/.test(rawCode) ? rawCode : "UNKNOWN";
   const httpStatus = Number.isInteger(status) && status >= 100 && status <= 599 ? status : 0;
   const msg = typeof error.message === "string" ? error.message.toLowerCase() : "";
   const category = /invalid api key|no api key|unauthorized|invalid jwt|jwt.*invalid/.test(msg) ? "AUTH_OR_KEY" : /fetch failed|failed to fetch|network|enotfound|getaddrinfo|econnrefused|timeout/.test(msg) ? "NETWORK" : code === "PGRST205" || code === "PGRST204" || code === "42P01" || code === "42703" ? "SCHEMA" : code === "42501" ? "PERMISSION" : httpStatus === 401 || httpStatus === 403 ? "AUTH_OR_PERMISSION" : "OTHER";
   const permission_target = code === "42501" ? (/schema/.test(msg) ? "SCHEMA" : /column/.test(msg) ? "COLUMN" : /table|relation/.test(msg) ? "TABLE" : /row.level security/.test(msg) ? "RLS" : "UNSPECIFIED") : undefined;
   const diagnostic = { revision: "V12.7.1", code, upstream_status: httpStatus, category, key_kind: keyKind(env("CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY")), permission_target };
   console.error("CABUCI V12 campaign read failed", diagnostic);
   return reply({ error: "Database advertising belum dapat diakses.", ...(process.env.VERCEL_ENV === "preview" ? { diagnostic } : {}) }, 503);
  }
  const policyResult = await client.from(POLICY_TABLE).select(SLOT_POLICY_FIELDS).eq("id",1).maybeSingle();
  const policy = policyResult.error || !validSlotPolicy(policyResult.data) ? DEFAULT_SLOT_POLICY : policyResult.data;
  let campaigns=checkedCampaigns(data ?? []).filter(c=>activeCampaign(c));
  if(sponsorAdminPreview(req)&&campaigns.length){
   // No media bytes are included in the public campaign response.
   try{const r=await client.from(SLIDER_TABLE).select("campaign_id,version,enabled,autoplay,seconds,hashes").eq("scope","preview").in("campaign_id",campaigns.map(c=>c.id)).limit(MAX_CAMPAIGNS);
    if(!r.error&&r.data){const map=new Map<string,{version:string;enabled:boolean;autoplay:boolean;seconds:number;hashes:string[]}>();for(const s of r.data){if(typeof s.campaign_id==="string"&&typeof s.version==="string"&&/^[a-f0-9-]{36}$/i.test(s.version)&&typeof s.autoplay==="boolean"&&Number.isInteger(s.seconds)&&Array.isArray(s.hashes))map.set(s.campaign_id,s);}campaigns=campaigns.map(c=>{const s=map.get(c.id);if(!s)return {...c,slider:{version:"00000000-0000-4000-8000-000000000001",count:3,autoplay:true,seconds:5,demo:true}};if(!s.enabled||!Array.isArray(s.hashes)||s.hashes.length<2||s.hashes.length>4||!Number.isInteger(s.seconds)||s.seconds<3||s.seconds>15)return c;return {...c,slider:{version:s.version,count:s.hashes.length,autoplay:s.autoplay,seconds:s.seconds}};});}
   }catch{/* Existing campaigns remain available on optional slider failure. */}
  }
  const live=sponsorAdminPreview(req)?await liveMmMap(client,"commercial_feed",campaigns.map(c=>c.id)).catch(()=>null):null;
  const delivered=campaigns.map(c=>{const mm=live?.get(c.id);return mm?{...c,mm}:c;});
  return reply({ slot_policy: {premium:policy.premium,regular:policy.regular,internal:policy.internal}, campaigns:delivered, ...(process.env.VERCEL_ENV === "preview" ? { revision: "V12.7.1" } : {}) });
 } catch(e) { return fail(e); }
}
export async function POST(req: Request) {
 try {
  const bodyLimit=sponsorAdminPreview(req)?1050000:360000;
  if (Number(req.headers.get("content-length") || 0) > bodyLimit) throw new ApiError("Ukuran request terlalu besar.", 413);
  const raw = await req.text(); if (raw.length > bodyLimit) throw new ApiError("Ukuran request terlalu besar.", 413);
  let body: Record<string, unknown>; try { body = record(JSON.parse(raw)); } catch { throw new ApiError("JSON tidak valid."); }
  if(raw.length>360000&&!(sponsorAdminPreview(req)&&(body.action==='popup_media_upload'||(body.action==='save'&&body.multimedia_only===true&&body.op==='append'&&body.mime==='video/mp4'&&raw.length<=680000))))throw new ApiError("Ukuran request terlalu besar.",413);
  if(body.action==='popup_event'){if(raw.length>4096)throw new ApiError('Request terlalu besar.',413);return await popupRecordEvent(req,body);}
  if(body.action==='popup_delivery_media'){if(raw.length>4096)throw new ApiError('Request terlalu besar.',413);return await popupDeliveryMedia(req,body);}
  if (body.action === "analytics_event") { if(raw.length>4096) throw new ApiError("Batch terlalu besar.",413); return await recordAnalytics(req,body); }
  if(v151DirectBlocked(req))throw new ApiError("Gunakan Admin Dashboard.",403);
  if (body.action === "login") {
   const email = text(body.email, 254); text(body.password, 1024);
   const { data, error } = await authClient().auth.signInWithPassword({ email, password: String(body.password) });
   if (error || !data.user || !data.session || !permitted(data.user.id)) throw new ApiError("Login atau izin admin tidak valid.", 401);
   return reply({ token: data.session.access_token });
  }
  const actor = await adminId(req,body.action); const client = db();
  // Popup grants cannot be reused to invoke unrelated feed/ticker/slider handlers.
  if(typeof body.action==='string'&&body.action.startsWith('popup_')&&(body.ticker!==undefined||body.slider_only===true))throw new ApiError('Aksi tidak valid.',400);
  if(body.multimedia_only===true){if(body.ticker!==undefined||body.slider_only===true)throw new ApiError('Aksi tidak valid.',400);return await multimediaAdmin(req,body,actor,client);}
  if(body.ticker!==undefined)return await tickerAdmin(req,body,actor,client);
  if(body.slider_only===true)return await sliderAdmin(req,body,actor,client);
  // V14.5 admin-only queue configuration. Public delivery and activation remain locked.
  if (typeof body.action==='string' && body.action.startsWith('popup_')) {
   if(!sponsorAdminPreview(req))throw new ApiError('Tidak tersedia.',404);
   const P='cabuci_popup_policy_v145', C='cabuci_popup_campaigns_v145';
   const fields='id,placement,queue_position,title,cta,target,priority,enabled,archived,starts_at,ends_at,audience_district,audience_category,frequency_cap,media_kind,updated_at';
   const policyFields='placement,enabled,rotation,session_idle_seconds,allow_first_launch,interval_mode,min_interval_seconds,initial_browse_seconds,visible_seconds,max_per_session,max_per_day,updated_at';
   const integer=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)throw new ApiError('Angka pengaturan tidak valid.');return v;};
   const uuid=(v:unknown)=>{if(typeof v!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))throw new ApiError('ID tidak valid.');return v;};
   if(body.action==='popup_list'){
    const [p,c]=await Promise.all([client.from(P).select(policyFields).eq('scope','preview').order('placement'),client.from(C).select(fields).eq('scope','preview').order('placement').order('queue_position').limit(201)]);
    if(p.error||c.error||p.data?.length!==2||!c.data||c.data.length>200)throw new ApiError('Daftar popup belum tersedia.',503);
    return reply({ok:true,scope:'preview',delivery_enabled:p.data.some(x=>x.enabled),policies:p.data,campaigns:c.data});
   }
   if(body.action==='popup_analytics_report')return await popupAnalyticsReport(client,body);
   const placement=choice(body.placement,['opening','floating'] as const);
   if(body.action==='popup_media_upload'||body.action==='popup_media_preview'||body.action==='popup_media_remove'){
    const bucket=client.storage.from('cabuci-popup-preview-v145'),id=uuid(body.id);
    const found=await client.from(C).select('id,placement,archived,enabled,updated_at,media_kind,media_mime,media_path,media_bytes,media_sha256,media_duration_ms,poster_path,poster_bytes').eq('scope','preview').eq('placement',placement).eq('id',id).maybeSingle();
    if(found.error)throw new ApiError('Media belum tersedia.',503);if(!found.data)throw new ApiError('Campaign tidak ditemukan.',404);
    const row=found.data;
    const validPath=(p:unknown)=>typeof p==='string'&&p.startsWith('preview/'+id+'/')&&/^preview\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4)$/.test(p);
    if(body.action==='popup_media_preview'){
     if(!row.media_kind||!validPath(row.media_path))throw new ApiError('Belum ada media.',404);
     const r=await bucket.download(row.media_path!);if(r.error||!r.data)throw new ApiError('Media gagal dimuat.',503);
     const data=Buffer.from(await r.data.arrayBuffer());if(data.length!==row.media_bytes||data.length>750000||createHash('sha256').update(data).digest('hex')!==row.media_sha256)throw new ApiError('Media tidak valid.',503);
     let poster:string|null=null;
     if(row.poster_path){if(!validPath(row.poster_path))throw new ApiError('Poster tidak valid.',503);const p=await bucket.download(row.poster_path);if(p.error||!p.data)throw new ApiError('Poster gagal dimuat.',503);const b=Buffer.from(await p.data.arrayBuffer());if(b.length!==row.poster_bytes||b.length>40000||b[0]!==255||b[1]!==216)throw new ApiError('Poster tidak valid.',503);poster='data:image/jpeg;base64,'+b.toString('base64');}
     return reply({ok:true,id,kind:row.media_kind,mime:row.media_mime,media:`data:${row.media_mime};base64,${data.toString('base64')}`,poster,duration_ms:row.media_duration_ms,bytes:data.length});
    }
    if(row.archived||row.enabled||row.updated_at!==text(body.version,80))throw new ApiError('Campaign berubah atau tidak dapat diedit. Refresh dahulu.',409);
    const old=[row.media_path,row.poster_path].filter((p):p is string=>typeof p==='string'&&validPath(p));
    let patch:Record<string,unknown>={media_kind:null,media_mime:null,media_path:null,media_bytes:null,media_sha256:null,media_duration_ms:null,poster_path:null,poster_bytes:null,enabled:false,updated_by:actor};
    const staged:string[]=[];
    if(body.action==='popup_media_upload'){
     const {validatePopupMedia,PopupMediaError}=await import('../../lib/cabuci-popup-media-v145');
     let media:Awaited<ReturnType<typeof validatePopupMedia>>;
     try{media=await validatePopupMedia(body.media,body.mime,placement);}catch(e){if(e instanceof PopupMediaError)throw new ApiError(e.message,e.status);throw new ApiError('Media gagal diperiksa.',503);}
     const path=`preview/${id}/${randomUUID()}.${media.ext}`,posterPath=media.poster?`preview/${id}/${randomUUID()}.jpg`:null;
     await capacityStart('commercial','cabuci-popup-preview-v145',path,media.bytes.length);
     const put=await bucket.upload(path,media.bytes,{contentType:media.mime,upsert:false});if(put.error)throw new ApiError('Upload media gagal.',503);
     await capacitySettle('commercial','cabuci-popup-preview-v145',path,media.bytes.length);staged.push(path);
     if(media.poster&&posterPath){await capacityStart('commercial','cabuci-popup-preview-v145',posterPath,media.poster.length);const p=await bucket.upload(posterPath,media.poster,{contentType:'image/jpeg',upsert:false});if(p.error){await bucket.remove(staged).catch(()=>{});throw new ApiError('Upload poster gagal.',503);}await capacitySettle('commercial','cabuci-popup-preview-v145',posterPath,media.poster.length);staged.push(posterPath);}
     patch={...patch,media_kind:media.kind,media_mime:media.mime,media_path:path,media_bytes:media.bytes.length,media_sha256:createHash('sha256').update(media.bytes).digest('hex'),media_duration_ms:media.duration,poster_path:posterPath,poster_bytes:media.poster?.length??null};
    }
    const updated=await client.from(C).update(patch).eq('scope','preview').eq('placement',placement).eq('id',id).eq('updated_at',row.updated_at).eq('archived',false).eq('enabled',false).select(fields).maybeSingle();
    // If transport outcome is uncertain, retain new objects rather than deleting a possibly committed reference.
    if(updated.error)throw new ApiError('Status simpan belum pasti. Refresh sebelum mencoba lagi.',503);
    if(!updated.data){if(staged.length)await bucket.remove(staged).catch(()=>{});throw new ApiError('Campaign berubah. Refresh dahulu.',409);}
    // STEP15S1D4: previously committed popup media/posters are retained.
    // Do not physically delete a former reference in the edit request.
    const cleanup_pending=old.length>0;
    return reply({ok:true,campaign:updated.data,cleanup_pending,delivery_enabled:false});
   }
   if(body.action==='popup_policy'){
    const v=record(body.policy),mode=placement==='opening'?'session':choice(v.interval_mode,['session','active_browsing'] as const);
    const interval=integer(v.min_interval_seconds,0,86400),maxSession=placement==='opening'||mode==='session'?1:integer(v.max_per_session,1,3),maxDay=integer(v.max_per_day,maxSession,12);
    if(placement==='opening'?![0,7200,14400,28800,86400].includes(interval):mode==='active_browsing'&&(interval<180||interval>1800))throw new ApiError('Interval tidak valid.');
    if(typeof v.allow_first_launch!=='boolean'||typeof v.enabled!=='boolean')throw new ApiError('Pengaturan pembukaan tidak valid.');
    const patch={enabled:v.enabled,rotation:choice(v.rotation,['sequence','weighted','shuffle'] as const),session_idle_seconds:integer(v.session_idle_seconds,900,3600),allow_first_launch:v.allow_first_launch,interval_mode:mode,min_interval_seconds:interval,initial_browse_seconds:placement==='opening'?0:integer(v.initial_browse_seconds,0,1800),visible_seconds:integer(v.visible_seconds,5,30),max_per_session:maxSession,max_per_day:maxDay,updated_by:actor};
    const r=await client.from(P).update(patch).eq('scope','preview').eq('placement',placement).eq('updated_at',text(body.version,80)).select(policyFields).maybeSingle();
    if(r.error)throw new ApiError('Pengaturan gagal disimpan.',503);if(!r.data)throw new ApiError('Data berubah. Refresh dahulu.',409);return reply({ok:true,policy:r.data});
   }
   if(body.action==='popup_toggle'){
    if(typeof body.enabled!=='boolean')throw new ApiError('Status tidak valid.');
    const id=uuid(body.id),version=text(body.version,80);
    const found=await client.from(C).select('id,archived,media_kind,media_path').eq('scope','preview').eq('placement',placement).eq('id',id).eq('updated_at',version).maybeSingle();
    if(found.error||!found.data||found.data.archived)throw new ApiError('Campaign berubah. Refresh dahulu.',409);
    if(body.enabled&&(!found.data.media_kind||!found.data.media_path))throw new ApiError('Upload media dahulu.');
    const r=await client.from(C).update({enabled:body.enabled,updated_by:actor}).eq('scope','preview').eq('placement',placement).eq('id',id).eq('updated_at',version).eq('archived',false).select(fields).maybeSingle();
    if(r.error||!r.data)throw new ApiError('Status campaign gagal disimpan. Refresh dahulu.',409);
    return reply({ok:true,campaign:r.data});
   }
   if(body.action==='popup_reorder'){
    if(!Array.isArray(body.expected)||!Array.isArray(body.order)||body.expected.length>100||body.order.length>100)throw new ApiError('Antrean tidak valid.');
    const r=await client.rpc('cabuci_popup_reorder_v145',{p_placement:placement,p_expected:body.expected.map(uuid),p_order:body.order.map(uuid),p_actor:actor});
    if(r.error)throw new ApiError('Antrean berubah atau tidak valid. Refresh dahulu.',409);return reply({ok:true});
   }
   if(body.action==='popup_save'){
    const v=record(body.campaign),starts_at=date(v.starts_at),ends_at=date(v.ends_at);
    if(starts_at&&ends_at&&starts_at>=ends_at)throw new ApiError('Jadwal tidak valid.');
    const patch={title:text(v.title,65),cta:text(v.cta,28),target:choice(v.target,TARGETS),priority:integer(v.priority,0,100),starts_at,ends_at,audience_district:choice(v.audience_district,DISTRICT_TARGETS),audience_category:choice(v.audience_category,CATEGORY_TARGETS),frequency_cap:integer(v.frequency_cap,0,20),enabled:false,updated_by:actor};
    if(!body.id){
     const q=await client.from(C).select('queue_position').eq('scope','preview').eq('placement',placement).order('queue_position',{ascending:false}).limit(101);
     if(q.error||!q.data)throw new ApiError('Antrean belum tersedia.',503);if(q.data.length>=100)throw new ApiError('Antrean penuh.',409);
     const r=await client.from(C).insert({...patch,scope:'preview',placement,queue_position:(q.data[0]?.queue_position??0)+1}).select(fields).single();
     if(r.error)throw new ApiError('Gagal membuat draft. Refresh sebelum mencoba lagi.',409);return reply({ok:true,campaign:r.data});
    }
    const r=await client.from(C).update(patch).eq('scope','preview').eq('placement',placement).eq('id',uuid(body.id)).eq('archived',false).eq('updated_at',text(body.version,80)).select(fields).maybeSingle();
    if(r.error)throw new ApiError('Gagal menyimpan draft.',503);if(!r.data)throw new ApiError('Data berubah. Refresh dahulu.',409);return reply({ok:true,campaign:r.data});
   }
   if(body.action==='popup_archive'){
    if(typeof body.archived!=='boolean')throw new ApiError('Status tidak valid.');
    const r=await client.from(C).update({archived:body.archived,enabled:false,updated_by:actor}).eq('scope','preview').eq('placement',placement).eq('id',uuid(body.id)).eq('updated_at',text(body.version,80)).select(fields).maybeSingle();
    if(r.error)throw new ApiError('Gagal menyimpan status.',503);if(!r.data)throw new ApiError('Data berubah. Refresh dahulu.',409);return reply({ok:true});
   }
   throw new ApiError('Operasi popup tidak dikenal.');
  }
  if (body.action === 'chat_sponsor_set') {
   if(!sponsorAdminPreview(req))throw new ApiError('Penempatan sponsor tidak tersedia.',404);
   if(Object.keys(body).some(k=>!['action','id','enabled','version'].includes(k))||typeof body.enabled!=='boolean'||(body.version!==null&&(typeof body.version!=='string'||body.version.length>80||!Number.isFinite(Date.parse(body.version)))))throw new ApiError('Pengaturan sponsor tidak valid.');
   const id=text(body.id,80), enabled=body.enabled;
   if(enabled){
    const {data:c,error:ce}=await client.from(TABLE).select(TARGETING_FIELDS).eq('id',id).maybeSingle();
    if(ce)throw new ApiError('Campaign belum dapat diperiksa.',503);
    if(!c||!validCampaign(c)||!activeCampaign(c)||c.priority<1||!c.audience_category||c.audience_category==='all'||!['semua','properti','otomotif','elektronik','perkakas','lainnya'].includes(c.target))throw new ApiError('Pilih campaign aktif dengan kategori spesifik dan prioritas berbayar.',409);
    const {data:l,error:le}=await client.from('cabuci_business_links').select('contract_id').eq('scope','preview').eq('campaign_id',id).maybeSingle();
    if(le)throw new ApiError('Kontrak belum dapat diperiksa.',503);
    if(!l)throw new ApiError('Hubungkan campaign dengan kontrak preview terlebih dahulu.',409);
    const {data:k,error:ke}=await client.from('cabuci_business_contracts').select('advertiser_id,status,amount,priority,starts_on,ends_on').eq('scope','preview').eq('id',l.contract_id).maybeSingle();
    if(ke)throw new ApiError('Kontrak belum dapat diperiksa.',503);
    const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
    if(!k||k.status!=='active'||!(Number(k.amount)>0)||k.priority!==c.priority||k.starts_on>today||k.ends_on<today)throw new ApiError('Kontrak preview harus aktif, bernilai positif, sesuai prioritas dan periode berlaku.',409);
    const {data:adv,error:ae}=await client.from('cabuci_business_advertisers').select('archived').eq('scope','preview').eq('id',k.advertiser_id).maybeSingle();
    if(ae)throw new ApiError('Advertiser belum dapat diperiksa.',503);
    if(!adv||adv.archived)throw new ApiError('Advertiser tidak aktif.',409);
   }
   const updated_at=new Date().toISOString();
   const table=client.from(SPONSOR_PLACEMENT_V135);
   const result=body.version===null
    ?await table.insert({scope:'preview',campaign_id:id,enabled,updated_at}).select('campaign_id,enabled,updated_at').single()
    :await table.update({enabled,updated_at}).eq('scope','preview').eq('campaign_id',id).eq('updated_at',body.version).select('campaign_id,enabled,updated_at').maybeSingle();
   if(result.error)throw new ApiError(result.error.code==='23505'?'Pengaturan sudah berubah. Muat ulang daftar.':'Pengaturan sponsor gagal disimpan.',result.error.code==='23505'?409:503);
   if(!result.data)throw new ApiError('Pengaturan sudah berubah. Muat ulang daftar.',409);
   return reply({ok:true,scope:'preview',delivery_enabled:false,placement:result.data});
  }
  if (body.action === "analytics_report") {
   const start=reportDate(body.start),end=reportDate(body.end);
   const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),earliest=new Date(Date.parse(today+"T00:00:00Z")-89*86400000).toISOString().slice(0,10);
   if(start>end||end>today||start<earliest) throw new ApiError("Pilih periode dalam 90 hari terakhir (WIB).");
   const {data,error}=await client.rpc("cabuci_ad_analytics",{p_scope:analyticsScope(),p_start:start,p_end:end});
   if(error||!data) throw new ApiError("Laporan analytics belum tersedia. Periksa SQL V12.5.",503);
   const segments=await client.rpc("cabuci_ad_segments_v127",{p_scope:analyticsScope(),p_start:start,p_end:end});
   return reply({analytics:{...data,segments:segments.error?null:segments.data}});
  }
  if (body.action === "list") {
   const [rows, audit] = await Promise.all([client.from(TABLE).select(TARGETING_FIELDS).order("archived").order("updated_at", { ascending: false }).limit(MAX_CAMPAIGNS + 1), client.from("cabuci_ad_audit").select("id,campaign_id,action,actor,created_at").order("id", { ascending: false }).limit(30)]);
   if (rows.error || audit.error) throw new ApiError("Database advertising belum siap.", 503);
   if ((rows.data?.length ?? 0) > MAX_CAMPAIGNS) throw new ApiError("Jumlah campaign melebihi batas V12.", 409);
   const policy = await client.from(POLICY_TABLE).select(SLOT_POLICY_FIELDS).eq("id",1).maybeSingle();
   let chat_sponsor_placements:null|{campaign_id:string;enabled:boolean;updated_at:string}[]=null;
   if(sponsorAdminPreview(req)){
    const r=await client.from(SPONSOR_PLACEMENT_V135).select('campaign_id,enabled,updated_at').eq('scope','preview').limit(MAX_CAMPAIGNS+1);
    if(!r.error&&r.data&&r.data.length<=MAX_CAMPAIGNS)chat_sponsor_placements=r.data;
   }
   return reply({ campaigns: rows.data ?? [], audit: audit.data ?? [], slot_policy: !policy.error && validSlotPolicy(policy.data) ? policy.data : null, chat_sponsor_placements });
  }
  if (body.action === "save_policy") {
   const policy = body.slot_policy;
   if (!validSlotPolicy(policy)) throw new ApiError("Total slot harus 5, masing-masing kelompok minimal 1 dan maksimal 3.");
   const version = text(body.version,80);
   const result = await client.from(POLICY_TABLE).update({premium:policy.premium,regular:policy.regular,internal:policy.internal,updated_at:new Date().toISOString(),updated_by:actor}).eq("id",1).eq("updated_at",version).select(SLOT_POLICY_FIELDS).maybeSingle();
   if(result.error) throw new ApiError("Pengaturan slot gagal disimpan. Periksa SQL V12.4.",503);
   if(!result.data) throw new ApiError("Pengaturan slot berubah atau belum tersedia. Refresh daftar.",409);
   return reply({slot_policy:result.data});
  }
  if (body.action === "preview") {
   const id = text(body.id,80);
   const {data,error} = await client.from(TABLE).select("image_data").eq("id",id).maybeSingle();
   if (error || !data) throw new ApiError("Campaign tidak ditemukan.",404);
   return reply({ image: data.image_data ? `data:image/jpeg;base64,${data.image_data}` : "" });
  }
  if (body.action !== "save" && body.action !== "archive" && body.action !== "restore") throw new ApiError("Aksi tidak dikenal.");
  const id = body.id ? text(body.id,80) : null;
  let values: Record<string, unknown> = { updated_by: actor };
  if (body.action === "save") {
   const c = record(body.campaign); const starts_at = date(c.starts_at), ends_at = date(c.ends_at);
   if (starts_at && ends_at && ends_at <= starts_at) throw new ApiError("Akhir tayang harus setelah awal.");
   if (typeof c.priority !== "number" || !Number.isInteger(c.priority) || c.priority < 0 || c.priority > 100 || typeof c.enabled !== "boolean") throw new ApiError("Prioritas/status tidak valid.");
   values = { ...values, format: choice(c.format,FORMATS), theme: choice(c.theme,THEMES), placement: choice(c.placement,PLACEMENTS), target: choice(c.target,TARGETS), title: text(c.title,65), description: text(c.description,140,false), cta: text(c.cta,28), priority:c.priority, enabled:c.enabled, starts_at, ends_at };
   // Older admin clients may omit these fields; preserve stored settings on update.
   if(c.audience_district!==undefined) values.audience_district=choice(c.audience_district,DISTRICT_TARGETS);
   if(c.audience_category!==undefined) values.audience_category=choice(c.audience_category,CATEGORY_TARGETS);
   if(c.frequency_cap!==undefined){if(typeof c.frequency_cap!=="number"||!Number.isInteger(c.frequency_cap)||c.frequency_cap<0||c.frequency_cap>20)throw new ApiError("Batas tayang harus 0–20.");values.frequency_cap=c.frequency_cap;}
   if (body.image === "remove") Object.assign(values,{image_data:null,image_hash:null});
   else if (body.image !== "keep") Object.assign(values,jpeg(body.image));
   if (!id) {
    const { count,error } = await client.from(TABLE).select("id",{count:"exact",head:true});
    if(error) throw new ApiError("Tidak dapat memeriksa kapasitas.",503);
    if((count ?? 0)>=MAX_CAMPAIGNS) throw new ApiError("Batas 100 campaign tercapai.",409);
    const result=await client.from(TABLE).insert({ ...values,id:randomUUID(),archived:false }).select(TARGETING_FIELDS).single();
    if(result.error) throw new ApiError(result.error.code==="23505"?"Foto sudah digunakan pada campaign lain.":"Campaign gagal disimpan.",result.error.code==="23505"?409:500);
    return reply({ campaign:result.data });
   }
  } else { if (!id) throw new ApiError("ID diperlukan."); values={...values,archived:body.action==="archive",enabled:false}; }
  if(!id) throw new ApiError("ID diperlukan.");
  const version=text(body.version,80);
  let update=client.from(TABLE).update(values).eq("id",id).eq("updated_at",version);
  if(body.action==="save" || body.action==="archive") update=update.eq("archived",false); else update=update.eq("archived",true);
  const result=await update.select(TARGETING_FIELDS).maybeSingle();
  if(result.error) throw new ApiError(result.error.code==="23505"?"Foto sudah digunakan pada campaign lain.":"Perubahan gagal disimpan.",result.error.code==="23505"?409:500);
  if(!result.data) throw new ApiError("Data telah berubah atau diarsipkan. Muat ulang daftar.",409);
  return reply({ campaign:result.data });
 } catch(e) { return fail(e); }
}
