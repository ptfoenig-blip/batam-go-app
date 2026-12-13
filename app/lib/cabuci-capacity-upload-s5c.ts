// STEP15S5C: server-only preview upload admission. Never expose credentials or paths in errors.
import { createHash } from 'node:crypto';

type Project = 'marketplace' | 'commercial';
type Result = { ok?: boolean; code?: string; state?: string };
const configs = {
  marketplace: { url: 'https://fctgkpsdixykwctepgnv.supabase.co', urlEnv: 'CABUCI_SELLER_SUPABASE_URL', keyEnv: 'CABUCI_SELLER_SUPABASE_SECRET_KEY' },
  commercial: { url: 'https://ovtkimgnklricbyyrvln.supabase.co', urlEnv: 'CABUCI_ADS_SUPABASE_URL', keyEnv: 'CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY' }
} as const;
export class CapacityUploadError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const unavailable = () => new CapacityUploadError(503, 'Upload belum dapat diproses. Silakan coba lagi.');
function denied(code?: string): CapacityUploadError {
  if (code === 'database_budget_reached' || code === 'media_budget_exceeded') return new CapacityUploadError(507, 'Kapasitas penyimpanan sementara penuh. Silakan coba lagi nanti.');
  if (code === 'file_size_limit') return new CapacityUploadError(413, 'Ukuran file melebihi batas.');
  if (['already_started_or_closed','reservation_exists','path_reserved','reservation_mismatch','hold_expired','object_exists'].includes(code ?? '')) return new CapacityUploadError(409, 'Upload belum dapat dilanjutkan. Pilih file kembali.');
  return unavailable();
}
// Stable per-object identity allows a byte-verified retry to settle an earlier upload.
function reservationId(project: Project, bucket: string, path: string): string {
  const h = createHash('sha256').update(JSON.stringify(['cabuci-capacity-s5c',project,bucket,path])).digest('hex');
  return `${h.slice(0,8)}-${h.slice(8,12)}-8${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
}
async function invoke(project: Project, op: 'reserve'|'start'|'settle', bucket: string, path: string, bytes: number): Promise<Result> {
  const cfg = configs[project];
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'staging' || process.env[cfg.urlEnv]?.trim().replace(/\/$/,'') !== cfg.url || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > 2097152) throw unavailable();
  const key = process.env[cfg.keyEnv]?.trim();
  if (!key) throw unavailable();
  const headers: Record<string,string> = { apikey:key, 'Content-Type':'application/json' };
  if (!key.startsWith('sb_secret_')) {
    try { if (project !== 'commercial' || key.split('.').length !== 3 || JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role !== 'service_role') throw unavailable(); }
    catch { throw unavailable(); }
    headers.Authorization = 'Bearer '+key;
  }
  try {
    const r = await fetch(cfg.url+'/rest/v1/rpc/cabuci_upload_reservation_s5b', { method:'POST', headers, redirect:'error', cache:'no-store', signal:AbortSignal.timeout(10000), body:JSON.stringify({p_scope:'preview',p_op:op,p_id:reservationId(project,bucket,path),p_bucket:bucket,p_path:path,p_bytes:bytes}) });
    if (!r.ok) { await r.body?.cancel(); throw unavailable(); }
    const data: unknown = await r.json();
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof (data as Result).ok !== 'boolean' || typeof (data as Result).code !== 'string') throw unavailable();
    return data as Result;
  } catch { throw unavailable(); }
}
export async function capacityStart(project: Project, bucket: string, path: string, bytes: number): Promise<void> {
  const held = await invoke(project,'reserve',bucket,path,bytes);
  if (!(held.ok === true && held.code === 'reserved' && held.state === 'held') && !(held.ok === false && held.code === 'reservation_exists' && held.state === 'held')) throw denied(held.code);
  const start = await invoke(project,'start',bucket,path,bytes);
  // Exactly one request can transition to in_flight. Never retry an ambiguous start.
  if (start.ok !== true || start.code !== 'upload_authorized' || start.state !== 'in_flight') throw denied(start.code);
}
export async function capacitySettle(project: Project, bucket: string, path: string, bytes: number, verifiedExisting = false): Promise<void> {
  const done = await invoke(project,'settle',bucket,path,bytes);
  if (done.ok === true && ['settled','already_settled'].includes(done.code ?? '') && done.state === 'settled') return;
  // A byte-verified object created before S5C has no reservation. No new upload occurs in this case.
  if (verifiedExisting && done.ok === false && done.code === 'reservation_not_found') return;
  throw unavailable();
}
