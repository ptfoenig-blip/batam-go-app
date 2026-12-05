// CABUCI V13.2 server-only session foundation. No routes activated by this file.
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, randomUUID } from 'node:crypto';

const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
export const SESSION_COOKIE = '__Host-cabuci_session_v132';
const AGE = 90 * 86400;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HANDLE = /^[A-Za-z0-9_-]{43}$/;
const HASH = /^[0-9a-f]{64}$/;
type Config = { pub: string; secret: string; key: Buffer };
type Obj = Record<string, unknown>;
type Pair = { access: string; refresh: string; actor: string; sid: string; exp: number };
type Session = { access: string; actor: string; sid: string; sessionHash: string; generation: number };
export class SessionError extends Error {
  constructor(public readonly status: number) { super('Session unavailable'); }
}
const bad = (status = 503): never => { throw new SessionError(status); };
const obj = (x: unknown): Obj => x && typeof x === 'object' && !Array.isArray(x) ? x as Obj : bad();
const id = (x: unknown): string => typeof x === 'string' && UUID.test(x) && x !== '00000000-0000-0000-0000-000000000000' ? x.toLowerCase() : bad();
const gen = (x: unknown): number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0 ? x : bad();
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
function cfg(req: Request): Config {
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'staging' || new URL(req.url).origin !== ORIGIN) bad(404);
  const base = process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '');
  const pub = process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if (base !== TARGET || !pub?.startsWith('sb_publishable_') || !secret?.startsWith('sb_secret_')) throw new SessionError(503);
  // Domain-separated key derivation; changing the server secret invalidates old vault entries.
  return {pub, secret, key: Buffer.from(hkdfSync('sha256', secret, 'cabuci-v132-session-vault', 'aes-256-gcm:v1:'+TARGET, 32))};
}
function handle(req: Request): string | null {
  const rows = (req.headers.get('cookie') || '').split(';').map(x=>x.trim()).filter(x=>x.startsWith(SESSION_COOKIE+'='));
  if (!rows.length) return null;
  if (rows.length !== 1) bad(401);
  const h = rows[0].slice(SESSION_COOKIE.length+1);
  if (!HANDLE.test(h) || Buffer.from(h,'base64url').toString('base64url') !== h) bad(401);
  return h;
}
export function sessionCookie(h: string, age = AGE): string {
  if (age !== 0 && !HANDLE.test(h)) bad();
  return `${SESSION_COOKIE}=${age===0?'':h}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age===0?0:AGE}`;
}
function pair(access: unknown, refresh: unknown): Pair {
  if (typeof access !== 'string' || access.length >= 3700 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(access) || typeof refresh !== 'string' || !/^[A-Za-z0-9._~-]{8,4096}$/.test(refresh)) throw new SessionError(503);
  // Claims are used for binding and expiry only, never as proof of identity.
  const claims = obj(JSON.parse(Buffer.from(access.split('.')[1],'base64url').toString('utf8')));
  const exp = claims.exp;
  if (typeof exp !== 'number' || !Number.isSafeInteger(exp)) throw new SessionError(503);
  return {access,refresh,actor:id(claims.sub),sid:id(claims.session_id),exp};
}
function expiry(p: Pair): string {
  const n = Date.now();
  if (p.exp*1000 <= n || p.exp*1000 > n+3600000+30000) bad();
  return new Date(p.exp*1000).toISOString();
}
function aad(h: string, actor: string, sid: string) { return Buffer.from(`cabuci:v132:${h}:${actor}:${sid}`); }
function seal(c: Config,h: string,p: Pair): string {
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',c.key,iv);
  cipher.setAAD(aad(h,p.actor,p.sid));
  const data=Buffer.concat([cipher.update(JSON.stringify({access:p.access,refresh:p.refresh}),'utf8'),cipher.final()]);
  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${data.toString('base64url')}`;
}
function unseal(c: Config,h: string,row: Obj): Pair {
  const actor=id(row.actor_id),sid=id(row.auth_session_id),s=row.ciphertext;
  if (typeof s!=='string'||s.length>15043||!/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{16}[A-Za-z0-9_-]*$/.test(s)) throw new SessionError(503);
  const [,iv,tag,data]=s.split('.');
  const d=createDecipheriv('aes-256-gcm',c.key,Buffer.from(iv,'base64url'));
  d.setAAD(aad(h,actor,sid));d.setAuthTag(Buffer.from(tag,'base64url'));
  const raw=obj(JSON.parse(Buffer.concat([d.update(Buffer.from(data,'base64url')),d.final()]).toString('utf8')));
  const p=pair(raw.access,raw.refresh);
  if (p.actor!==actor||p.sid!==sid) bad();
  return p;
}
async function call(path: string,key: string,init: RequestInit={}) {
  const headers=new Headers(init.headers);headers.set('apikey',key);
  try{return await fetch(TARGET+path,{...init,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});}catch{return bad();}
}
async function rpc(c:Config,h:string,action:string,args:Obj={},testClaim=false):Promise<Obj>{
  if(!HASH.test(h))bad();
  const r=await call(testClaim?'/rest/v1/rpc/cabuci_session_test_claim_v132':'/rest/v1/rpc/cabuci_account_session_v132',c.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_handle_hash:h,...args})});
  if(!r.ok)bad(r.status===429?429:503);
  return obj(await r.json());
}
async function validate(c:Config,p:Pair){
  const r=await call('/auth/v1/user',c.pub,{headers:{Authorization:`Bearer ${p.access}`}});
  if(!r.ok)bad([400,401,403,404].includes(r.status)?401:r.status===429?429:503);
  const u=obj(await r.json());
  if(id(u.id)!==p.actor||typeof u.email!=='string'||!u.email_confirmed_at||u.is_anonymous===true)bad(403);
}
function requirePost(req:Request){if(req.method!=='POST'||req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')bad(403);}
// Call only with server-side OTP verification response, never client-supplied tokens.
export async function createPersistentSession(req:Request, issued:unknown, expectedActor:string){
  const c=cfg(req);requirePost(req);const d=obj(issued);const p=pair(d.access_token,d.refresh_token);
  if(p.actor!==id(expectedActor)||id(obj(d.user).id)!==p.actor)bad(403);
  await validate(c,p);
  const raw=randomBytes(32).toString('base64url'),h=hash(raw);
  const row=await rpc(c,h,'create',{p_actor_id:p.actor,p_auth_session_id:p.sid,p_ciphertext:seal(c,h,p),p_access_expires_at:expiry(p)});
  if(row.state!=='created'||row.generation!==1)bad(row.state==='denied'?403:503);
  return {cookie:sessionCookie(raw),actor:p.actor,sessionHash:h};
}
const delay=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
// Always validate remotely, even after decrypting a stored token.
export async function resolvePersistentSession(req:Request,earlyTest=false):Promise<Session|null>{
  if(earlyTest)requirePost(req);
  const c=cfg(req);if(req.headers.get('sec-fetch-site')==='cross-site'||(req.headers.get('origin')&&req.headers.get('origin')!==ORIGIN))bad(403);
  const raw=handle(req);if(!raw)return null;const h=hash(raw);
  for(let attempt=0;attempt<4;attempt++){
    const row=await rpc(c,h,'read');
    if(['missing','expired','denied'].includes(String(row.state)))bad(401);
    if(row.state!=='ready')bad();
    let p=unseal(c,h,row);let generation=gen(row.generation);
    const exp=Date.parse(String(row.access_expires_at));
    if(!Number.isFinite(exp)||Math.abs(exp-p.exp*1000)>1000)bad();
    const forced=earlyTest&&generation===1&&exp>Date.now()+90000;
    if(forced)await validate(c,p);
    if(exp<=Date.now()+90000||forced){
      const lease=randomUUID();
      const claim=await rpc(c,h,'claim',{p_lease_id:lease,p_generation:generation},forced);
      if(['busy','stale','fresh'].includes(String(claim.state))){await delay(250*(attempt+1));continue;}
      if(['missing','expired','denied'].includes(String(claim.state)))bad(401);
      if(claim.state!=='claimed'||gen(claim.generation)!==generation)bad();
      // After claiming, all failures leave lease to expire: no overlapping refresh after uncertain network outcome.
      const old=unseal(c,h,claim);
      if(old.actor!==p.actor||old.sid!==p.sid)bad();
      const r=await call('/auth/v1/token?grant_type=refresh_token',c.pub,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:old.refresh})});
      if(!r.ok){
        const err=await r.json().catch(()=>null);
        if([400,401,403].includes(r.status)&&['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_banned','user_not_found'].includes(err?.error_code??err?.code))bad(401);
        bad(r.status===429?429:503);
      }
      const d=obj(await r.json());const next=pair(d.access_token,d.refresh_token);
      if(next.actor!==old.actor||next.sid!==old.sid||id(obj(d.user).id)!==old.actor)bad(403);
      const nextExpiry=expiry(next);
      await validate(c,next);
      const finish=await rpc(c,h,'finish',{p_actor_id:next.actor,p_auth_session_id:next.sid,p_ciphertext:seal(c,h,next),p_access_expires_at:nextExpiry,p_lease_id:lease,p_generation:generation});
      if(['missing','expired','denied'].includes(String(finish.state)))bad(401);
      if(finish.state!=='finished'||gen(finish.generation)!==generation+1)bad();
      p=next;generation=gen(finish.generation);
    } else await validate(c,p);
    const touch=await rpc(c,h,'touch',{p_actor_id:p.actor,p_auth_session_id:p.sid,p_generation:generation});
    if(['stale','expired_access'].includes(String(touch.state)))continue;
    if(['missing','expired','denied'].includes(String(touch.state)))bad(401);
    if(touch.state!=='touched')bad();
    return {access:p.access,actor:p.actor,sid:p.sid,sessionHash:h,generation};
  }
  return bad(503);
}
export async function revokePersistentSession(req:Request){
  const c=cfg(req);requirePost(req);const raw=handle(req);if(!raw)return {cookie:sessionCookie('',0),remoteLogoutConfirmed:true};
  const h=hash(raw),row=await rpc(c,h,'revoke');
  if(row.state==='missing')return {cookie:sessionCookie('',0),remoteLogoutConfirmed:true};
  if(row.state!=='revoked')bad();
  let remote=false;
  try{const p=unseal(c,h,row);if(p.exp*1000>Date.now())remote=(await call('/auth/v1/logout?scope=local',c.pub,{method:'POST',headers:{Authorization:`Bearer ${p.access}`}})).ok;}catch{/* Local handle already revoked. */}
  return {cookie:sessionCookie('',0),remoteLogoutConfirmed:remote};
}
