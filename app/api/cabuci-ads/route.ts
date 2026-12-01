import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";
import { activeCampaign, CAMPAIGN_FIELDS, FORMATS, THEMES, PLACEMENTS, TARGETS, MAX_IMAGE_BYTES, MAX_CAMPAIGNS } from "../../cabuci-advertising";
import type { Campaign } from "../../cabuci-advertising";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TABLE = "cabuci_ad_campaigns";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers });
class ApiError extends Error { constructor(message: string, public status = 400) { super(message); } }
function env(name: string, fallback?: string) { const v = process.env[name] || (fallback ? process.env[fallback] : undefined); if (!v) throw new ApiError(`Konfigurasi V12 ${name} belum tersedia.`, 503); return v; }
function db() { return createClient(env("CABUCI_ADS_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"), env("CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }); }
function authClient() { return createClient(env("CABUCI_ADS_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"), env("CABUCI_ADS_SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }); }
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
   const diagnostic = { code, upstream_status: httpStatus, category };
   console.error("CABUCI V12 campaign read failed", diagnostic);
   return reply({ error: "Database advertising belum dapat diakses.", ...(process.env.VERCEL_ENV === "preview" ? { diagnostic } : {}) }, 503);
  }
  return reply({ campaigns: ((data ?? []) as Campaign[]).filter(c=>activeCampaign(c)) });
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
   return reply({ campaigns: rows.data ?? [], audit: audit.data ?? [] });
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
