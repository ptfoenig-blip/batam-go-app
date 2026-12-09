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
 if(v151Active()){const actor=v151DownstreamActor(req,'reports',operation);if(!actor)throw new ApiError("Akses admin tidak diizinkan.",403);return actor;}
 const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if (!token) throw new ApiError("Login admin diperlukan.", 401);
 const { data, error } = await authClient().auth.getUser(token);
 if (error || !data.user) throw new ApiError("Sesi tidak valid atau telah berakhir. Login ulang.", 401);
 if (!permitted(data.user.id)) throw new ApiError("Akun tidak memiliki izin Advertising Admin.", 403);
 return data.user.id;
}

const scope=()=>process.env.VERCEL_ENV === "production" ? "production" : process.env.VERCEL_ENV === "preview" ? "preview" : "development";
function dateOnly(v:unknown):string {
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))throw new ApiError("Tanggal tidak valid.");
 const d=new Date(v+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v)throw new ApiError("Tanggal tidak valid.");return v;
}
export async function POST(req:Request){
 try{
  if(v151DirectBlocked(req))throw new ApiError("Gunakan Admin Dashboard.",403);
  if(!v151Active())await adminId(req);
  if(Number(req.headers.get("content-length")||0)>4096)throw new ApiError("Request terlalu besar.",413);
  const raw=await req.text();if(raw.length>4096)throw new ApiError("Request terlalu besar.",413);
  let body:Record<string,unknown>;try{const v=JSON.parse(raw);if(!v||typeof v!=="object"||Array.isArray(v))throw new Error();body=v;}catch{throw new ApiError("JSON tidak valid.");}
  if(v151Active())await adminId(req,body.action);
  const client=db(),s=scope();
  if(body.action==="catalog"){
   const {data,error}=await client.rpc("cabuci_business_report_catalog_v128",{p_scope:s});
   if(error||!data||!Array.isArray(data.contracts))throw new ApiError("Katalog laporan belum tersedia. Periksa SQL V12.8.",503);
   if(data.contracts.length>500)throw new ApiError("Batas 500 kontrak tercapai. Pagination diperlukan.",409);
   return reply({...data,revision:"V12.8"});
  }
  if(body.action!=="report")throw new ApiError("Operasi tidak valid.");
  const id=body.contract_id;
  if(typeof id!=="string"||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(id))throw new ApiError("Pilih kontrak valid.");
  const start=dateOnly(body.start),end=dateOnly(body.end),today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),earliest=new Date(Date.parse(today+"T00:00:00Z")-89*86400000).toISOString().slice(0,10);
  if(start>end||end>today||start<earliest)throw new ApiError("Pilih rentang dalam 90 hari terakhir (WIB).");
  const {data,error}=await client.rpc("cabuci_business_report_v128",{p_scope:s,p_contract:id,p_start:start,p_end:end});
  if(error||!data){const messages:Record<string,string>={"Contract unavailable":"Kontrak tidak tersedia.","Outside contract range":"Periode di luar tanggal kontrak.","Invalid report range":"Periode tidak valid."};throw new ApiError(error&&messages[error.message]||"Laporan belum tersedia. Periksa SQL V12.8.",error&&messages[error.message]?400:503);}
  return reply({report:data,revision:"V12.8"});
 }catch(e){if(e instanceof ApiError)return reply({error:e.message},e.status);return reply({error:"Gagal memuat laporan."},500);}
}
