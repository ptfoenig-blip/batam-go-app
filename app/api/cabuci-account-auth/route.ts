import {displayName} from '../cabuci-chat/_name';
// CABUCI STEP20 • Preview only. Registration is opt-in per deployment.
// Supabase enforces OTP expiration and resend limits across instances.
import { createPersistentSession, resolvePersistentSession, revokePersistentSession, sessionCookie, SessionError } from '../../lib/cabuci-account-session-v132';
import { createHmac, timingSafeEqual } from 'node:crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-mobile-batam-go.vercel.app';
const COOKIE = '__Host-cabuci_account';
const REVISION = 'J24_ACCOUNT_AUTH';
const registrationEnabled = () => process.env.CABUCI_PREVIEW_EMAIL_SIGNUP === 'true';
const enabled = (req: Request) => process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'mobile' && new URL(req.url).origin === ORIGIN;
const isJwt = (v: unknown): v is string => typeof v === 'string' && v.length < 3700 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);
const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const cookie = (token: string, age: number) => `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const clear = () => cookie('', 0);
// Legacy cookie is used only for best-effort revocation, never for authorization.
function clearLegacy(response: Response) { response.headers.append('Set-Cookie',clear()); return response; }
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
  return reply({ok:true,revision:REVISION,scope:'preview',registration_enabled:registrationEnabled(),authentication:'email_otp',session:'http_only_cookie',persistent_session:true,automatic_refresh:true,idle_days:30,maximum_days:90});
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
    const keys=action==='request_otp'?['action','email','name','gender']:action==='login_otp'?['action','email']:action==='verify_otp'?['action','email','otp']:['action'];
    if (!['request_otp','login_otp','verify_otp','session','logout'].includes(String(action)) || Object.keys(b).some(k=>!keys.includes(k))) return fail('Permintaan tidak valid.',400);
    const cfg=config(); if(!cfg) return fail('Layanan belum tersedia.',503);
    if (action==='logout') {
      const old=tokenFrom(req,cfg.secret);
      let result: Awaited<ReturnType<typeof revokePersistentSession>>;
      try { result=await revokePersistentSession(req); }
      catch(error) { if(!(error instanceof SessionError)||error.status!==401)throw error; result={cookie:sessionCookie('',0),remoteLogoutConfirmed:false}; }
      const legacyRevoked=old?await revoke(old,cfg):true;
      return clearLegacy(reply({ok:true,remote_logout_confirmed:result.remoteLogoutConfirmed&&legacyRevoked},200,result.cookie));
    }
    if (action==='session') {
      const audit=(outcome:string,status:number)=>console.info("CABUCI_SESSION_J24",JSON.stringify({outcome,status}));
      try{
        const current=await resolvePersistentSession(req);
        if(!current){audit("cookie_missing",401);return fail("Silakan masuk.",401);}
        const state=await check(current.access,cfg);
        if(state.status!==200){
          audit("account_check",state.status);
          return fail(state.status===401?"Silakan masuk kembali.":state.status===403?"Akun tidak dapat digunakan.":"Layanan belum tersedia.",state.status);
        }
        if(state.account?.id!==current.actor){audit("account_mismatch",403);return fail("Akun tidak dapat digunakan.",403);}
        audit("active",200);
        return reply({ok:true,account:state.account});
      }catch(e){
        const status=e instanceof SessionError?e.status:503;
        audit(status===401?"session_invalid":"session_unavailable",status);
        throw e;
      }
    }
    const email=emailFrom(b.email);if(!email)return fail('Masukkan alamat email yang valid.',400);
    if (action==='request_otp'||action==='login_otp') {
      const signup=action==='request_otp';
      const started=Date.now();
      let lookupMs=0;
      const audit=(outcome:string,status:number)=>{
        console.info('CABUCI_OTP_J22',JSON.stringify({action,lookupMs,totalMs:Date.now()-started,outcome,status}));
      };
      // Do not disclose membership in the login flow.
      const neutral=()=>reply({ok:true,message:'Jika akun sudah terverifikasi, periksa kotak masuk dan spam.'});
      if(signup){
        if(!registrationEnabled())return fail('Pendaftaran belum tersedia.',403);
        if(!displayName(b.name)||!(b.gender==='male'||b.gender==='female'))return fail('Lengkapi nama dan gender.',400);
      }else{
        const check=await call('/rest/v1/rpc/cabuci_login_ready_j19',cfg.secret,{method:'POST',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({p_email:email})});
        if(!check.ok){audit('lookup_failed',check.status);return fail('Masuk belum tersedia.',503);}
        const ready=await check.json();
        lookupMs=Date.now()-started;
        if(ready!==true){audit('login_neutral',0);return neutral();}
      }
      let r:Response;
      try{
        r=await call('/auth/v1/otp',cfg.pub,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,create_user:signup})});
      }catch{
        audit('delivery_unknown',0);
        return fail('Pengiriman belum terkonfirmasi.',504);
      }
      if(!r.ok){
        const raw=await r.json().catch(()=>null);
        const code=raw?.error_code??raw?.code;
        const allowed=['email_address_not_authorized','email_address_invalid','over_email_send_rate_limit','over_request_rate_limit','otp_disabled','signup_disabled','email_provider_disabled','unexpected_failure','user_already_exists','email_exists','user_not_found','validation_failed','captcha_failed','request_timeout'];
        audit(allowed.includes(code)?code:'provider_error',r.status);
        if(r.status===429||code==='over_email_send_rate_limit'||code==='over_request_rate_limit')
          return fail('Tunggu sebelum meminta kode lagi.',429);
        if(!signup&&(r.status===400||r.status===422)&&['user_not_found','signup_disabled'].includes(code))return neutral();
        if(r.status===400||r.status===422)return fail('Permintaan kode tidak dapat diproses.',422);
        return fail('Pengiriman kode belum tersedia.',503);
      }
      audit('provider_accepted',r.status);
      return signup?reply({ok:true,message:'Permintaan diterima.'}):neutral();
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
    // Never return access or refresh credentials in JSON. Revoke prior local handle before issuing a new one.
    try {
      try { await revokePersistentSession(req); }
      catch(error) { if(!(error instanceof SessionError)||error.status!==401)throw error; }
      const previous=tokenFrom(req,cfg.secret);if(previous&&previous!==token)await revoke(previous,cfg);
      const created=await createPersistentSession(req,d,state.account.id);
      return clearLegacy(reply({ok:true,account:state.account},200,created.cookie));
    } catch(error) { await revoke(token,cfg); throw error; }
  } catch(error) {
    if(error instanceof SessionError)return fail(error.status===401?'Silakan masuk kembali.':error.status===403?'Akun tidak dapat digunakan.':'Layanan akun belum tersedia. Silakan coba kembali.',error.status);
    return fail('Layanan belum tersedia. Silakan coba kembali.',503);
  }
}
