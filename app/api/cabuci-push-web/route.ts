// CABUCI V13.8 - preview-only browser enrollment. No general chat delivery.
import {randomBytes} from 'node:crypto';
import {cabuciFcmAccessToken,invalidateCabuciFcmAccessToken} from '../../lib/cabuci-fcm-oauth-v138';
import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const PROJECT='cabuci-202627';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH=/^[0-9a-f]{64}$/;
const tokenOK=(x:unknown):x is string=>typeof x==='string'&&x.length>=20&&x.length<=4096&&/^[A-Za-z0-9_:.~-]+$/.test(x);
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
class RpcError extends Error{constructor(readonly code:string){super('Enrollment unavailable');}}
async function rpc(args:object,name='cabuci_push_web_enroll_v138'){
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)throw Error('configuration');
 const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 const d=await r.json();if(!r.ok||d?.ok!==true)throw new RpcError(typeof d?.code==='string'?d.code:'UNKNOWN');return d;
}
async function sendProof(token:string,id:string,proof:string){
 const accessToken=await cabuciFcmAccessToken();
 const r=await fetch('https://fcm.googleapis.com/v1/projects/'+PROJECT+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+accessToken,'Content-Type':'application/json'},body:JSON.stringify({message:{token,data:{kind:'cabuci_enrollment',challenge_id:id,proof},android:{priority:'NORMAL',ttl:'60s'},webpush:{headers:{TTL:'60',Urgency:'high'}}}}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok){if(r.status===401)invalidateCabuciFcmAccessToken(accessToken);await r.body?.cancel();throw Error('provider');}await r.body?.cancel();
}
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return fail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'Permintaan tidak diizinkan.');
 try{
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
  const raw=await req.text();if(raw.length>8192)return fail(413,'Permintaan terlalu besar.');
  let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}
  if(!b||typeof b!=='object'||Array.isArray(b)||b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');
  const action=b.action;if(action==='foreground'){
   if(Object.keys(b).some(k=>!['action','account_id','id'].includes(k))||typeof b.id!=='string'||!UUID.test(b.id))return fail(400,'Permintaan tidak valid.');
   try{const d=await rpc({p_actor:session.actor,p_handle:session.sessionHash,p_job:b.id},'cabuci_push_foreground_v138');
    if(typeof d.thread_id!=='string'||!UUID.test(d.thread_id)||!Number.isSafeInteger(d.message_no)||d.message_no<1)return fail(403,'Notifikasi tidak tersedia.');
    return reply({ok:true,thread_id:d.thread_id,message_no:d.message_no});
   }catch{return fail(403,'Notifikasi tidak tersedia.');}
  }
  if(!['status','challenge','confirm','revoke'].includes(action))return fail(400,'Permintaan tidak valid.');
  const allowed=action==='status'||action==='revoke'?['action','account_id']:action==='challenge'?['action','account_id','id','token','accepted']:['action','account_id','id','token','accepted','proof'];
  if(Object.keys(b).some(k=>!allowed.includes(k)))return fail(400,'Permintaan tidak valid.');
  const args={p_actor:session.actor,p_handle:session.sessionHash,p_action:action,p_id:null as string|null,p_token:null as string|null,p_proof:null as string|null,p_accepted:false};
  if(action==='status'||action==='revoke'){const d=await rpc(args);return reply({ok:true,enabled:d.enabled===true});}
  if(b.accepted!==true||typeof b.id!=='string'||!UUID.test(b.id)||!tokenOK(b.token))return fail(400,'Permintaan tidak valid.');
  args.p_id=b.id;args.p_token=b.token;args.p_accepted=true;
  if(action==='challenge'){
   const proof=randomBytes(32).toString('hex');args.p_proof=proof;await rpc(args);await sendProof(b.token,b.id,proof);return reply({ok:true,challenge_sent:true});
  }
  if(typeof b.proof!=='string'||!HASH.test(b.proof))return fail(400,'Verifikasi tidak valid.');
  args.p_proof=b.proof;const d=await rpc(args);return reply({ok:true,enabled:d.enabled===true});
 }catch(e){
  if(e instanceof SessionError)return fail(e.status,'Sesi akun tidak tersedia.');
  if(e instanceof RpcError){if(e.code==='P1350')return fail(403,'Setujui panduan privasi saat membuka chat terlebih dahulu.');if(e.code==='22023')return fail(429,'Verifikasi terlalu sering atau batas perangkat tercapai.');if(e.code==='42501'||e.code==='23505')return fail(403,'Perangkat atau sesi tidak dapat diverifikasi.');}
  return fail(503,'Verifikasi notifikasi belum tersedia. Coba lagi.');
 }
}
