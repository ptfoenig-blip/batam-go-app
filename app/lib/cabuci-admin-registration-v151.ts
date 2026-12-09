// CABUCI V15.1 STEP03E2A — preview registration intake and Super Admin review only.
import {createHash} from 'node:crypto';
import {v151Active} from './cabuci-admin-session-v151';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emailPattern=/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/;
type Result={status:number;data:Record<string,unknown>};
type Session={status:number;seat?:number;role?:string;actor?:string};
const fail=(status:number,error:string):Result=>({status,data:{ok:false,error}});
const exact=(b:Record<string,unknown>,keys:string[])=>Object.keys(b).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(b,k));
export function registrationPreview(req:Request){return v151Active()&&new URL(req.url).origin===ORIGIN&&req.headers.get('origin')===ORIGIN&&req.headers.get('sec-fetch-site')!=='cross-site';}
export function registrationInput(b:Record<string,unknown>){
 if(!exact(b,['action','email','display_name'])||b.action!=='admin_register_request'||typeof b.email!=='string'||typeof b.display_name!=='string')return null;
 const email=b.email.trim().toLowerCase(),name=b.display_name.trim();
 if(email.length<5||email.length>254||!emailPattern.test(email)||name.length<1||name.length>80||/[\x00-\x1f\x7f]/.test(name))return null;
 return {p_scope:'preview',p_email:email,p_display_name:name};
}
async function rpc(fn:string,body:Record<string,unknown>){
 const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!secret)throw Error('configuration');
 const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
 const r=await fetch(DB+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('rpc');return await r.json();
}
export async function registrationIntake(req:Request,b:Record<string,unknown>):Promise<Result>{
 if(!registrationPreview(req))return fail(404,'Tidak tersedia.');
 const input=registrationInput(b);if(!input)return fail(400,'Nama atau email tidak valid.');
 try{const d=await rpc('cabuci_admin_register_request_v151',input);
 if(d?.ok===true&&d.code==='request_received')return {status:200,data:{ok:true,message:'Permintaan diterima. Tunggu pemeriksaan Super Admin.'}};
 if(d?.code==='temporarily_unavailable')return fail(429,'Pengajuan belum tersedia. Coba lagi nanti.');
 if(d?.code==='invalid_request')return fail(400,'Nama atau email tidak valid.');
 return fail(503,'Layanan registrasi belum tersedia.');}catch{return fail(503,'Layanan registrasi belum tersedia.');}
}
export async function registrationReview(req:Request,token:string,s:Session,b:Record<string,unknown>):Promise<Result>{
 if(!registrationPreview(req))return fail(404,'Tidak tersedia.');
 if(s.status!==200||s.seat!==1||s.role!=='super_admin'||typeof s.actor!=='string'||!uuid.test(s.actor))return fail(403,'Akses Super Admin diperlukan.');
 const op=b.operation;
 if(b.action!=='admin_registration_review'||!(op==='list'&&exact(b,['action','operation'])||op==='reject'&&exact(b,['action','operation','request_id'])&&typeof b.request_id==='string'&&uuid.test(b.request_id)))return fail(400,'Operasi tidak valid.');
 try{const d=await rpc('cabuci_admin_registration_review_v151',{p_scope:'preview',p_actor:s.actor,p_fingerprint:createHash('sha256').update(token).digest('hex'),p_action:op,p_request_id:op==='reject'?b.request_id:null});
 if(d?.ok!==true)return d?.code==='session_inactive'?fail(401,'Sesi berakhir. Silakan login ulang.'):d?.code==='forbidden'?fail(403,'Akses Super Admin diperlukan.'):d?.code==='request_not_pending'?fail(409,'Permintaan telah berubah. Muat ulang.'):fail(400,'Operasi tidak valid.');
 if(d.scope!=='preview'||d.approval_enabled!==false||!Array.isArray(d.requests)||d.requests.length>30||d.pending_count!==d.requests.length||!d.requests.every((v:unknown)=>{if(!v||typeof v!=='object')return false;const x=v as Record<string,unknown>;return typeof x.id==='string'&&uuid.test(x.id)&&typeof x.email==='string'&&x.email.length<=254&&typeof x.display_name==='string'&&x.display_name.length<=80&&x.status==='pending'&&typeof x.created_at==='string'&&Number.isFinite(Date.parse(x.created_at));}))return fail(502,'Respons registrasi tidak valid.');
 return {status:200,data:{ok:true,approval_enabled:false,pending_count:d.pending_count,requests:d.requests.map((x:Record<string,unknown>)=>({id:x.id,email:x.email,display_name:x.display_name,status:'pending',created_at:x.created_at}))}};
 }catch{return fail(503,'Layanan registrasi belum tersedia.');}
}
