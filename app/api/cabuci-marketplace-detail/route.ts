import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const categories = new Set(["properti", "otomotif", "elektronik", "perkakas", "lainnya"]);
const districts = new Set(["batam-kota", "batu-aji", "batu-ampar", "belakang-padang", "bengkong", "bulang", "galang", "lubuk-baja", "nongsa", "sagulung", "sei-beduk", "sekupang"]);
function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: {
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin"
  }});
}
function fail(error: string, status: number) { return reply({ ok: false, error }, status); }
export async function GET(req: NextRequest) {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "staging" || req.nextUrl.origin !== ORIGIN) return fail("Tidak tersedia.", 404);
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail("Permintaan tidak diizinkan.", 403);
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if (base !== TARGET || !key?.startsWith("sb_secret_")) return fail("Layanan belum tersedia.", 503);
  const q = req.nextUrl.searchParams;
  for (const name of q.keys()) if (name !== "listing_id" || q.getAll(name).length !== 1) return fail("Permintaan tidak valid.", 400);
  const id = q.get("listing_id")?.toLowerCase();
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return fail("Permintaan tidak valid.", 400);
  try {
    const r = await fetch(TARGET + "/rest/v1/rpc/cabuci_marketplace_detail_v131", {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_listing_id: id }), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) return fail("Barang belum dapat dimuat.", r.status === 429 ? 429 : 503);
    const d = await r.json();
    if (d === null) return fail("Barang tidak tersedia.", 404);
    if (!d || d.id !== id || typeof d.title !== "string" || d.title.length < 3 || d.title.length > 160 || typeof d.description !== "string" || d.description.length < 1 || d.description.length > 2000 || !Number.isSafeInteger(d.price_idr) || d.price_idr < 1 || d.price_idr > 999999999999999 || !categories.has(d.category) || !districts.has(d.district) || typeof d.published_at !== "string" || !Number.isFinite(Date.parse(d.published_at)) || !Array.isArray(d.photo_positions) || d.photo_positions.length < 1 || d.photo_positions.length > 5 || d.photo_positions[0] !== 1) return fail("Data barang belum tersedia.", 503);
    const positions: number[] = [];
    for (const p of d.photo_positions) {
      if (!Number.isInteger(p) || p < 1 || p > 5 || (positions.length > 0 && p <= positions[positions.length - 1])) return fail("Data foto belum tersedia.", 503);
      positions.push(p);
    }
    const photos = positions.map(position => ({ position, image_url: "/api/cabuci-marketplace-photo?listing_id=" + id + "&position=" + position }));
    return reply({ ok: true, revision: "V13.1_PRODUCT_DETAIL_API", scope: "preview", guest_access: true, listing: {
      id, title: d.title, description: d.description, price_idr: d.price_idr, category: d.category, district: d.district, published_at: d.published_at, photos
    }});
  } catch { return fail("Barang belum dapat dimuat. Coba lagi.", 503); }
}
