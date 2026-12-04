// CABUCI V13.1
// STEP 06C.2B.5C - Secure Publication API
// STAGING ONLY

import { createHmac, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const COOKIE = "__Host-cabuci_account";
const REVISION = "V13.1_SECURE_PUBLICATION";
const MAX_BODY = 4096;

function enabled(req: Request) {
  return process.env.VERCEL_ENV === "preview"
    && process.env.VERCEL_GIT_COMMIT_REF === "staging"
    && new URL(req.url).origin === ORIGIN;
}

function config() {
  const base = process.env.CABUCI_SELLER_SUPABASE_URL
    ?.trim().replace(/\/$/, "");

  const pub = process.env
    .CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();

  const secret = process.env
    .CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();

  return base === TARGET
    && pub?.startsWith("sb_publishable_")
    && secret?.startsWith("sb_secret_")
    ? { pub, secret }
    : null;
}

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function fail(error: string, status: number) {
  return reply({ ok: false, error }, status);
}

function isUuid(v: unknown): v is string {
  return typeof v === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
    && v !== "00000000-0000-0000-0000-000000000000";
}

function tokenFrom(req: Request, secret: string) {
  const raw = req.headers.get("cookie")
    ?.split(";")
    .map(v => v.trim())
    .find(v => v.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1) || "";

  if (raw.length > 3800) return "";

  const split = raw.lastIndexOf("~");

  if (split < 1) return "";

  const token = raw.slice(0, split);
  const signature = raw.slice(split + 1);

  if (
    token.length >= 3700
    || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)
    || !/^[0-9a-f]{64}$/.test(signature)
  ) return "";

  const expected = createHmac("sha256", secret)
    .update("cabuci-account-otp-v1:" + token)
    .digest("hex");

  return timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expected, "hex")
  ) ? token : "";
}

function call(
  path: string,
  key: string,
  init: RequestInit = {}
) {
  const headers = new Headers(init.headers);
  headers.set("apikey", key);

  return fetch(TARGET + path, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000)
  });
}

async function readBody(req: Request): Promise<{
  status: number;
  data?: Record<string, unknown>;
}> {
  const declared = req.headers.get("content-length");

  if (
    declared !== null &&
    (!/^\d+$/.test(declared) ||
     Number(declared) > MAX_BODY)
  ) {
    return { status: 413 };
  }

  if (!req.body) return { status: 400 };

  const reader = req.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.byteLength;

      if (size > MAX_BODY) {
        await reader.cancel().catch(() => {});
        return { status: 413 };
      }

      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }

  try {
    const data = JSON.parse(
      Buffer.concat(chunks, size).toString("utf8")
    );

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return { status: 400 };
    }

    return { status: 200, data };

  } catch {
    return { status: 400 };
  }
}

export async function GET(req: Request) {
  if (!enabled(req)) {
    return fail("Tidak tersedia.", 404);
  }

  if (!config()) {
    return fail("Layanan belum tersedia.", 503);
  }

  return reply({
    ok: true,
    revision: REVISION,
    scope: "preview",
    authentication: "email_otp",
    publication_enabled: true,
    confirmation_required: true,
    owner_only: true,
    automatic_publication: false,
    storage: "private",
    min_photos: 1,
    max_photos: 5
  });
}

export async function POST(req: Request) {
  if (!enabled(req)) {
    return fail("Tidak tersedia.", 404);
  }

  if (
    req.headers.get("origin") !== ORIGIN
    || req.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  if (
    req.headers.get("content-type")
      ?.split(";")[0].trim().toLowerCase()
      !== "application/json"
  ) {
    return fail("Format tidak valid.", 415);
  }

  const cfg = config();

  if (!cfg) {
    return fail("Layanan belum tersedia.", 503);
  }

  try {
    const token = tokenFrom(req, cfg.secret);

    if (!token) {
      return fail("Silakan masuk terlebih dahulu.", 401);
    }

    const auth = await call(
      "/auth/v1/user",
      cfg.pub,
      {
        headers: {
          Authorization: "Bearer " + token
        }
      }
    );

    if (!auth.ok) {
      if ([400, 401, 403, 404].includes(auth.status)) {
        return fail("Silakan masuk kembali.", 401);
      }

      if (auth.status === 429) {
        return fail("Coba kembali beberapa saat lagi.", 429);
      }

      return fail("Layanan belum tersedia.", 503);
    }

    const user = await auth.json();

    if (
      !isUuid(user.id)
      || typeof user.email !== "string"
      || !user.email_confirmed_at
      || user.is_anonymous === true
    ) {
      return fail("Akun tidak dapat digunakan.", 403);
    }

    const parsed = await readBody(req);

    if (!parsed.data || parsed.status !== 200) {
      return fail(
        parsed.status === 413
          ? "Permintaan terlalu besar."
          : "Format tidak valid.",
        parsed.status
      );
    }

    const b = parsed.data;

    const allowed = [
      "action",
      "listing_id",
      "confirm"
    ];

    if (
      Object.keys(b).some(k => !allowed.includes(k))
      || b.action !== "publish"
      || b.confirm !== true
      || !isUuid(b.listing_id)
    ) {
      return fail(
        "Konfirmasi penerbitan diperlukan.",
        400
      );
    }

    const listingId = b.listing_id.toLowerCase();

    // Actor identity comes exclusively from OTP session.
    // Database RPC validates ownership, listing status,
    // photo integrity, reservations and anti-spam limits.

    const response = await call(
      "/rest/v1/rpc/cabuci_listing_publish_v131",
      cfg.secret,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_actor_id: user.id,
          p_listing_id: listingId
        })
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (data?.code === "42501") {
        return fail(
          "Iklan atau akun tidak dapat digunakan.",
          403
        );
      }

      if (data?.code === "22023") {
        return fail(
          "Lengkapi informasi dan foto barang terlebih dahulu.",
          400
        );
      }

      if (
        data?.code === "P0001" &&
        data?.message === "Publication limit reached"
      ) {
        return fail(
          "Batas penerbitan iklan tercapai.",
          429
        );
      }

      if (data?.code === "23505") {
        return fail("Terjadi konflik penerbitan.", 409);
      }

      return fail("Iklan belum dapat diterbitkan.", 503);
    }

    if (
      !data
      || data.listing_id !== listingId
      || data.status !== "published"
      || typeof data.published_at !== "string"
      || !Number.isFinite(Date.parse(data.published_at))
      || typeof data.changed !== "boolean"
    ) {
      return fail(
        "Status penerbitan belum dapat dikonfirmasi.",
        503
      );
    }

    return reply({
      ok: true,
      listing_id: listingId,
      status: "published",
      published_at: data.published_at,
      changed: data.changed
    });

  } catch {
    return fail(
      "Layanan belum tersedia. Silakan coba kembali.",
      503
    );
  }
}
