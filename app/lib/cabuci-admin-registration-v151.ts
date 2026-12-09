// CABUCI V15.1 STEP03E2A — preview registration intake and Super Admin review only.
import {createHash,randomBytes} from 'node:crypto';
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
 if(b.action!=='admin_registration_review'||!(op==='list'&&exact(b,['action','operation'])||(op==='reject'||op==='send_verification')&&exact(b,['action','operation','request_id'])&&typeof b.request_id==='string'&&uuid.test(b.request_id)))return fail(400,'Operasi tidak valid.');
 try{const d=await rpc('cabuci_admin_registration_review_v151',{p_scope:'preview',p_actor:s.actor,p_fingerprint:createHash('sha256').update(token).digest('hex'),p_action:op==='send_verification'?'list':op,p_request_id:op==='reject'?b.request_id:null});
 if(d?.ok!==true)return d?.code==='session_inactive'?fail(401,'Sesi berakhir. Silakan login ulang.'):d?.code==='forbidden'?fail(403,'Akses Super Admin diperlukan.'):d?.code==='request_not_pending'?fail(409,'Permintaan telah berubah. Muat ulang.'):fail(400,'Operasi tidak valid.');
 if(d.scope!=='preview'||d.approval_enabled!==false||!Array.isArray(d.requests)||d.requests.length>30||d.pending_count!==d.requests.length||!d.requests.every((v:unknown)=>{if(!v||typeof v!=='object')return false;const x=v as Record<string,unknown>;return typeof x.id==='string'&&uuid.test(x.id)&&typeof x.email==='string'&&x.email.length<=254&&typeof x.display_name==='string'&&x.display_name.length<=80&&x.status==='pending'&&typeof x.created_at==='string'&&Number.isFinite(Date.parse(x.created_at));}))return fail(502,'Respons registrasi tidak valid.');
 const status=await rpc('cabuci_admin_email_status_v151',{p_scope:'preview',p_actor:s.actor,p_fingerprint:createHash('sha256').update(token).digest('hex')});
 if(status?.ok!==true||status.scope!=='preview'||!Array.isArray(status.requests)||status.requests.length>30||!status.requests.every((x:unknown)=>{if(!x||typeof x!=='object')return false;const v=x as Record<string,unknown>;return typeof v.id==='string'&&uuid.test(v.id)&&(v.verified_at===null||typeof v.verified_at==='string'&&Number.isFinite(Date.parse(v.verified_at)));}))return fail(503,'Status verifikasi belum tersedia.');
 const verified=new Map<string,string|null>(status.requests.map((x:{id:string;verified_at:string|null})=>[x.id,x.verified_at]));
 const config=mailConfig();
 if(op==='send_verification'){
  const row=d.requests.find((x:{id:string})=>x.id===b.request_id);
  if(!row||!verified.has(row.id))return fail(409,'Permintaan telah berubah. Muat ulang.');
  if(verified.get(row.id))return fail(409,'Email sudah terverifikasi. Muat ulang.');
  if(!config)return fail(503,'Pengiriman email Admin belum dikonfigurasi.');
  const rawToken=randomBytes(32).toString('hex'),hash=createHash('sha256').update(rawToken).digest('hex');
  const issued=await rpc('cabuci_admin_email_issue_v151',{p_scope:'preview',p_email:row.email,p_token_hash:hash});
  if(issued?.ok!==true)return fail(503,'Verifikasi belum dapat diproses.');
  if(issued.send!==true)return fail(429,'Pengiriman belum tersedia. Periksa status atau coba setelah batas pengiriman berakhir.');
  const link=ORIGIN+'/admin/verify-email#'+rawToken;
  const response=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':config.key,'Content-Type':'application/json',accept:'application/json'},body:JSON.stringify({sender:{name:'CABUCI Admin',email:config.from},to:[{email:row.email}],subject:'Verifikasi registrasi Admin CABUCI',textContent:'Konfirmasi alamat email Anda untuk registrasi Admin CABUCI staging. Buka tautan berikut dan tekan Verifikasi email.\n\n'+link+'\n\nBerlaku 30 menit. Jika Anda tidak mengajukan registrasi, abaikan email ini.'}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return fail(502,'Penyedia email belum menerima pengiriman. Periksa konfigurasi dan batas pengiriman sebelum mengulang.');
  const sent=await response.json();if(typeof sent.messageId!=='string'||!sent.messageId)return fail(502,'Status pengiriman belum dapat dipastikan.');
 }
 return {status:200,data:{ok:true,approval_enabled:false,mail_configured:!!config,pending_count:d.pending_count,requests:d.requests.map((x:Record<string,unknown>)=>({id:x.id,email:x.email,display_name:x.display_name,status:'pending',created_at:x.created_at,verified_at:verified.get(String(x.id))??null}))}};
 }catch{return fail(503,'Layanan registrasi belum tersedia.');}
}

function mailConfig(){const key=process.env.CABUCI_ADMIN_BREVO_API_KEY?.trim(),from=process.env.CABUCI_ADMIN_MAIL_FROM?.trim().toLowerCase();return key&&from&&emailPattern.test(from)&&from.length<=254?{key,from}:null;}
export async function registrationVerify(req:Request,b:Record<string,unknown>):Promise<Result>{
 if(!registrationPreview(req))return fail(404,'Tidak tersedia.');
 if(!exact(b,['action','verification_token'])||b.action!=='admin_registration_verify'||typeof b.verification_token!=='string'||!(/^[a-f0-9]{64}$/).test(b.verification_token))return fail(400,'Tautan verifikasi tidak valid.');
 try{const d=await rpc('cabuci_admin_email_verify_v151',{p_scope:'preview',p_token_hash:createHash('sha256').update(b.verification_token).digest('hex')});
 if(d?.ok===true&&d.code==='email_verified')return {status:200,data:{ok:true}};
 return d?.code==='invalid_or_expired'?fail(400,'Tautan tidak valid, sudah digunakan, atau kedaluwarsa. Hubungi Super Admin.'):fail(503,'Verifikasi belum tersedia.');
 }catch{return fail(503,'Verifikasi belum tersedia.');}
}
