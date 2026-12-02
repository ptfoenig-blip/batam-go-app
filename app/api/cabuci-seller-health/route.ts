import { POST as adminSession } from '../cabuci-admin/route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const tables = ['cabuci_sellers', 'cabuci_seller_verifications', 'cabuci_seller_audit'];
const buckets = [
  { id: 'cabuci-identity-private', types: ['image/jpeg', 'image/png'] },
  { id: 'cabuci-ownership-private', types: ['image/jpeg', 'image/png', 'application/pdf'] },
];
const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
});

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== 'preview' ||
      (process.env.VERCEL_GIT_COMMIT_REF && process.env.VERCEL_GIT_COMMIT_REF !== 'staging')) {
    return json({ error: 'Preview staging only.' }, 404);
  }
  try {
    // Reuse existing V12.9 server-side admin authentication. No new admin credentials.
    const session = await adminSession(new Request(new URL('/api/cabuci-admin', req.url), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': new URL(req.url).origin,
        'Cookie': req.headers.get('cookie') || '',
      },
      body: JSON.stringify({ action: 'session' }),
    }));
    if (!session.ok) return json({ error: 'Sesi admin diperlukan. Login di /admin lalu buka ulang test ini.' }, session.status === 503 ? 503 : 401);
    const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '');
    const pub = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
    const secret = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
    if (base !== TARGET || !pub?.startsWith('sb_publishable_') || !secret?.startsWith('sb_secret_')) {
      return json({ ok: false, revision: 'V13.0_PREFLIGHT', error: 'Periksa tiga environment variables V13 dan project target.' }, 503);
    }
    // New opaque keys are passed only in apikey, never returned to browser.
    const get = (path: string, key: string) => fetch(TARGET + path, {
      headers: { apikey: key }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    const [auth, ...results] = await Promise.all([
      get('/auth/v1/settings', pub),
      ...tables.map(t => get(`/rest/v1/${t}?select=id&limit=0`, secret)),
      ...tables.map(t => get(`/rest/v1/${t}?select=id&limit=0`, pub)),
      ...buckets.map(b => get(`/storage/v1/bucket/${b.id}`, secret)),
    ]);
    const tableChecks = tables.map((table, i) => ({
      table, server_read: results[i].ok,
      anonymous_read_denied: [401, 403].includes(results[i + tables.length].status),
    }));
    const bucketChecks = await Promise.all(buckets.map(async (b, i) => {
      const r = results[2 * tables.length + i];
      const d = r.ok ? await r.json().catch(() => null) : null;
      const actual = Array.isArray(d?.allowed_mime_types) ? d.allowed_mime_types : [];
      const size = Number(d?.file_size_limit);
      return { bucket: b.id, server_read: r.ok, private: d?.public === false,
        size_limit_ok: size === 2000000 || size === 2097152,
        mime_types_ok: actual.length === b.types.length && b.types.every(t => actual.includes(t)) };
    }));
    const ok = auth.ok && tableChecks.every(t => t.server_read && t.anonymous_read_denied) &&
      bucketChecks.every(b => b.server_read && b.private && b.size_limit_ok && b.mime_types_ok);
    return json({ ok, revision: 'V13.0_PREFLIGHT', scope: 'preview', existing_admin_session: true,
      seller_auth_api: auth.ok, tables: tableChecks, buckets: bucketChecks }, ok ? 200 : 503);
  } catch {
    return json({ ok: false, revision: 'V13.0_PREFLIGHT', error: 'Koneksi atau konfigurasi belum berhasil. Tidak ada data diubah.' }, 503);
  }
}
