// CABUCI V13.0 - Seller authentication, controlled staging test only.
// No registration, OTP, KYC or listing writes are enabled here.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const COOKIE = '__Host-cabuci_seller';
const REVISION = 'V13.0_SELLER_AUTH';
const json = (data: unknown, status = 200, cookie?: string) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...(cookie ? {'Set-Cookie': cookie} : {}) },
});
const sessionCookie = (token: string, age: number) => `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const clear = () => sessionCookie('', 0);
const isToken = (v: unknown): v is string => typeof v === 'string' && v.length < 3700 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);
const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const tokenFrom = (req: Request) => { const t = req.headers.get('cookie')?.split(';').map(v => v.trim()).find(v => v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1); return isToken(t) ? t : ''; };
function originOK(req: Request) {
  try { const origin = req.headers.get('origin'); return !!origin && new URL(origin).origin === new URL(req.url).origin && req.headers.get('sec-fetch-site') !== 'cross-site'; } catch { return false; }
}
function config() {
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '');
  const pub = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if (base !== TARGET || !pub?.startsWith('sb_publishable_') || !secret?.startsWith('sb_secret_')) return null;
  return { pub, secret };
}
const call = (path: string, key: string, init: RequestInit = {}) => fetch(TARGET + path, {
  ...init, headers: {apikey:key, ...init.headers}, cache:'no-store', redirect:'error', signal:AbortSignal.timeout(8000),
});
async function check(token: string, cfg: { pub: string; secret: string }) {
  const r = await call('/auth/v1/user', cfg.pub, {headers:{Authorization:`Bearer ${token}`}});
  if (!r.ok) return {status: [400,401,403,404].includes(r.status) ? 401 : r.status === 429 ? 429 : 503};
  const u = await r.json();
  if (!isId(u.id) || u.is_anonymous === true || typeof u.email !== 'string' || !u.email_confirmed_at) return {status:403};
  const row = await call(`/rest/v1/cabuci_sellers?select=status&id=eq.${encodeURIComponent(u.id)}&limit=1`, cfg.secret);
  if (!row.ok) return {status:503};
  const records = await row.json();
  if (!Array.isArray(records)) return {status:503};
  const status = records.length ? records[0]?.status : 'unregistered';
  if (!['unregistered','unverified','pending','approved','rejected','suspended'].includes(status)) return {status:503};
  if (status === 'suspended') return {status:403};
  return {status:200, seller:{id:u.id, email:u.email, email_confirmed:true, profile_status:status, kyc_approved:status==='approved'}};
}
export async function POST(req: Request) {
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'staging') return json({error:'Preview staging only.'},404);
  if (!originOK(req)) return json({error:'Origin tidak diizinkan.'},403);
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({error:'Format request tidak valid.'},415);
  if (Number(req.headers.get('content-length') || 0)>8192) return json({error:'Request terlalu besar.'},413);
  try {
    const raw = await req.text();
    if (raw.length>8192) return json({error:'Request terlalu besar.'},413);
    let b: Record<string, unknown>;
    try { b=JSON.parse(raw); if (!b || typeof b!=='object' || Array.isArray(b)) throw Error(); } catch { return json({error:'JSON tidak valid.'},400); }
    if (b.action==='logout') {
      const t=tokenFrom(req), cfg=config();
      // No refresh token is persisted; clear browser cookie even if remote logout is unavailable.
      if (t && cfg) { try { await call('/auth/v1/logout?scope=local',cfg.pub,{method:'POST',headers:{Authorization:`Bearer ${t}`}}); } catch {} }
      return json({ok:true,revision:REVISION},200,clear());
    }
    if (b.action!=='login' && b.action!=='session') return json({error:'Operasi tidak tersedia.'},400);
    const cfg=config(); if (!cfg) return json({error:'Konfigurasi server belum siap.'},503);
    let token=tokenFrom(req), age=0;
    if (b.action==='login') {
      if (typeof b.email!=='string' || typeof b.password!=='string' || b.email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()) || b.password.length<1 || b.password.length>1024) return json({error:'Login tidak valid.'},400,clear());
      const r=await call('/auth/v1/token?grant_type=password',cfg.pub,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:b.email.trim(),password:b.password})});
      if (!r.ok) return json({error:r.status===429?'Terlalu banyak percobaan. Coba lagi nanti.':r.status>=500?'Autentikasi belum tersedia.':'Email atau password tidak valid, atau akun belum dikonfirmasi.'},r.status===429?429:r.status>=500?503:401,clear());
      const d=await r.json();
      if (!isToken(d.access_token) || !Number.isFinite(Number(d.expires_in))) return json({error:'Sesi tidak valid.'},502,clear());
      token=d.access_token; age=Math.min(3600,Math.floor(Number(d.expires_in)));
      if (age<1) return json({error:'Sesi telah berakhir.'},401,clear());
    }
    if (!token) return json({error:'Login penjual diperlukan.'},401,clear());
    const result=await check(token,cfg);
    if (result.status!==200) return json({error:result.status===403?'Akun tidak memenuhi syarat akses.':result.status===401?'Sesi tidak valid atau kedaluwarsa.':result.status===429?'Batas permintaan tercapai.':'Validasi sesi belum tersedia.'},result.status,[401,403].includes(result.status)||b.action==='login'?clear():undefined);
    return json({ok:true,revision:REVISION,scope:'preview',seller:result.seller},200,b.action==='login'?sessionCookie(token,age):undefined);
  } catch { return json({error:'Autentikasi belum tersedia.'},503); }
}
