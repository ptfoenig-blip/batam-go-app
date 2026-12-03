// CABUCI V13.1 / STEP 05B.2 — read-only inbox, staging only.
// Session contract matches 04C_01_ACCOUNT_AUTH_API.txt. Never accept an actor ID from the browser.
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const COOKIE = '__Host-cabuci_account';
const REVISION = 'V13.1_CHAT_INBOX_API_FIX01';
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const timestamp = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v));
const reply = (data: Record<string,unknown>, status=200) => Response.json({...data,revision:REVISION,request_id:randomUUID()},{status,headers:{'Cache-Control':'private, no-store, no-cache, max-age=0, must-revalidate','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','Vary':'Cookie, Origin','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'same-origin'}});
const fail = (status: number, error: string) => reply({ok:false,error},status);
function config(){
  const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
  const pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  return base===TARGET && pub?.startsWith('sb_publishable_') && secret?.startsWith('sb_secret_') ? {pub,secret} : null;
}
function tokenFrom(req: Request,secret: string){
  const matches=(req.headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(COOKIE+'='));
  if(matches.length!==1)return '';
  const raw=matches[0].slice(COOKIE.length+1), split=raw.lastIndexOf('~');
  if(split<1)return '';
  const token=raw.slice(0,split), sig=raw.slice(split+1);
  if(token.length>=3700||! /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||! /^[0-9a-f]{64}$/.test(sig))return '';
  const expected=createHmac('sha256',secret).update('cabuci-account-otp-v1:'+token).digest('hex');
  return timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(expected,'hex'))?token:'';
}
function call(path:string,key:string,init:RequestInit={}){
  return fetch(TARGET+path,{...init,headers:{apikey:key,...init.headers},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
}
export async function GET(req:Request){
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
  if((origin&&origin!==ORIGIN)||site==='cross-site')return fail(403,'Permintaan tidak diizinkan.');
  // Fail closed before configuration or upstream access if no account cookie.
  if(!(req.headers.get('cookie')||'').split(';').some(v=>v.trim().startsWith(COOKIE+'=')))return fail(401,'Silakan masuk.');
  const cfg=config();if(!cfg)return fail(503,'Layanan belum tersedia.');
  const token=tokenFrom(req,cfg.secret);if(!token)return fail(401,'Silakan masuk.');
  // All input is pagination only. No actor, seller, email or thread ID override.
  const p=url.searchParams;
  for(const k of p.keys())if(!['limit','before_at','before_id','probe'].includes(k)||p.getAll(k).length!==1)return fail(400,'Permintaan tidak valid.');
  const probe=p.get('probe');
  if(probe!==null&&!/^[A-Za-z0-9_-]{1,64}$/.test(probe))return fail(400,'Permintaan tidak valid.');
  const rawLimit=p.get('limit')??'30', beforeAt=p.get('before_at'),beforeId=p.get('before_id');
  const limit=Number(rawLimit);
  if(!/^\d{1,2}$/.test(rawLimit)||limit<1||limit>50||(beforeAt===null)!==(beforeId===null)||(beforeAt!==null&&(!timestamp(beforeAt)||!uuid(beforeId))))return fail(400,'Permintaan tidak valid.');
  try{
    // Validate token remotely, not from decoded JWT claims. Only OTP-signed cookie accepted.
    const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
    if(!auth.ok)return fail([400,401,403,404].includes(auth.status)?401:auth.status===429?429:503,'Silakan masuk kembali atau coba nanti.');
    const u=await auth.json();
    if(!uuid(u?.id)||typeof u.email!=='string'||!u.email_confirmed_at||u.is_anonymous===true)return fail(403,'Akun tidak dapat digunakan.');
    // RPC itself checks suspension, deleted/banned users and participant membership.
    // New Supabase secret key is supplied as apikey only, never as a user bearer token.
    const rpc=await call('/rest/v1/rpc/cabuci_chat_inbox_v131',cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_actor_id:u.id,p_limit:limit,p_before_at:beforeAt,p_before_id:beforeId})});
    if(!rpc.ok){
      const err=await rpc.json().catch(()=>null);
      if(err?.code==='42501')return fail(403,'Akun tidak dapat digunakan.');
      return fail(rpc.status===429?429:503,'Layanan belum tersedia.');
    }
    const d=await rpc.json();
    if(d?.ok!==true||!Array.isArray(d.threads)||d.threads.length>limit||typeof d.has_more!=='boolean'||(d.has_more&&d.threads.length!==limit))return fail(502,'Layanan belum tersedia.');
    const threads=[];
    for(const t of d.threads){
      if(!uuid(t?.thread_id)||!uuid(t.listing_id)||!timestamp(t.updated_at)||!['buyer','seller'].includes(t.my_role)||typeof t.blocked!=='boolean'||!Number.isSafeInteger(t.unread_count)||t.unread_count<0)return fail(502,'Layanan belum tersedia.');
      // Explicit allowlist: never forward extra fields, email, phone or message bodies.
      threads.push({thread_id:t.thread_id,listing_id:t.listing_id,my_role:t.my_role,updated_at:t.updated_at,blocked:t.blocked,unread_count:t.unread_count});
    }
    const last=threads[threads.length-1];
    return reply({ok:true,revision:REVISION,scope:'preview',threads,has_more:d.has_more,next_cursor:d.has_more&&last?{before_at:last.updated_at,before_id:last.thread_id}:null});
  }catch{return fail(503,'Layanan belum tersedia. Silakan coba kembali.');}
}
// No mutations or message-body access in this step.
export async function POST(){return fail(405,'Metode tidak diizinkan.');}
