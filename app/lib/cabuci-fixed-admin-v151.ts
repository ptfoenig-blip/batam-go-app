import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
export const fixedGrants=['wanted','chat','popup','business','analytics','reports'] as const;
export function fixedGrantList(v:unknown):v is string[]{return Array.isArray(v)&&v.length<=6&&new Set(v).size===v.length&&v.every(x=>typeof x==='string'&&(fixedGrants as readonly string[]).includes(x));}
const isSeat=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=2&&v<=5;
const uid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function keys(){const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim(),anon=process.env.CABUCI_ADS_SUPABASE_ANON_KEY?.trim();if(base!==DB||!secret||!anon)throw Error('config');return {secret,anon};}
function headers(key:string){const h:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_'))h.Authorization='Bearer '+key;return h;}
async function post(path:string,key:string,body:unknown){return fetch(DB+path,{method:'POST',headers:headers(key),body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});}
export async function fixedRpc(op:string,actor:string|null=null,fp:string|null=null,seat:number|null=null,data:unknown={}){const r=await post('/rest/v1/rpc/cabuci_fixed_admin_v151',keys().secret,{p_scope:'preview',p_op:op,p_actor:actor,p_fp:fp,p_seat:seat,p_data:data});if(!r.ok)throw Error('rpc');return await r.json();}
function internalEmail(seat:number){return `cabuci-preview-admin0${seat}@cabuci.example.com`;}
// Internal technical credential: never given to staff, returned to browser or logged.
function internalPassword(seat:number){return 'Aa1!'+createHmac('sha256',keys().secret).update('CABUCI_FIXED_PREVIEW_AUTH_V151:'+seat).digest('base64url');}
const fail=(status:number,error:string)=>({status,data:{ok:false,error}});
const codeStatus=(d:any)=>d?.code==='forbidden'?403:d?.code==='session_inactive'?401:d?.code==='rate_limit'?429:409;
export async function fixedLogin(b:Record<string,unknown>):Promise<{status:number;error:string;token?:string;hash?:string;actor?:string}>{
 if(!isSeat(b.seat)||typeof b.password!=='string'||b.password.length<16||b.password.length>128||Object.keys(b).some(k=>!['action','seat','password'].includes(k)))return {status:400,error:'Pilih slot dan masukkan password slot.'};
 try{
  const d=await fixedRpc('gate',null,null,b.seat);
  if(d?.ok!==true)return {status:codeStatus(d),error:d?.code==='rate_limit'?'Terlalu banyak percobaan. Coba kembali setelah 5 menit.':'Password slot belum diatur.'};
  if(typeof d.hash!=='string'||!/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(d.hash))return {status:503,error:'Akses tim belum tersedia.'};
  const [salt,expected]=d.hash.split(':');const actual=scryptSync(b.password,Buffer.from(salt,'hex'),64);
  if(!timingSafeEqual(actual,Buffer.from(expected,'hex')))return {status:401,error:'Password slot Admin tidak valid.'};
  if(d.enabled!==true||!uid(d.actor))return {status:403,error:'Slot belum aktif. Hubungi Super Admin.'};
  const r=await post('/auth/v1/token?grant_type=password',keys().anon,{email:internalEmail(b.seat),password:internalPassword(b.seat)});
  if(!r.ok)return {status:503,error:'Sesi tim belum tersedia. Hubungi Super Admin.'};
  const a=await r.json();if(a.user?.id!==d.actor||a.user?.app_metadata?.cabuci_fixed_preview!==`admin0${b.seat}`||typeof a.access_token!=='string')return {status:503,error:'Identitas slot tidak valid.'};
  return {status:200,error:'',token:a.access_token,hash:d.hash,actor:d.actor};
 }catch{return {status:503,error:'Layanan akses tim belum tersedia.'};}
}
export async function fixedManage(token:string,s:{status:number;seat?:number;role?:string;actor?:string},b:Record<string,unknown>){
 if(s.status!==200||s.seat!==1||s.role!=='super_admin'||!uid(s.actor))return fail(403,'Akses Super Admin diperlukan.');
 const op=b.operation;
 if(typeof op!=='string'||!['list','password','provision','configure','revoke'].includes(op))return fail(400,'Operasi tidak valid.');
 if((op==='provision'||op==='configure'||op==='revoke'||op==='password')&&!isSeat(b.seat))return fail(400,'Slot tidak valid.');
 const expected=op==='list'?['action','operation']:op==='password'?['action','operation','seat','password']:op==='configure'?['action','operation','seat','enabled','grants']:['action','operation','seat'];
 if(Object.keys(b).length!==expected.length||Object.keys(b).some(k=>!expected.includes(k)))return fail(400,'Data tidak valid.');
 if(op==='password'&&(typeof b.password!=='string'||b.password.length<16||b.password.length>128||!/[A-Za-z]/.test(b.password)||!/[0-9]/.test(b.password)))return fail(400,'Gunakan password slot minimal 16 karakter, dengan huruf dan angka.');
 if(op==='configure'&&(typeof b.enabled!=='boolean'||!fixedGrantList(b.grants)))return fail(400,'Otorisasi tidak valid.');
 try{
  const fp=createHash('sha256').update(token).digest('hex');const actor=s.actor;
  const rpc=(action:string,seat:number|null=null,data:unknown={})=>fixedRpc(action,actor,fp,seat,data);
  let d:any;
  if(op==='provision'){
   // Check the live Super Admin session before any Auth-side effect. Recover safely on retry.
   const l=await rpc('list');if(l?.ok!==true)return fail(codeStatus(l),'Sesi pengelolaan tidak valid.');
   const seat=b.seat as number;
   d=await rpc('provision',seat);
   if(d?.code==='technical_identity_missing'){
    const r=await post('/auth/v1/admin/users',keys().secret,{email:internalEmail(seat),password:internalPassword(seat),email_confirm:true,app_metadata:{cabuci_fixed_preview:`admin0${seat}`}});
    // In a race or lost response, only a matching trusted Auth identity may be enrolled.
    if(r.ok){await r.json();}
    d=await rpc('provision',seat);
   }
  }else if(op==='password'){
   const salt=randomBytes(16);const hash=salt.toString('hex')+':'+scryptSync(b.password as string,salt,64).toString('hex');const tag=createHmac('sha256',keys().secret).update('CABUCI_SLOT_PASSWORD_EQUALITY_V151\0'+(b.password as string)).digest('hex');d=await rpc(op,b.seat as number,{hash,tag});
  }else if(op==='configure')d=await rpc(op,b.seat as number,{enabled:b.enabled,grants:b.grants});
  else d=await rpc(op,op==='revoke'?b.seat as number:null);
  if(d?.ok!==true)return fail(codeStatus(d),d?.code==='duplicate_password'?'Password sudah digunakan slot lain. Gunakan password berbeda.':'Operasi belum berhasil. Periksa konfigurasi dan muat ulang.');
  if(!Array.isArray(d.accounts)||d.accounts.length!==5||!d.accounts.every((x:any,i:number)=>x?.seat===i+1&&typeof x.provisioned==='boolean'&&typeof x.enabled==='boolean'&&typeof x.online==='boolean'&&typeof x.password_configured==='boolean'&&fixedGrantList(x.grants))||typeof d.password_configured!=='boolean')return fail(502,'Respons pengelolaan tidak valid.');
  return {status:200,data:{ok:true,accounts:d.accounts.map((x:any)=>({seat:x.seat,provisioned:x.provisioned,enabled:x.enabled,online:x.online,grants:x.grants,password_configured:x.password_configured})),password_configured:d.password_configured}};
 }catch{return fail(503,'Layanan pengelolaan belum tersedia.');}
}
