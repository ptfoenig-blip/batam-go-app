import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const COOKIE = "__Host-cabuci_account";
const statuses = new Set(["draft", "published", "held", "sold", "withdrawn"]);
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date = (v: unknown): v is string => typeof v === "string" && v.length <= 48 && Number.isFinite(Date.parse(v));
function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: {
    "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie",
    "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin"
  }});
}
const fail = (error: string, status: number) => reply({ok:false,error},status);
function tokenOf(req: NextRequest, key: string): string | null {
  const raw = req.headers.get("cookie") || "";
  const found = raw.split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
  if (found.length !== 1) return null;
  const value = found[0].slice(COOKIE.length+1);
  if (value.length > 8192) return null;
  const split = value.lastIndexOf("~");
  if (split < 1) return null;
  const token = value.slice(0,split), sig = value.slice(split+1);
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) || !/^[a-f0-9]{64}$/.test(sig)) return null;
  const expected = createHmac("sha256",key).update("cabuci-account-otp-v1:"+token).digest();
  return timingSafeEqual(expected,Buffer.from(sig,"hex")) ? token : null;
}
export async function GET(req: NextRequest) {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "staging" || req.nextUrl.origin !== ORIGIN) return fail("Tidak tersedia.",404);
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  if ((origin && origin !== ORIGIN) || (site && site !== "same-origin" && site !== "none")) return fail("Permintaan tidak diizinkan.",403);
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,"");
  const key = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  const pub = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (base !== TARGET || !key?.startsWith("sb_secret_") || !pub?.startsWith("sb_publishable_")) return fail("Layanan belum tersedia.",503);
  const token = tokenOf(req,key);
  if (!token) return fail("Silakan masuk terlebih dahulu.",401);
  const params = req.nextUrl.searchParams;
  for (const name of params.keys()) {
    if (!["limit","status","before_at","before_id"].includes(name) || params.getAll(name).length !== 1) return fail("Parameter tidak valid.",400);
  }
  const limitText = params.get("limit") ?? "20", limit = Number(limitText);
  const status = params.get("status");
  const beforeAt = params.get("before_at"), beforeId = params.get("before_id");
  if (!/^\d{1,2}$/.test(limitText) || limit<1 || limit>40 || (status!==null && !statuses.has(status)) || (beforeAt===null)!==(beforeId===null) || (beforeAt!==null && !date(beforeAt)) || (beforeId!==null && !uuid(beforeId))) return fail("Parameter tidak valid.",400);
  try {
    const ures = await fetch(TARGET+"/auth/v1/user",{headers:{apikey:pub,Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
    if (!ures.ok) return ures.status===401 || ures.status===403 ? fail("Silakan masuk kembali.",401) : fail("Layanan akun belum tersedia.",503);
    const u = await ures.json();
    if (!u || !uuid(u.id) || typeof u.email !== "string" || !u.email || !u.email_confirmed_at || u.is_anonymous === true || u.deleted_at || (u.banned_until && (!date(u.banned_until) || Date.parse(u.banned_until)>Date.now()))) return fail("Silakan masuk kembali.",401);
    const r = await fetch(TARGET+"/rest/v1/rpc/cabuci_seller_listings_v131",{
      method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_actor_id:u.id,p_limit:limit,p_status:status,p_before_at:beforeAt,p_before_id:beforeId}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)
    });
    if (!r.ok) return fail(r.status===429?"Terlalu banyak permintaan.":"Iklan belum dapat dimuat.",r.status===429?429:503);
    const data = await r.json();
    if (!data || !Array.isArray(data.items) || data.items.length>limit || typeof data.has_more!=="boolean") return fail("Iklan belum dapat dimuat.",503);
    const items = [];
    for (const x of data.items) {
      if (!x || !uuid(x.id) || typeof x.title!=="string" || !statuses.has(x.status) || (status!==null && x.status!==status) || !date(x.created_at) || (x.updated_at!==null && !date(x.updated_at)) || (x.published_at!==null && !date(x.published_at)) || (x.description!==null && typeof x.description!=="string") || (x.price_idr!==null && (!Number.isSafeInteger(x.price_idr)||x.price_idr<1||x.price_idr>999999999999999)) || (x.category!==null && typeof x.category!=="string") || (x.district!==null && typeof x.district!=="string") || !Number.isInteger(x.photo_count) || x.photo_count<0 || x.photo_count>5) return fail("Iklan belum dapat dimuat.",503);
      items.push({id:x.id,title:x.title,description:x.description,price_idr:x.price_idr,category:x.category,district:x.district,status:x.status,created_at:x.created_at,updated_at:x.updated_at,published_at:x.published_at,photo_count:x.photo_count,image_url:x.status==="published"&&x.photo_count>0?"/api/cabuci-marketplace-photo?listing_id="+x.id+"&position=1":null});
    }
    let cursor: {before_at:string;before_id:string}|null = null;
    if (data.has_more) {
      const c = data.next_cursor, last=items[items.length-1];
      if (!c || !date(c.before_at) || !uuid(c.before_id) || items.length!==limit || !last || c.before_id!==last.id || c.before_at!==last.created_at) return fail("Iklan belum dapat dimuat.",503);
      cursor={before_at:c.before_at,before_id:c.before_id};
    }
    return reply({ok:true,revision:"V13.1_SELLER_STUDIO_API",scope:"preview",owner_only:true,items,count:items.length,has_more:data.has_more,next_cursor:cursor});
  } catch {return fail("Iklan belum dapat dimuat. Coba lagi.",503);}
}
