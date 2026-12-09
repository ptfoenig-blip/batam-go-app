import { v151Active, v151DirectBlocked, v151DownstreamActor } from '../../lib/cabuci-admin-session-v151';
import { createClient } from "@supabase/supabase-js";
export const runtime="nodejs";
export const dynamic="force-dynamic";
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
 if(v151Active()){const actor=v151DownstreamActor(req,'business',operation);if(!actor)throw new ApiError("Akses admin tidak diizinkan.",403);return actor;}
 const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if (!token) throw new ApiError("Login admin diperlukan.", 401);
 const { data, error } = await authClient().auth.getUser(token);
 if (error || !data.user) throw new ApiError("Sesi tidak valid atau telah berakhir. Login ulang.", 401);
 if (!permitted(data.user.id)) throw new ApiError("Akun tidak memiliki izin Advertising Admin.", 403);
 return data.user.id;
}

const scope=()=>process.env.VERCEL_ENV === "production" ? "production" : process.env.VERCEL_ENV === "preview" ? "preview" : "development";
const objects=["advertisers","packages","contracts","payments","links","audit"] as const;
const actions=["advertiser","package","contract","status","payment","void","link","unlink"];
export async function POST(req:Request){
 try{
  if(v151DirectBlocked(req))throw new ApiError("Gunakan Admin Dashboard.",403);
  const legacyActor=v151Active()?null:await adminId(req);
  if(Number(req.headers.get("content-length")||0)>12000) throw new ApiError("Request terlalu besar.",413);
  const raw=await req.text(); if(raw.length>12000) throw new ApiError("Request terlalu besar.",413);
  let body; try{body=JSON.parse(raw);}catch{throw new ApiError("JSON tidak valid.");}
  if(!body||typeof body!=="object"||Array.isArray(body))throw new ApiError("Data tidak valid.");
  const actor=legacyActor??await adminId(req,body.action);
  const client=db(), s=scope();
  if(body.action==="list"){
   // Full list remains backward compatible. Partial lists are scoped and allowlisted.
   const partial: Record<string, readonly (typeof objects[number])[]> = {
    advertiser:["advertisers","audit"], package:["packages","audit"],
    contract:["contracts","audit"], status:["contracts","audit"],
    payment:["payments","contracts","audit"], void:["payments","contracts","audit"],
    link:["links","audit"], unlink:["links","audit"]
   };
   const mode=body.after;
   if(mode!==undefined && (typeof mode!=="string" || !actions.includes(mode))) throw new ApiError("Refresh tidak valid.");
   const tables=mode===undefined?objects:partial[mode];
   const includeCampaigns=mode===undefined||mode==="link"||mode==="unlink";
   const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10), start=new Date(Date.parse(today+"T00:00:00Z")-29*86400000).toISOString().slice(0,10);
   const [queries,campaigns,metrics]=await Promise.all([
    Promise.all(tables.map(t=>{
     const q=client.from("cabuci_business_"+t).select("*").eq("scope",s);
     return t==="audit"?q.order("id",{ascending:false}).limit(30):q.limit(501);
    })),
    includeCampaigns?client.from("cabuci_ad_campaigns").select("id,title,priority,archived,enabled,starts_at,ends_at").limit(501):null,
    includeCampaigns?client.rpc("cabuci_ad_analytics",{p_scope:s,p_start:start,p_end:today}):null
   ]);
   if(queries.some(q=>q.error))throw new ApiError("Database bisnis belum siap. Periksa SQL V12.6.",503);
   if(queries.some((q,i)=>tables[i]!=="audit"&&(q.data?.length??0)>500))throw new ApiError("Batas 500 record per tabel tercapai; perlu pagination.",409);
   if(campaigns&&(campaigns.error||(campaigns.data?.length??0)>500))throw new ApiError("Daftar campaign tidak tersedia.",503);
   const data=Object.fromEntries(tables.map((t,i)=>[t,queries[i].data??[]]));
   return reply({...data,...(includeCampaigns?{campaigns:campaigns?.data??[],analytics:metrics?.error?null:metrics?.data??null}:{}),scope:s,today,revision:"V12.6",performance_revision:"V12.6.1",partial:mode!==undefined});
  }
  if(!actions.includes(body.action)||!body.data||typeof body.data!=="object"||Array.isArray(body.data))throw new ApiError("Operasi tidak valid.");
  const {data,error}=await client.rpc("cabuci_business_write",{p_scope:s,p_actor:actor,p_action:body.action,p_data:body.data});
  if(error){
   const messages:Record<string,string>={"Record changed; refresh":"Data berubah. Refresh dan coba kembali.","Draft changed or locked":"Draft sudah berubah atau terkunci.","Invalid transition":"Perubahan status tidak diizinkan.","Invalid payment or exceeds outstanding":"Pembayaran tidak valid, melebihi outstanding atau tanggal di masa depan.","Contract not payable":"Kontrak belum dapat dibayar.","Advertiser/package unavailable":"Advertiser atau paket tidak tersedia.","Campaign unavailable":"Campaign tidak tersedia.","Payment unavailable or reason missing":"Pembayaran tidak tersedia atau alasan kosong.","Link unavailable":"Relasi tidak tersedia."};
   throw new ApiError(messages[error.message]??(error.code==="23505"?"Data duplikat atau campaign telah terhubung.":"Penyimpanan ditolak. Periksa isian atau refresh data."),409);
  }
  return reply(data);
 }catch(e){if(e instanceof ApiError)return reply({error:e.message},e.status);return reply({error:"Operasi bisnis gagal."},500);}
}
