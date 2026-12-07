// CABUCI V13.8 - preview-only browser enrollment. No general chat delivery.
import {createPrivateKey,createSign,randomBytes} from 'node:crypto';
import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const PROJECT='cabuci-202627';
const EMAIL='cabuci-push-preview@cabuci-202627.iam.gserviceaccount.com';
const TOKEN_URL='https://oauth2.googleapis.com/token';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH=/^[0-9a-f]{64}$/;
const tokenOK=(x:unknown):x is string=>typeof x==='string'&&x.length>=20&&x.length<=4096&&/^[A-Za-z0-9_:.~-]+$/.test(x);
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
const b64=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');
class RpcError extends Error{constructor(readonly code:string){super('Enrollment unavailable');}}
async function rpc(args:object){
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)throw Error('configuration');
 const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(DB+'/rest/v1/rpc/cabuci_push_web_enroll_v138',{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 const d=await r.json();if(!r.ok||d?.ok!==true)throw new RpcError(typeof d?.code==='string'?d.code:'UNKNOWN');return d;
}
async function sendProof(token:string,id:string,proof:string){
 const raw=process.env.CABUCI_FCM_SERVICE_ACCOUNT_JSON;if(!raw||raw.length>20000)throw Error('credential');
 const c=JSON.parse(raw);if(c.type!=='service_account'||c.project_id!==PROJECT||c.client_email!==EMAIL||c.token_uri!==TOKEN_URL||typeof c.private_key!=='string')throw Error('credential');
 const key=createPrivateKey(c.private_key);if(key.asymmetricKeyType!=='rsa')throw Error('credential');
 const now=Math.floor(Date.now()/1000),unsigned=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:EMAIL,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:TOKEN_URL,iat:now,exp:now+600});
 const assertion=unsigned+'.'+createSign('RSA-SHA256').update(unsigned).end().sign(key).toString('base64url');
 const oauth=await fetch(TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!oauth.ok){await oauth.body?.cancel();throw Error('oauth');}
 const a=await oauth.json();if(typeof a.access_token!=='string'||String(a.token_type).toLowerCase()!=='bearer')throw Error('oauth');
 const r=await fetch('https://fcm.googleapis.com/v1/projects/'+PROJECT+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+a.access_token,'Content-Type':'application/json'},body:JSON.stringify({message:{token,data:{kind:'cabuci_enrollment',challenge_id:id,proof},webpush:{headers:{TTL:'60',Urgency:'high'}}}}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok){await r.body?.cancel();throw Error('provider');}await r.body?.cancel();
}
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return fail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'Permintaan tidak diizinkan.');
 try{
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
  const raw=await req.text();if(raw.length>8192)return fail(413,'Permintaan terlalu besar.');
  let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}
  if(!b||typeof b!=='object'||Array.isArray(b)||b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');
  const action=b.action;if(!['status','challenge','confirm','revoke'].includes(action))return fail(400,'Permintaan tidak valid.');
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
