import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const BUCKET = "cabuci-listing-photos";
const MAX_BYTES = 2000000;

function uuid(v: unknown): v is string {
  return typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

function fail(error: string, status: number) {
  return Response.json({ok: false, error}, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

async function lookup(
  key: string,
  id: string,
  position: number
) {
  const r = await fetch(
    TARGET + "/rest/v1/rpc/cabuci_marketplace_photo_v131",
    {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        p_listing_id: id,
        p_position: position
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!r.ok) throw new Error("Lookup unavailable");

  return await r.json();
}

export async function GET(req: NextRequest) {
  if (
    process.env.VERCEL_ENV !== "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF !== "staging" ||
    req.nextUrl.origin !== ORIGIN
  ) return fail("Tidak tersedia.", 404);

  if (req.headers.get("sec-fetch-site") === "cross-site") {
    return fail("Tidak tersedia.", 403);
  }

  const base = process.env.CABUCI_SELLER_SUPABASE_URL
    ?.trim().replace(/\/$/, "");
  const key = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();

  if (base !== TARGET || !key?.startsWith("sb_secret_")) {
    return fail("Foto belum tersedia.", 503);
  }

  const q = req.nextUrl.searchParams;

  for (const name of q.keys()) {
    if (
      !["listing_id", "position", "size"].includes(name) ||
      q.getAll(name).length !== 1
    ) return fail("Permintaan tidak valid.", 400);
  }

  const listingId = q.get("listing_id")?.toLowerCase();
  const positionText = q.get("position") ?? "1";
  const position = Number(positionText);
  const size = q.get("size");
  if (size !== null && (size !== "thumb" || position !== 1)) {
    return fail("Permintaan tidak valid.", 400);
  }

  if (!uuid(listingId) || !/^[1-5]$/.test(positionText)) {
    return fail("Permintaan tidak valid.", 400);
  }

  try {
    const meta = await lookup(key, listingId, position);

    if (meta === null) {
      return fail("Foto tidak tersedia.", 404);
    }

    const path = meta.object_path;
    const segments = typeof path === "string"
      ? path.split("/") : [];

    if (
      meta.listing_id !== listingId ||
      meta.position !== position ||
      meta.bucket !== BUCKET ||
      meta.mime_type !== "image/jpeg" ||
      !Number.isInteger(meta.byte_size) ||
      meta.byte_size < 4 || meta.byte_size > MAX_BYTES ||
      !Number.isInteger(meta.width_px) ||
      !Number.isInteger(meta.height_px) ||
      meta.width_px < 1 || meta.width_px > 1280 ||
      meta.height_px < 1 || meta.height_px > 1280 ||
      segments.length !== 2 ||
      segments[0] !== listingId ||
      !segments[1].endsWith(".jpg") ||
      !uuid(segments[1].slice(0, -4))
    ) return fail("Foto tidak tersedia.", 404);

    const encodedPath = segments
      .map(encodeURIComponent).join("/");

    const r = await fetch(
      TARGET + "/storage/v1/object/authenticated/" +
        BUCKET + "/" + encodedPath,
      {
        headers: {
          apikey: key,
          Accept: "image/jpeg"
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(12000)
      }
    );

    if (!r.ok || !r.body) {
      return fail("Foto tidak tersedia.", 404);
    }

    const declared = r.headers.get("content-length");

    if (
      declared !== null &&
      (!/^\d+$/.test(declared) ||
       Number(declared) > MAX_BYTES)
    ) {
      await r.body.cancel().catch(() => {});
      return fail("Foto tidak tersedia.", 404);
    }

    const reader = r.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;

        total += value.byteLength;

        if (total > MAX_BYTES || total > meta.byte_size) {
          await reader.cancel().catch(() => {});
          return fail("Foto tidak tersedia.", 404);
        }

        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    if (total !== meta.byte_size || total < 4) {
      return fail("Foto tidak tersedia.", 404);
    }

    const bytes = new Uint8Array(total);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }

    if (
      bytes[0] !== 0xff ||
      bytes[1] !== 0xd8 ||
      bytes[total - 2] !== 0xff ||
      bytes[total - 1] !== 0xd9
    ) return fail("Foto tidak tersedia.", 404);

    // CABUCI_LIVE_THUMBS_V133: transform only the validated public cover.
    let output = bytes;
    let outputMime = "image/jpeg";
    if (size === "thumb") {
      try {
        const { default: sharp } = await import("sharp");
        const make = (quality: number) => sharp(bytes, { limitInputPixels: 1280 * 1280, failOn: "error" })
          .rotate().resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
          .webp({ quality, effort: 3 }).toBuffer();
        let thumb = await make(75);
        if (thumb.length > 40000) thumb = await make(62);
        if (thumb.length > 40000) thumb = await make(52);
        if (thumb.length < bytes.length) {
          output = new Uint8Array(thumb);
          outputMime = "image/webp";
        }
      } catch {
        // Fall back to the already validated original; never expose storage URLs.
        console.warn("CABUCI live thumbnail conversion unavailable");
      }
    }
    // Revalidate after download and conversion to reduce visibility race.
    const latest = await lookup(key, listingId, position);

    if (
      !latest ||
      latest.object_path !== path ||
      latest.byte_size !== total
    ) return fail("Foto tidak tersedia.", 404);

    return new Response(output, {
      status: 200,
      headers: {
        "Content-Type": outputMime,
        "Content-Length": String(output.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Disposition": "inline",
        "Content-Security-Policy": "default-src 'none'; sandbox"
      }
    });

  } catch {
    return fail("Foto belum dapat dimuat.", 503);
  }
}
