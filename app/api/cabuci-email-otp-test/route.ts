// CABUCI V13.1 - isolated staging-only live email OTP diagnostic.
// Requires existing seller session. Never registers users or returns Auth tokens.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const PATH = '/api/cabuci-email-otp-test';
const COOKIE = '__Host-cabuci_seller';
const REVISION = 'V13.1_EMAIL_OTP_TEST_FIX04';
const enabled = () => process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'staging';
const isJwt = (v: unknown): v is string => typeof v === 'string' && v.length < 4096 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);
function config() {
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  return base === TARGET && key?.startsWith('sb_publishable_') ? key : null;
}
function call(path: string, key: string, init: RequestInit = {}) {
  return fetch(TARGET + path, { ...init, headers: { apikey: key, ...init.headers }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) });
}
function page(message: string, status = 200, ready = false, good = false, completed = false) {
  // All message strings below are fixed server literals; no raw upstream errors or user input.
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CABUCI Email OTP Test</title><style>body{font:14px Arial,sans-serif;background:#eff4fa;color:#172033;margin:0;padding:24px 12px}main{max-width:460px;margin:25px auto;background:#fff;border:1px solid #dbe3ed;border-radius:12px;padding:24px}h1{font-size:22px}small{color:#0e7490;font-weight:bold}p{line-height:1.5}form{margin:16px 0}button,input{box-sizing:border-box;width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:7px;font:inherit}button{background:#0e7490;color:white;font-weight:bold;cursor:pointer}input{margin-bottom:10px}a{color:#0e7490}a.done{display:block;text-align:center;background:#0e7490;color:white;text-decoration:none;padding:12px;border-radius:7px;font-weight:bold}.note{background:${good?'#ecfdf5':'#f1f5f9'};padding:14px;border-radius:8px}.muted{font-size:12px;color:#475569}</style></head><body><main><small>CABUCI / ${REVISION} / STAGING</small><h1>Live Email OTP Test</h1><div class="note"><p>${message}</p><p>HTTP ${status}</p></div>${ready && !completed?`<p>Kode dikirim hanya ke email akun seller yang sedang login.</p><form method="post" action="${PATH}"><input type="hidden" name="action" value="send"><button type="submit">Kirim Email OTP</button></form><form method="post" action="${PATH}" autocomplete="off"><input type="hidden" name="action" value="verify"><label for="otp">Kode OTP (6 digit)</label><input id="otp" name="otp" type="password" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" required><button type="submit">Verifikasi OTP</button></form><p class="muted">Gunakan kode terbaru. Masa berlaku mengikuti Supabase (target 300 detik). Tunggu minimal 60 detik sebelum mengirim ulang.</p>`:''}<p><a ${completed?'class="done"':''} href="/seller-test">Kembali ke Seller Test</a></p><p class="muted">Pengujian saja. Tidak ada signup, perubahan profil, penyimpanan OTP atau sesi baru di browser. Jangan kirim kode OTP melalui chat.</p></main></body></html>`, {status, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
// Diagnostic success dialog: visual tokens mirror the marketplace Modal and primary button.
// Rendered only after the verified account matches and test-session logout succeeds.
function successPage() {
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Verifikasi Email Berhasil | CABUCI</title><style>
*{box-sizing:border-box}body{margin:0;background:#edf0f6;color:#101114;font-family:Arial,Helvetica,sans-serif}.backdrop{position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6)}.dialog{width:100%;max-width:448px;max-height:85vh;max-height:85dvh;overflow-y:auto;background:#fff;border-radius:24px 24px 0 0;padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px));text-align:center}.success-icon{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#dcfce7;color:#15803d;margin:4px auto 12px}.success-icon svg{width:30px;height:30px}h1{font-size:20px;font-weight:800;line-height:1.3;margin:0 0 10px}p{font-size:14px;line-height:1.5;color:#475569;margin:0 0 18px}.primary{display:block;width:100%;border:0;border-radius:12px;padding:10px 12px;background:#2563eb;color:#fff;text-decoration:none;font-size:14px;font-weight:700;line-height:20px}.primary:hover{background:#1d4ed8}.primary:focus-visible{outline:3px solid #93c5fd;outline-offset:3px}@media(min-width:640px){.backdrop{align-items:center;padding:16px}.dialog{border-radius:24px;padding:16px}}
</style></head><body><div class="backdrop"><main class="dialog" role="dialog" aria-modal="true" aria-labelledby="success-title" aria-describedby="success-message"><div class="success-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></div><h1 id="success-title">Verifikasi Email Berhasil</h1><p id="success-message" role="status">Email Anda berhasil diverifikasi.</p><a class="primary" href="/seller-test">Kembali ke Seller Test</a></main></div></body></html>`, {status:200, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
async function currentUser(req: Request, key: string) {
  const token = req.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if (!isJwt(token)) return null;
  const res = await call('/auth/v1/user', key, {headers:{Authorization:`Bearer ${token}`}});
  if ([400,401,403,404].includes(res.status)) return null;
  if (!res.ok) throw Error('auth_unavailable');
  const u = await res.json();
  if (typeof u.id !== 'string' || typeof u.email !== 'string' || !u.email_confirmed_at || u.is_anonymous === true) return null;
  return {id:u.id as string,email:u.email as string};
}
function allowed(req: Request) {return enabled() && new URL(req.url).origin === ORIGIN;}
export async function GET(req: Request) {
  if (!allowed(req)) return page('Tidak tersedia di luar staging.',404);
  const key = config(); if (!key) return page('Konfigurasi server belum siap.',503);
  try {
    const u = await currentUser(req,key);
    return u ? page('Sesi akun percobaan valid. Siap menguji pengiriman OTP.',200,true) : page('Login dahulu melalui Seller Test.',401);
  } catch { return page('Validasi sesi belum tersedia.',503); }
}
export async function POST(req: Request) {
  if (!allowed(req)) return page('Tidak tersedia di luar staging.',404);
  if (req.headers.get('origin') !== ORIGIN || req.headers.get('sec-fetch-site') === 'cross-site') return page('Origin tidak diizinkan.',403);
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded')) return page('Format request tidak valid.',415);
  if (Number(req.headers.get('content-length') || 0)>1024) return page('Request terlalu besar.',413);
  const key = config(); if (!key) return page('Konfigurasi server belum siap.',503);
  try {
    const raw = await req.text(); if (raw.length>1024) return page('Request terlalu besar.',413);
    const form = new URLSearchParams(raw), action = form.get('action');
    if (!['send','verify'].includes(action || '') || Array.from(form.keys()).some(k=>!['action','otp'].includes(k))) return page('Operasi tidak tersedia.',400);
    const u = await currentUser(req,key); if (!u) return page('Login dahulu melalui Seller Test.',401);
    if (action==='send') {
      const res = await call('/auth/v1/otp',key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,create_user:false})});
      if (!res.ok) return page(res.status===429?'Batas pengiriman tercapai. Tunggu sebelum mencoba lagi.':`Permintaan pengiriman ditolak Supabase (HTTP ${res.status}). Periksa Auth Logs dan Brevo Transactional Logs.`,res.status===429?429:502,true);
      return page('OTP REQUEST ACCEPTED. Periksa Inbox atau Spam pada email akun percobaan. Respons ini belum membuktikan email telah diterima.',200,true,true);
    }
    const otp = form.get('otp') || '';
    if (!/^[0-9]{6}$/.test(otp)) return page('Masukkan 6 digit OTP.',400,true);
    const res = await call('/auth/v1/verify',key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,token:otp,type:'email'})});
    if (!res.ok) return page(res.status===429?'Batas percobaan tercapai.':res.status>=500?'Verifikasi belum tersedia.':'OTP tidak valid atau sudah kedaluwarsa.',res.status===429?429:res.status>=500?503:400,true);
    const data = await res.json();
    const issued = isJwt(data.access_token) ? data.access_token : '';
    if (!issued) return page('Respons verifikasi belum lengkap.',502,true);
    // Revoke only the newly issued test session. Never return either token to browser.
    let clean = false;
    try {const out=await call('/auth/v1/logout?scope=local',key,{method:'POST',headers:{Authorization:`Bearer ${issued}`}});clean=out.ok;} catch {}
    if (data.user?.id !== u.id || typeof data.user?.email !== 'string' || data.user.email.toLowerCase()!==u.email.toLowerCase()) return page('Identitas hasil verifikasi tidak sesuai. Jangan ulangi tes; laporkan hasil ini.',502,false,false,true);
    return clean ? successPage() : page('OTP VERIFIED — tetapi penutupan sesi uji belum terkonfirmasi. Jangan ulangi tes; laporkan hasil ini.',200,false,false,true);
  } catch { return page('Layanan belum tersedia. Periksa Auth Logs atau coba kembali nanti.',503,true); }
}
