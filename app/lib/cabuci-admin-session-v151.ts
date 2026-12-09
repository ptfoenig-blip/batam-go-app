// CABUCI V15.1 STEP03B4 — staging Super Admin session pilot.
import { createHash } from 'node:crypto';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const internal=new WeakSet<Request>();
export function v151Active(){return process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&process.env.CABUCI_ADMIN_V151_MODE!=='legacy';}
// Object identity, not a caller-supplied HTTP header. Shared within the unified route.
export function v151Forward(req:Request){internal.add(req);return req;}
export function v151DirectBlocked(req:Request){return v151Active()&&!internal.has(req);}
type Result={status:number;error:string;seat?:number;role?:string;display_name?:string};
const failure=(status:number,error:string):Result=>({status,error});
export async function v151Session(token:string,action:'admit'|'check'|'logout'):Promise<Result>{
 if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||token.length>=3800)return failure(401,'Login admin diperlukan.');
 try{
  const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');
  const anon=process.env.CABUCI_ADS_SUPABASE_ANON_KEY?.trim(),secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
  const ids=process.env.CABUCI_ADS_ADMIN_IDS?.split(',').map(x=>x.trim().toLowerCase());
  if(base!==DB||!anon||!secret||!ids?.length)return failure(503,'Konfigurasi sesi admin belum tersedia.');
  const a=await fetch(DB+'/auth/v1/user',{headers:{apikey:anon,Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!a.ok)return failure(a.status===401||a.status===403?401:503,'Validasi identitas admin gagal.');
  const user=await a.json();
  if(typeof user.id!=='string'||!uuid.test(user.id)||user.is_anonymous===true||!ids.includes(user.id.toLowerCase()))return failure(403,'Akses admin ditolak.');
  const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
  if(claims.sub!==user.id||!Number.isSafeInteger(claims.exp)||claims.exp<=Date.now()/1000)return failure(401,'Sesi admin berakhir.');
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
  if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
  const fingerprint=createHash('sha256').update(token).digest('hex');
  const rpc=async(op:string)=>fetch(DB+'/rest/v1/rpc/cabuci_admin_session_v151',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_action:op,p_actor:user.id,p_fingerprint:fingerprint,p_token_expires_at:new Date(claims.exp*1000).toISOString()}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  const r=await rpc(action);if(!r.ok)return failure(503,'Layanan sesi admin belum tersedia.');
  const d=await r.json();
  if(d?.ok!==true){const code=d?.code;return failure(code==='account_already_active'?409:code==='not_enrolled'||code==='account_disabled'?403:401,code==='account_already_active'?'Akun sedang aktif di perangkat lain. Keluar dari sesi sebelumnya atau tunggu sesi berakhir.':code==='not_enrolled'||code==='account_disabled'?'Akun belum diizinkan.':'Sesi berakhir. Silakan login ulang.');}
  if(action==='logout')return {status:200,error:''};
  // Pilot intentionally excludes all other roles until server-side RBAC exists.
  if(d.seat!==1||d.role!=='super_admin'){if(action==='admit')await rpc('logout');return failure(403,'Akses belum diaktifkan untuk akun ini.');}
  return {status:200,error:'',seat:1,role:'super_admin',display_name:typeof d.display_name==='string'?d.display_name.slice(0,100):'Super Admin'};
 }catch{return failure(503,'Layanan sesi admin belum tersedia.');}
}
