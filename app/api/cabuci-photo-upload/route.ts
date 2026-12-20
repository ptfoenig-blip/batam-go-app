import { confirmCabuciUpload } from '../../lib/cabuci-upload-confirm-j10m';
import { capacityStart, capacitySettle, CapacityUploadError } from '../../lib/cabuci-capacity-upload-s5c';
// CABUCI V13.1 - Secure Photo Upload API
// STEP 06C.2B.3J - STAGING ONLY

import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
import sharp from 'sharp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const BUCKET = 'cabuci-listing-photos';
const REVISION = 'V13.1_SECURE_PHOTO_UPLOAD';

const MAX_INPUT = 4000000;
const MAX_OUTPUT = 2000000;
const MAX_DIMENSION = 1280;
const MAX_PIXELS = 24000000;

const FORMATS: Record<string, string> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp'
};

type Config = {
  pub: string;
  secret: string;
};

type PhotoState = {
  photo_id: string;
  object_path?: string;
  position?: number;
  state: string;
};

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function fail(message: string, status: number) {
  return reply({ ok: false, error: message }, status);
}

function enabled(req: Request) {
  return process.env.VERCEL_ENV === 'preview'
    && process.env.VERCEL_GIT_COMMIT_REF === 'staging'
    && new URL(req.url).origin === ORIGIN;
}

function config(): Config | null {
  const base = process.env.CABUCI_SELLER_SUPABASE_URL
    ?.trim().replace(/\/$/, '');

  const pub = process.env
    .CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();

  const secret = process.env
    .CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();

  return base === TARGET
    && pub?.startsWith('sb_publishable_')
    && secret?.startsWith('sb_secret_')
    ? { pub, secret }
    : null;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    && value !== '00000000-0000-0000-0000-000000000000';
}


function call(
  path: string,
  key: string,
  init: RequestInit = {}
) {
  const headers = new Headers(init.headers);
  headers.set('apikey', key);

  return fetch(TARGET + path, {
    ...init,
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(12000)
  });
}

async function authenticate(req: Request, cfg: Config) {
  let token: string | undefined;
  try { token = (await resolvePersistentSession(req))?.access; }
  catch (error) { if (error instanceof SessionError) throw new ApiError(error.status, error.status === 401 ? "Silakan masuk kembali." : error.status === 403 ? "Akun tidak dapat digunakan." : "Layanan akun belum tersedia."); throw error; }

  if (!token) {
    throw new ApiError(401, 'Silakan masuk terlebih dahulu.');
  }

  const res = await call('/auth/v1/user', cfg.pub, {
    headers: {
      Authorization: 'Bearer ' + token
    }
  });

  if (!res.ok) {
    if ([400, 401, 403, 404].includes(res.status)) {
      throw new ApiError(401, 'Silakan masuk kembali.');
    }
    if (res.status === 429) {
      throw new ApiError(429, 'Coba kembali beberapa saat lagi.');
    }
    throw new ApiError(503, 'Layanan belum tersedia.');
  }

  const user = await res.json();

  if (
    !isUuid(user.id)
    || typeof user.email !== 'string'
    || !user.email_confirmed_at
    || user.is_anonymous === true
  ) {
    throw new ApiError(403, 'Akun tidak dapat digunakan.');
  }

  // Seller status, listing ownership and draft status
  // are validated again inside the database RPC.

  return user.id.toLowerCase();
}

async function rpc(
  name: string,
  args: object,
  cfg: Config
): Promise<PhotoState> {

  const res = await call(
    '/rest/v1/rpc/' + name,
    cfg.secret,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(args)
    }
  );

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (data?.code === '42501') {
      throw new ApiError(403, 'Foto atau iklan tidak tersedia.');
    }

    if (data?.code === '23505') {
      throw new ApiError(409, 'Posisi foto sudah digunakan.');
    }

    if (data?.code === '22023') {
      throw new ApiError(409, 'Foto belum dapat diproses.');
    }

    throw new ApiError(503, 'Layanan belum tersedia. Coba kembali.');
  }

  if (!data || typeof data.state !== 'string') {
    throw new ApiError(503, 'Foto belum dapat dikonfirmasi.');
  }

  return data as PhotoState;
}

async function readImage(req: Request) {
  const declared = req.headers.get('content-length');

  if (
    declared !== null
    && (!/^\d+$/.test(declared)
      || Number(declared) > MAX_INPUT)
  ) {
    throw new ApiError(413, 'Ukuran foto terlalu besar.');
  }

  if (!req.body) {
    throw new ApiError(400, 'Pilih foto terlebih dahulu.');
  }

  const reader = req.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.byteLength;

      if (size > MAX_INPUT) {
        await reader.cancel().catch(() => {});
        throw new ApiError(413, 'Ukuran foto terlalu besar.');
      }

      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }

  if (!size) {
    throw new ApiError(400, 'Foto tidak tersedia.');
  }

  return Buffer.concat(chunks, size);
}

async function processImage(input: Buffer, mime: string) {
  const options = {
    limitInputPixels: MAX_PIXELS,
    failOn: 'warning' as const
  };

  try {
    const metadata = await sharp(input, options).metadata();

    if (
      metadata.format !== FORMATS[mime]
      || !metadata.width
      || !metadata.height
      || metadata.width * metadata.height > MAX_PIXELS
      || (metadata.pages || 1) > 1
    ) {
      throw new ApiError(415, 'Format foto tidak didukung.');
    }

    for (const quality of [82, 65, 48]) {
      const result = await sharp(input, options)
        .rotate()
        .resize(MAX_DIMENSION, MAX_DIMENSION, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .flatten({ background: '#ffffff' })
        .toColourspace('srgb')
        .jpeg({ quality })
        .toBuffer({ resolveWithObject: true });

      if (
        result.info.width <= MAX_DIMENSION
        && result.info.height <= MAX_DIMENSION
        && result.data.length <= MAX_OUTPUT
      ) {
        return result;
      }
    }

    throw new ApiError(413, 'Foto terlalu besar untuk disimpan.');

  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(
      415,
      'Foto tidak dapat dibaca. Gunakan foto lain.'
    );
  }
}

async function boundedStoredImage(res: Response, limit: number): Promise<Buffer | null> {
  if (!res.body) return null;
  const reader = res.body.getReader();
  const data = Buffer.alloc(limit);
  let offset = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) return offset === limit ? data : null;
      if (next.value.length > limit - offset) {
        await reader.cancel();
        return null;
      }
      data.set(next.value, offset);
      offset += next.value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

async function sameStoredImage(
  path: string,
  expected: Buffer,
  cfg: Config
) {
  const res = await call(
    '/storage/v1/object/authenticated/' + BUCKET + '/' + path,
    cfg.secret
  );

  if (!res.ok) { await res.body?.cancel(); return false; }

  const type = res.headers.get('content-type') || '';

  if (type.split(';')[0].trim() !== 'image/jpeg') {
    await res.body?.cancel();
    return false;
  }

  const actual = await boundedStoredImage(res, expected.length);
  if (!actual) return false;

  return actual.length === expected.length
    && actual.equals(expected);
}

async function cleanupCancelled(
  path: string,
  cfg: Config
) {
  try {
    const res = await call(
      '/storage/v1/object/' + BUCKET,
      cfg.secret,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prefixes: [path]
        })
      }
    );

    return res.ok;

  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  if (!enabled(req)) {
    return fail('Tidak tersedia.', 404);
  }

  if (!config()) {
    return fail('Layanan belum tersedia.', 503);
  }

  return reply({
    ok: true,
    revision: REVISION,
    scope: 'preview',
    authentication: 'email_otp',
    storage: 'private',
    max_photos: 5,
    max_input_bytes: MAX_INPUT,
    max_output_bytes: MAX_OUTPUT,
    max_dimension: MAX_DIMENSION,
    output_format: 'image/jpeg',
    recovery_enabled: true,
    publication_enabled: false
  });
}

export async function POST(req: Request) {
  if (!enabled(req)) {
    return fail('Tidak tersedia.', 404);
  }

  if (
    req.headers.get('origin') !== ORIGIN
    || req.headers.get('sec-fetch-site') === 'cross-site'
  ) {
    return fail('Permintaan tidak diizinkan.', 403);
  }

  const cfg = config();

  if (!cfg) {
    return fail('Layanan belum tersedia.', 503);
  }

  try {
    const actor = await authenticate(req, cfg);

    const action = req.headers.get('x-cabuci-action');

    const listing = req.headers
      .get('x-cabuci-listing-id')?.toLowerCase();

    const photo = req.headers
      .get('x-cabuci-photo-id')?.toLowerCase();

    if (
      !['upload', 'recover'].includes(action || '')
      || !isUuid(listing)
      || !isUuid(photo)
    ) {
      throw new ApiError(400, 'Permintaan foto tidak valid.');
    }

    const args = {
      p_actor_id: actor,
      p_listing_id: listing,
      p_photo_id: photo
    };

    const path = listing + '/' + photo + '.jpg';

    if (action === 'recover') {

      if (req.body) {
        const reader = req.body.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              await reader.cancel().catch(() => {});
              throw new ApiError(400, 'Permintaan tidak valid.');
            }
          }
        } finally {
          reader.releaseLock();
        }
      }

      const recovered = await rpc(
        'cabuci_photo_recover_v131',
        args,
        cfg
      );

      if (recovered.photo_id !== photo) {
        throw new ApiError(503, 'Foto belum dapat dikonfirmasi.');
      }

      if (recovered.state === 'cancelled') {
        const cleaned = await cleanupCancelled(path, cfg);

        return reply({
          ok: true,
          photo_id: photo,
          state: 'cancelled',
          cleanup_pending: !cleaned
        });
      }

      if (recovered.state === 'attached') {
        return reply({
          ok: true,
          photo_id: photo,
          state: 'attached',
          position: recovered.position
        });
      }

      if (recovered.state === 'reserved') {
        return reply({
          ok: false,
          photo_id: photo,
          state: 'reserved',
          message: 'Foto masih dalam proses. Coba kembali.'
        }, 409);
      }

      return fail('Foto memerlukan pemulihan.', 409);
    }

    const positionText = req.headers
      .get('x-cabuci-position') || '';

    if (!/^[1-5]$/.test(positionText)) {
      throw new ApiError(400, 'Posisi foto tidak valid.');
    }

    const position = Number(positionText);

    const mime = (req.headers.get('content-type') || '')
      .split(';')[0].trim().toLowerCase();

    if (!Object.hasOwn(FORMATS, mime)) {
      throw new ApiError(415, 'Gunakan foto JPEG, PNG atau WebP.');
    }

    const input = await readImage(req);
    const image = await processImage(input, mime);

    const reserved = await rpc(
      'cabuci_photo_reserve_v131',
      {
        ...args,
        p_position: position,
        p_byte_size: image.data.length,
        p_width_px: image.info.width,
        p_height_px: image.info.height
      },
      cfg
    );

    if (
      reserved.photo_id !== photo
      || reserved.object_path !== path
      || !['reserved', 'attached'].includes(reserved.state)
    ) {
      throw new ApiError(503, 'Foto belum dapat dikonfirmasi.');
    }

    // Reconcile existing reservations before attempting upload.

    const state = await rpc(
      'cabuci_photo_recover_v131',
      args,
      cfg
    );

    if (state.photo_id !== photo) {
      throw new ApiError(503, 'Foto belum dapat dikonfirmasi.');
    }

    if (state.state === 'cancelled') {
      await cleanupCancelled(path, cfg);

      return reply({
        ok: false,
        photo_id: photo,
        state: 'cancelled',
        message: 'Silakan unggah ulang foto.'
      }, 409);
    }

    if (state.state === 'attached') {
      if (!await sameStoredImage(path, image.data, cfg)) {
        return fail('Foto sudah digunakan.', 409);
      }

      return reply({
        ok: true,
        photo_id: photo,
        position,
        state: 'attached'
      });
    }

    if (state.state !== 'reserved') {
      return fail('Foto memerlukan pemulihan.', 409);
    }

    // Private storage upload.
    // Never overwrite an existing object.

    const verifiedExistingBeforeUpload = await sameStoredImage(path, image.data, cfg);
    if (!verifiedExistingBeforeUpload) {
      if (req.signal.aborted) return fail('Upload dibatalkan.', 409);
      await capacityStart('marketplace', BUCKET, path, image.data.length);
      const confirmed = await confirmCabuciUpload(
        () => call('/storage/v1/object/' + BUCKET + '/' + path, cfg.secret, {
          method: 'POST',
          headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'false', 'Cache-Control': '3600' },
          body: new Uint8Array(image.data)
        }),
        () => sameStoredImage(path, image.data, cfg)
      );
      if (!confirmed) {
        return reply({
          ok: false, photo_id: photo, state: 'pending',
          message: 'Upload belum selesai. Silakan coba kembali.'
        }, 409);
      }
    }
    await capacitySettle('marketplace', BUCKET, path, image.data.length, verifiedExistingBeforeUpload);

    let finalized: PhotoState;

    try {
      finalized = await rpc(
        'cabuci_photo_finalize_v131',
        args,
        cfg
      );
    } catch (error) {
      // Do not blindly delete storage objects after failure.
      // Only a confirmed cancelled state permits cleanup.

      try {
        const recovery = await rpc(
          'cabuci_photo_recover_v131',
          args,
          cfg
        );

        if (
          recovery.photo_id === photo
          && recovery.state === 'cancelled'
        ) {
          await cleanupCancelled(path, cfg);
        }
      } catch {
        // Preserve the reservation for a subsequent retry.
      }

      throw error;
    }

    if (
      finalized.photo_id !== photo
      || finalized.state !== 'attached'
      || finalized.position !== position
    ) {
      throw new ApiError(503, 'Foto belum dapat dikonfirmasi.');
    }

    return reply({
      ok: true,
      photo_id: photo,
      position,
      state: 'attached',
      byte_size: image.data.length,
      width_px: image.info.width,
      height_px: image.info.height
    }, 201);

  } catch (error) {
    if (error instanceof CapacityUploadError) return fail(error.message, error.status);
    if (error instanceof ApiError) {
      return fail(error.message, error.status);
    }

    return fail(
      'Layanan belum tersedia. Silakan coba kembali.',
      503
    );
  }
}
