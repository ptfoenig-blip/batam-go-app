// CABUCI V15.1 STEP03B4 — staging Super Admin session pilot.
import { createHash } from 'node:crypto';
import { v151Authorize } from './cabuci-admin-rbac-v151';
import { fixedRpc, fixedGrantList } from './cabuci-fixed-admin-v151';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const internal=new WeakSet<Request>();
export function v151Active(){return process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&process.env.CABUCI_ADMIN_V151_MODE!=='legacy';}
// Object identity, not a caller-supplied HTTP header. Shared within the unified route.
type DownstreamModule='ads'|'business'|'reports';
type Authority=Readonly<{actor:string;seat:number;role:string;module:DownstreamModule;operation:string;grants?:string[]}>;
const authority=new WeakMap<Request,Authority>();
export function v151Forward(req:Request,session?:Result,module?:DownstreamModule,operation?:string){
 internal.add(req);
 if(v151Active()&&session?.status===200&&typeof session.actor==='string'&&uuid.test(session.actor)&&typeof session.seat==='number'&&typeof session.role==='string'&&module&&typeof operation==='string'&&v151Authorize(session,{action:'module',module,body:{action:operation}})){
  authority.set(req,Object.freeze({actor:session.actor,seat:session.seat,role:session.role,module,operation,grants:session.grants?.slice()}));
 }
 return req;
}
// No authority can be reconstructed from request headers or JSON fields.
export function v151DownstreamActor(req:Request,module:DownstreamModule,operation:unknown):string|null{
 if(!v151Active()||!internal.has(req)||typeof operation!=='string')return null;
 const a=authority.get(req);
 if(!a||a.module!==module||a.operation!==operation||!v151Authorize({status:200,seat:a.seat,role:a.role,grants:a.grants},{action:'module',module,body:{action:operation}}))return null;
 return a.actor;
}
export function v151DirectBlocked(req:Request){return v151Active()&&!internal.has(req);}
type Result={status:number;error:string;seat?:number;role?:string;display_name?:string;actor?:string;grants?:string[]};
const failure=(status:number,error:string):Result=>({status,error});
export async function v151Session(token:string,action:'admit'|'check'|'logout',staffAdmission?:{hash:string;actor:string;seat:number}):Promise<Result>{
 if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||token.length>=3800)return failure(401,'Login admin diperlukan.');
 try{
  const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');
  const anon=process.env.CABUCI_ADS_SUPABASE_ANON_KEY?.trim(),secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
  const ids=process.env.CABUCI_ADS_ADMIN_IDS?.split(',').map(x=>x.trim().toLowerCase());
  if(base!==DB||!anon||!secret||!ids?.length)return failure(503,'Konfigurasi sesi admin belum tersedia.');
  const a=await fetch(DB+'/auth/v1/user',{headers:{apikey:anon,Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!a.ok)return failure(a.status===401||a.status===403?401:503,'Validasi identitas admin gagal.');
  const user=await a.json();
  if(typeof user.id!=='string'||!uuid.test(user.id)||user.is_anonymous===true)return failure(403,'Akses admin ditolak.');
  const marker=user.app_metadata?.cabuci_fixed_preview;
  const staff=typeof marker==='string'&&/^admin0[2-5]$/.test(marker)&&user.email===`cabuci-preview-${marker}@cabuci.example.com`;
  if(staff){if(action==='admit'&&(!staffAdmission||staffAdmission.actor!==user.id||marker!==`admin0${staffAdmission.seat}`))return failure(403,'Akses tim tidak valid.');}
  else if(staffAdmission||!ids.includes(user.id.toLowerCase()))return failure(403,'Akses admin ditolak.');
  const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
  if(claims.sub!==user.id||!Number.isSafeInteger(claims.exp)||claims.exp<=Date.now()/1000)return failure(401,'Sesi admin berakhir.');
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
  if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
  const fingerprint=createHash('sha256').update(token).digest('hex');
  const rpc=async(op:string)=>fetch(DB+'/rest/v1/rpc/cabuci_admin_session_v151',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_action:op,p_actor:user.id,p_fingerprint:fingerprint,p_token_expires_at:new Date(claims.exp*1000).toISOString()}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  let d:any;
  if(staff&&action==='admit'&&staffAdmission){d=await fixedRpc('admit',user.id,fingerprint,staffAdmission.seat,{hash:staffAdmission.hash,expires_at:new Date(claims.exp*1000).toISOString()});}
  else {const r=await rpc(action);if(!r.ok)return failure(503,'Layanan sesi admin belum tersedia.');d=await r.json();}
  if(d?.ok!==true){const code=d?.code;return failure(code==='account_already_active'?409:code==='not_enrolled'||code==='account_disabled'?403:401,code==='account_already_active'?'Akun sedang aktif di perangkat lain. Keluar dari sesi sebelumnya atau tunggu sesi berakhir.':code==='not_enrolled'||code==='account_disabled'?'Akun belum diizinkan.':'Sesi berakhir. Silakan login ulang.');}
  if(action==='logout')return {status:200,error:''};
  if(staff){
   if(!Number.isInteger(d.seat)||marker!==`admin0${d.seat}`||!['operations','support','commercial','management'].includes(d.role)){if(action==='admit')await rpc('logout');return failure(403,'Slot admin tidak valid.');}
   const g=await fixedRpc('grants',user.id,fingerprint);if(g?.ok!==true||!fixedGrantList(g.grants)){if(action==='admit')await rpc('logout');return failure(401,'Sesi tim berakhir.');}
   return {status:200,error:'',seat:d.seat,role:d.role,actor:user.id,display_name:`Admin 0${d.seat}`,grants:g.grants};
  }
  if(d.seat!==1||d.role!=='super_admin'){if(action==='admit')await rpc('logout');return failure(403,'Akses belum diaktifkan untuk akun ini.');}
  return {status:200,error:'',seat:1,role:'super_admin',actor:user.id,display_name:typeof d.display_name==='string'?d.display_name.slice(0,100):'Super Admin'};
 }catch{return failure(503,'Layanan sesi admin belum tersedia.');}
}

// Only called by the unified gateway after server-verified session check.
export async function v151Manage(token:string, session:Result, body:Record<string,unknown>):Promise<{status:number;data:unknown}>{
 const fail=(status:number,error:string)=>({status,data:{ok:false,error}});
 if(!v151Active()||session.status!==200||session.seat!==1||session.role!=='super_admin'||!session.actor||!uuid.test(session.actor))return fail(403,'Akses Super Admin diperlukan.');
 const op=body.operation;
 const list=op==='list';
 if(!list&&op!=='enroll_disabled'&&op!=='edit_disabled')return fail(400,'Operasi tidak valid.');
 const keys=list?['action','operation']:['action','operation','seat','target','role','display_name'];
 if(Object.keys(body).some(k=>!keys.includes(k))||Object.keys(body).length!==keys.length)return fail(400,'Permintaan tidak valid.');
 if(!list&&(typeof body.seat!=='number'||!Number.isInteger(body.seat)||body.seat<2||body.seat>5||typeof body.target!=='string'||!uuid.test(body.target)||body.target.toLowerCase()===session.actor.toLowerCase()||typeof body.role!=='string'||!['operations','support','commercial','management'].includes(body.role)||typeof body.display_name!=='string'||body.display_name.trim().length<1||body.display_name.trim().length>80))return fail(400,'Data admin tidak valid.');
 try{
  const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!secret)return fail(503,'Layanan pengelolaan admin belum tersedia.');
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_admin_manage_v151',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_actor:session.actor,p_fingerprint:createHash('sha256').update(token).digest('hex'),p_action:op,p_seat:list?null:body.seat,p_target:list?null:body.target,p_role:list?null:body.role,p_display_name:list?null:body.display_name}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return fail(503,'Layanan pengelolaan admin belum tersedia.');
  const d=await r.json();
  if(d?.ok!==true){switch(d?.code){case 'forbidden':return fail(403,'Akses Super Admin diperlukan.');case 'session_inactive':return fail(401,'Sesi berakhir. Silakan login ulang.');case 'auth_user_not_eligible':return fail(400,'UID tidak ditemukan atau email belum terkonfirmasi.');case 'seat_or_account_occupied':case 'disabled_account_not_found':return fail(409,'Slot atau akun berubah. Muat ulang daftar.');default:return fail(400,'Data admin tidak valid.');}}
  if(d.scope!=='preview'||d.activation_enabled!==false||d.max_accounts!==5||!Array.isArray(d.accounts)||d.accounts.length!==5||!d.accounts.every((a:unknown,i:number)=>{if(!a||typeof a!=='object')return false;const x=a as Record<string,unknown>;return x.seat===i+1&&typeof x.enabled==='boolean'&&typeof x.online==='boolean'&&(i===0?x.enabled===true&&x.role==='super_admin':x.enabled===false)&&(x.auth_user_id===null||typeof x.auth_user_id==='string'&&uuid.test(x.auth_user_id));}))return fail(502,'Respons pengelolaan admin tidak valid.');
  return {status:200,data:{ok:true,scope:'preview',activation_enabled:false,max_accounts:5,accounts:d.accounts.map((a:Record<string,unknown>)=>({seat:a.seat,auth_user_id:a.auth_user_id,role:a.role,display_name:a.display_name,enabled:a.enabled,online:a.online,last_seen_at:a.last_seen_at}))}};
 }catch{return fail(503,'Layanan pengelolaan admin belum tersedia.');}
}
