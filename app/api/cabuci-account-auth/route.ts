// CABUCI V13.1 - OTP-only account authentication, staging / existing users only.
// No KYC, phone, public signup, profile writes, or access to legacy sessions.
import { createHmac, timingSafeEqual } from 'node:crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const COOKIE = '__Host-cabuci_account';
const REVISION = 'V13.1_ACCOUNT_AUTH';
const enabled = (req: Request) => process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'staging' && new URL(req.url).origin === ORIGIN;
const isJwt = (v: unknown): v is string => typeof v === 'string' && v.length < 3700 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);
const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const cookie = (token: string, age: number) => `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const clear = () => cookie('', 0);
const reply = (data: Record<string, unknown>, status = 200, setCookie?: string) => Response.json(data, {status, headers: {'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff', ...(setCookie ? {'Set-Cookie':setCookie} : {})}});
const fail = (error: string, status: number, setCookie?: string) => reply({ok:false,error},status,setCookie);
function config() {
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '');
  const pub = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  return base === TARGET && pub?.startsWith('sb_publishable_') && secret?.startsWith('sb_secret_') ? {pub,secret} : null;
}
function call(path: string, key: string, init: RequestInit = {}) {
  return fetch(TARGET + path, {...init, headers:{apikey:key,...init.headers}, cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
}
function mac(token: string, secret: string) {
  return createHmac('sha256',secret).update('cabuci-account-otp-v1:'+token).digest('hex');
}
function tokenFrom(req: Request, secret: string) {
  const raw = req.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
  const split=raw.lastIndexOf('~'); if(split<1)return '';
  const token=raw.slice(0,split), sig=raw.slice(split+1);
  return isJwt(token) && /^[0-9a-f]{64}$/.test(sig) && timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(mac(token,secret),'hex')) ? token : '';
}
function emailFrom(v: unknown) {
  if (typeof v !== 'string') return '';
  const email = v.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}
type Config = NonNullable<ReturnType<typeof config>>;
async function check(token: string, cfg: Config) {
  const r = await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
  if (!r.ok) return {status:[400,401,403,404].includes(r.status)?401:r.status===429?429:503};
  const u = await r.json();
  const email = emailFrom(u.email);
  if (!isId(u.id) || !email || !u.email_confirmed_at || u.is_anonymous===true) return {status:403};
  const pr = await call(`/rest/v1/cabuci_sellers?select=status&id=eq.${encodeURIComponent(u.id)}&limit=1`,cfg.secret);
  if (!pr.ok) return {status:503};
  const rows = await pr.json();
  if (!Array.isArray(rows)) return {status:503};
  const profile = rows.length ? rows[0]?.status : 'unregistered';
  if (!['unregistered','unverified','pending','approved','rejected','suspended'].includes(profile)) return {status:503};
  if (profile==='suspended') return {status:403};
  return {status:200,account:{id:u.id,email,profile_registered:profile!=='unregistered'}};
}
async function revoke(token: string, cfg: Config) {
  try {const r=await call('/auth/v1/logout?scope=local',cfg.pub,{method:'POST',headers:{Authorization:`Bearer ${token}`}});return r.ok;} catch {return false;}
}
// Public GET is a read-only deployment check. No credentials or user data returned.
export async function GET(req: Request) {
  if (!enabled(req)) return fail('Tidak tersedia.',404);
  if (!config()) return fail('Layanan belum tersedia.',503);
  return reply({ok:true,revision:REVISION,scope:'preview',registration_enabled:false,authentication:'email_otp',session:'http_only_cookie'});
}
export async function POST(req: Request) {
  if (!enabled(req)) return fail('Tidak tersedia.',404);
  if (req.headers.get('origin')!==ORIGIN || req.headers.get('sec-fetch-site')==='cross-site') return fail('Permintaan tidak diizinkan.',403);
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return fail('Format tidak valid.',415);
  if (Number(req.headers.get('content-length')||0)>4096) return fail('Permintaan terlalu besar.',413);
  try {
    const raw=await req.text(); if(raw.length>4096) return fail('Permintaan terlalu besar.',413);
    let b: Record<string,unknown>;
    try {b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();} catch {return fail('Format tidak valid.',400);}
    const action=b.action;
    const keys=action==='request_otp'?['action','email']:action==='verify_otp'?['action','email','otp']:['action'];
    if (!['request_otp','verify_otp','session','logout'].includes(String(action)) || Object.keys(b).some(k=>!keys.includes(k))) return fail('Permintaan tidak valid.',400);
    const cfg=config(); if(!cfg) return fail('Layanan belum tersedia.',503);
    if (action==='logout') {
      const token=tokenFrom(req,cfg.secret);
      const revoked=token?await revoke(token,cfg):true;
      return reply({ok:true,remote_logout_confirmed:revoked},200,clear());
    }
    if (action==='session') {
      const token=tokenFrom(req,cfg.secret); if(!token)return fail('Silakan masuk.',401,clear());
      const state=await check(token,cfg);
      if(state.status!==200)return fail(state.status===401?'Silakan masuk kembali.':state.status===403?'Akun tidak dapat digunakan.':'Layanan belum tersedia.',state.status,[401,403].includes(state.status)?clear():undefined);
      return reply({ok:true,account:state.account});
    }
    const email=emailFrom(b.email);if(!email)return fail('Masukkan alamat email yang valid.',400);
    if (action==='request_otp') {
      const r=await call('/auth/v1/otp',cfg.pub,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,create_user:false})});
      if(r.status===429)return fail('Tunggu sebelum meminta kode lagi.',429);
      if(r.status>=500)return fail('Pengiriman kode belum tersedia.',503);
      // Same response for unknown addresses and accepted requests: do not enumerate accounts.
      return reply({ok:true,message:'Jika akun tersedia, kode akan dikirim ke email Anda.'});
    }
    if(typeof b.otp!=='string'||!/^\d{6}$/.test(b.otp))return fail('Masukkan 6 digit kode.',400);
    const r=await call('/auth/v1/verify',cfg.pub,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,token:b.otp,type:'email'})});
    if(!r.ok)return fail(r.status===429?'Terlalu banyak percobaan. Coba lagi nanti.':r.status>=500?'Verifikasi belum tersedia.':'Kode salah atau kedaluwarsa.',r.status===429?429:r.status>=500?503:400);
    const d=await r.json();const token=d.access_token;
    if(!isJwt(token))return fail('Sesi belum tersedia.',502);
    const age=Math.min(3600,Math.floor(Number(d.expires_in)));
    if(!Number.isFinite(age)||age<1){await revoke(token,cfg);return fail('Sesi belum tersedia.',502);}
    let state:Awaited<ReturnType<typeof check>>;
    try {state=await check(token,cfg);} catch {await revoke(token,cfg);return fail('Verifikasi belum tersedia.',503);}
    if(state.status!==200||!state.account||state.account.email!==email||state.account.id!==d.user?.id){await revoke(token,cfg);return fail('Akun tidak dapat digunakan.',state.status===200?403:state.status);}
    // Only OTP-issued access token is set; never send tokens in JSON or retain refresh token.
    const previous=tokenFrom(req,cfg.secret);if(previous&&previous!==token)await revoke(previous,cfg);
    return reply({ok:true,account:state.account},200,cookie(token+'~'+mac(token,cfg.secret),age));
  } catch {return fail('Layanan belum tersedia. Silakan coba kembali.',503);}
}
