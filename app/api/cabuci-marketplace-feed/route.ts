import {resolvePersistentSession,SessionError} from "../../lib/cabuci-account-session-v132";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-mobile-batam-go.vercel.app";
const REVISION = "V13.1_MARKETPLACE_FEED";

const categories = new Set([
  "properti", "otomotif", "elektronik", "perkakas", "lainnya"
]);

const districts = new Set([
  "batam-kota", "batu-aji", "batu-ampar", "belakang-padang",
  "bengkong", "bulang", "galang", "lubuk-baja", "nongsa",
  "sagulung", "sei-beduk", "sekupang"
]);

function uuid(v: unknown): v is string {
  return typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

function fail(error: string, status: number) {
  return reply({ok: false, error}, status);
}

export async function GET(req: NextRequest) {
  if (
    process.env.VERCEL_ENV !== "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF !== "mobile" ||
    req.nextUrl.origin !== ORIGIN
  ) return fail("Tidak tersedia.", 404);

  if (req.headers.get("sec-fetch-site") === "cross-site") {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const base = process.env.CABUCI_SELLER_SUPABASE_URL
    ?.trim().replace(/\/$/, "");
  const key = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();

  if (base !== TARGET || !key?.startsWith("sb_secret_")) {
    return fail("Layanan belum tersedia.", 503);
  }

  const params = req.nextUrl.searchParams;
  const allowed = new Set([
    "limit", "category", "district", "q", "before_at", "before_id"
  ]);

  for (const name of params.keys()) {
    if (!allowed.has(name) || params.getAll(name).length !== 1) {
      return fail("Parameter tidak valid.", 400);
    }
  }

  const limitText = params.get("limit") ?? "20";
  const limit = Number(limitText);
  const category = params.get("category") || null;
  const district = params.get("district") || null;
  const search = (params.get("q") || "").trim();
  const beforeAt = params.get("before_at") || null;
  const beforeId = params.get("before_id") || null;

  if (
    !/^\d{1,2}$/.test(limitText) ||
    !Number.isInteger(limit) || limit < 1 || limit > 40 ||
    (category !== null && !categories.has(category)) ||
    (district !== null && !districts.has(district)) ||
    search.length > 120 ||
    Boolean(beforeAt) !== Boolean(beforeId) ||
    (beforeAt !== null && (
      beforeAt.length > 40 ||
      !Number.isFinite(Date.parse(beforeAt))
    )) ||
    (beforeId !== null && !uuid(beforeId))
  ) return fail("Parameter pencarian tidak valid.", 400);

  try {
    let actor:string|null=null;
    try {actor=(await resolvePersistentSession(req))?.actor??null;} catch(e){actor=null;}
    const readPage = (ranked:boolean) => fetch(
      TARGET + "/rest/v1/rpc/" + (ranked?"cabuci_feed_r5":"cabuci_marketplace_feed_v131"),
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...(ranked?{p_actor:actor}:{}), p_limit: limit,
          p_category: category,
          p_district: district,
          p_search: search || null,
          p_before_at: beforeAt,
          p_before_id: beforeId
        }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(12000)
      }
    );

    let r=await readPage(true).catch(()=>null);
    const ranked=!!r?.ok;
    if(!r?.ok) r=await readPage(false);
    if (!r.ok) {
      return fail(
        "Barang belum dapat dimuat.",
        r.status === 429 ? 429 : 503
      );
    }

    const data = await r.json();

    if (
      !data ||
      !Array.isArray(data.items) ||
      data.items.length > limit ||
      typeof data.has_more !== "boolean"
    ) return fail("Data barang belum tersedia.", 503);

    const items = [];

    for (const row of data.items) {
      if (
        !row ||
        !uuid(row.id) || (ranked && (!Number.isSafeInteger(row.likes) || row.likes<0 || typeof row.liked!=="boolean" || typeof row.own!=="boolean")) ||
        typeof row.title !== "string" ||
        row.title.length < 3 || row.title.length > 160 ||
        !Number.isSafeInteger(row.price_idr) ||
        row.price_idr < 1 ||
        row.price_idr > 999999999999999 ||
        !categories.has(row.category) ||
        !districts.has(row.district) ||
        typeof row.published_at !== "string" ||
        !Number.isFinite(Date.parse(row.published_at)) ||
        row.cover_position !== 1
      ) return fail("Data barang belum tersedia.", 503);

      items.push({
        id: row.id, likes:ranked?row.likes:-1, liked:ranked?row.liked:false, own:ranked?row.own:false,
        title: row.title,
        price_idr: row.price_idr,
        category: row.category,
        district: row.district,
        published_at: row.published_at,
        image_url:
          "/api/cabuci-marketplace-photo?listing_id=" +
          row.id + "&position=1"
      });
    }

    let cursor = null;

    if (data.has_more) {
      const c = data.next_cursor;

      if (
        !c || !uuid(c.before_id) ||
        typeof c.before_at !== "string" ||
        !Number.isFinite(Date.parse(c.before_at)) ||
        items.length !== limit
      ) return fail("Halaman berikutnya belum tersedia.", 503);

      cursor = {
        before_at: c.before_at,
        before_id: c.before_id
      };
    }

    return reply({
      ok: true,
      revision: REVISION,
      scope: "preview",
      guest_access: true,
      items,
      count: items.length,
      has_more: data.has_more,
      next_cursor: cursor
    });

  } catch {
    return fail("Barang belum dapat dimuat. Coba lagi.", 503);
  }
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "mobile" ||
      req.nextUrl.origin !== ORIGIN || req.headers.get("origin") !== ORIGIN ||
      req.headers.get("sec-fetch-site") === "cross-site" ||
      req.headers.get("content-type")?.split(";")[0] !== "application/json") return fail("Tidak tersedia.",403);
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if (!key?.startsWith("sb_secret_") || process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,"")!==TARGET) return fail("Belum tersedia.",503);
  try {
    const raw=await req.text();
    if(raw.length>128) return fail("Data terlalu panjang.",400);
    const body=JSON.parse(raw);
    if (!body || !uuid(body.id) || typeof body.liked!=="boolean" || Object.keys(body).length!==2) return fail("Data tidak valid.",400);
    const session=await resolvePersistentSession(req);
    if (!session) return fail("Silakan masuk.",401);
    const r=await fetch(TARGET+"/rest/v1/rpc/cabuci_vote_r5",{
      method:"POST",headers:{apikey:key,"Content-Type":"application/json"},
      body:JSON.stringify({p_actor:session.actor,p_listing:body.id,p_liked:body.liked}),
      redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)
    });
    if(!r.ok) return fail("Coba lagi.",503);
    const data=await r.json();
    if(!data || data.liked!==body.liked || !Number.isSafeInteger(data.likes)) return fail("Tidak dapat menyukai iklan ini.",403);
    return reply({ok:true,liked:data.liked,likes:data.likes});
  } catch(e) {
    return fail("Belum dapat menyimpan.",e instanceof SyntaxError?400:e instanceof SessionError && e.status===401?401:503);
  }
}
