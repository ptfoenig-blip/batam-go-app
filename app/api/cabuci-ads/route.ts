import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";
import { activeCampaign, CAMPAIGN_FIELDS, FORMATS, THEMES, PLACEMENTS, TARGETS, MAX_IMAGE_BYTES, MAX_CAMPAIGNS, SLOT_POLICY_FIELDS, DEFAULT_SLOT_POLICY, validSlotPolicy } from "../../cabuci-advertising";
import type { Campaign } from "../../cabuci-advertising";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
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
async function adminId(req: Request) {
 const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if (!token) throw new ApiError("Login admin diperlukan.", 401);
 const { data, error } = await authClient().auth.getUser(token);
 if (error || !data.user) throw new ApiError("Sesi tidak valid atau telah berakhir. Login ulang.", 401);
 if (!permitted(data.user.id)) throw new ApiError("Akun tidak memiliki izin Advertising Admin.", 403);
 return data.user.id;
}
function fail(e: unknown) { if (e instanceof ApiError) return reply({ error: e.message }, e.status); console.error("CABUCI V12 unexpected operation failure"); return reply({ error: "Operasi advertising gagal. Periksa konfigurasi dan log server." }, 500); }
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
export async function GET(req: Request) {
 try {
  const client = db(); const imageId = new URL(req.url).searchParams.get("image");
  if (imageId !== null) {
   if (!imageId || imageId.length > 80) throw new ApiError("Foto tidak ditemukan.", 404);
   const { data, error } = await client.from(TABLE).select("enabled,archived,starts_at,ends_at,image_data").eq("id", imageId).maybeSingle();
   if (error) throw new ApiError("Layanan gambar belum tersedia.", 503);
   if (!data || !activeCampaign(data) || !data.image_data) throw new ApiError("Foto tidak ditemukan.", 404);
   return new Response(new Uint8Array(Buffer.from(data.image_data, "base64")), { headers: { ...headers, "Content-Type": "image/jpeg", "Content-Disposition": 'inline; filename="campaign.jpg"' } });
  }
  const { data, error, status } = await client.from(TABLE).select(CAMPAIGN_FIELDS).eq("enabled", true).eq("archived", false).order("priority", { ascending: false }).order("id").limit(MAX_CAMPAIGNS);
  if (error) {
   const rawCode = typeof error.code === "string" ? error.code : "";
   const code = /^(?:PGRST[0-9]{3}|[0-9A-Z]{5})$/.test(rawCode) ? rawCode : "UNKNOWN";
   const httpStatus = Number.isInteger(status) && status >= 100 && status <= 599 ? status : 0;
   const msg = typeof error.message === "string" ? error.message.toLowerCase() : "";
   const category = /invalid api key|no api key|unauthorized|invalid jwt|jwt.*invalid/.test(msg) ? "AUTH_OR_KEY" : /fetch failed|failed to fetch|network|enotfound|getaddrinfo|econnrefused|timeout/.test(msg) ? "NETWORK" : code === "PGRST205" || code === "PGRST204" || code === "42P01" || code === "42703" ? "SCHEMA" : code === "42501" ? "PERMISSION" : httpStatus === 401 || httpStatus === 403 ? "AUTH_OR_PERMISSION" : "OTHER";
   const permission_target = code === "42501" ? (/schema/.test(msg) ? "SCHEMA" : /column/.test(msg) ? "COLUMN" : /table|relation/.test(msg) ? "TABLE" : /row.level security/.test(msg) ? "RLS" : "UNSPECIFIED") : undefined;
   const diagnostic = { revision: "V12.4", code, upstream_status: httpStatus, category, key_kind: keyKind(env("CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY")), permission_target };
   console.error("CABUCI V12 campaign read failed", diagnostic);
   return reply({ error: "Database advertising belum dapat diakses.", ...(process.env.VERCEL_ENV === "preview" ? { diagnostic } : {}) }, 503);
  }
  const policyResult = await client.from(POLICY_TABLE).select(SLOT_POLICY_FIELDS).eq("id",1).maybeSingle();
  const policy = policyResult.error || !validSlotPolicy(policyResult.data) ? DEFAULT_SLOT_POLICY : policyResult.data;
  return reply({ slot_policy: {premium:policy.premium,regular:policy.regular,internal:policy.internal}, campaigns: ((data ?? []) as Campaign[]).filter(c=>activeCampaign(c)), ...(process.env.VERCEL_ENV === "preview" ? { revision: "V12.4" } : {}) });
 } catch(e) { return fail(e); }
}
export async function POST(req: Request) {
 try {
  if (Number(req.headers.get("content-length") || 0) > 360000) throw new ApiError("Ukuran request terlalu besar.", 413);
  const raw = await req.text(); if (raw.length > 360000) throw new ApiError("Ukuran request terlalu besar.", 413);
  let body: Record<string, unknown>; try { body = record(JSON.parse(raw)); } catch { throw new ApiError("JSON tidak valid."); }
  if (body.action === "login") {
   const email = text(body.email, 254); text(body.password, 1024);
   const { data, error } = await authClient().auth.signInWithPassword({ email, password: String(body.password) });
   if (error || !data.user || !data.session || !permitted(data.user.id)) throw new ApiError("Login atau izin admin tidak valid.", 401);
   return reply({ token: data.session.access_token });
  }
  const actor = await adminId(req); const client = db();
  if (body.action === "list") {
   const [rows, audit] = await Promise.all([client.from(TABLE).select(CAMPAIGN_FIELDS).order("archived").order("updated_at", { ascending: false }).limit(MAX_CAMPAIGNS + 1), client.from("cabuci_ad_audit").select("id,campaign_id,action,actor,created_at").order("id", { ascending: false }).limit(30)]);
   if (rows.error || audit.error) throw new ApiError("Database advertising belum siap.", 503);
   if ((rows.data?.length ?? 0) > MAX_CAMPAIGNS) throw new ApiError("Jumlah campaign melebihi batas V12.", 409);
   const policy = await client.from(POLICY_TABLE).select(SLOT_POLICY_FIELDS).eq("id",1).maybeSingle();
   return reply({ campaigns: rows.data ?? [], audit: audit.data ?? [], slot_policy: !policy.error && validSlotPolicy(policy.data) ? policy.data : null });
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
   if (body.image === "remove") Object.assign(values,{image_data:null,image_hash:null});
   else if (body.image !== "keep") Object.assign(values,jpeg(body.image));
   if (!id) {
    const { count,error } = await client.from(TABLE).select("id",{count:"exact",head:true});
    if(error) throw new ApiError("Tidak dapat memeriksa kapasitas.",503);
    if((count ?? 0)>=MAX_CAMPAIGNS) throw new ApiError("Batas 100 campaign tercapai.",409);
    const result=await client.from(TABLE).insert({ ...values,id:randomUUID(),archived:false }).select(CAMPAIGN_FIELDS).single();
    if(result.error) throw new ApiError(result.error.code==="23505"?"Foto sudah digunakan pada campaign lain.":"Campaign gagal disimpan.",result.error.code==="23505"?409:500);
    return reply({ campaign:result.data });
   }
  } else { if (!id) throw new ApiError("ID diperlukan."); values={...values,archived:body.action==="archive",enabled:false}; }
  if(!id) throw new ApiError("ID diperlukan.");
  const version=text(body.version,80);
  let update=client.from(TABLE).update(values).eq("id",id).eq("updated_at",version);
  if(body.action==="save" || body.action==="archive") update=update.eq("archived",false); else update=update.eq("archived",true);
  const result=await update.select(CAMPAIGN_FIELDS).maybeSingle();
  if(result.error) throw new ApiError(result.error.code==="23505"?"Foto sudah digunakan pada campaign lain.":"Perubahan gagal disimpan.",result.error.code==="23505"?409:500);
  if(!result.data) throw new ApiError("Data telah berubah atau diarsipkan. Muat ulang daftar.",409);
  return reply({ campaign:result.data });
 } catch(e) { return fail(e); }
}
