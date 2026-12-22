import {displayName} from '../cabuci-chat/_name';
import {randomUUID} from 'node:crypto';
import { confirmCabuciUpload } from '../../lib/cabuci-upload-confirm-j10m';
import { capacityStart, capacitySettle, CapacityUploadError } from '../../lib/cabuci-capacity-upload-s5c';
import sharp from 'sharp';
import { resolvePersistentSession } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const ORIGIN='https://batam-go-app-git-mobile-batam-go.vercel.app';
const TARGET='https://fctgkpsdixykwctepgnv.supabase.co';
const BUCKET='cabuci-chat-photos-v136';
const MAX_INPUT=4000000, MAX_OUTPUT=100000;
const formats:Record<string,string>={'image/jpeg':'jpeg','image/png':'png','image/webp':'webp'};
const headers={'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin'};
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)&&x!=='00000000-0000-0000-0000-000000000000';
const int=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=1&&x<=max;
class PhotoError extends Error{constructor(public status:number,message:string){super(message);}}
const fail=(status:number,error:string)=>Response.json({ok:false,error},{status,headers});
function call(path:string,key:string,init:RequestInit={}){return fetch(TARGET+path,{...init,headers:{apikey:key,...init.headers},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});}
async function bounded(body:ReadableStream<Uint8Array>|null,max:number){
 if(!body)throw new PhotoError(400,'Foto tidak tersedia.');
 const reader=body.getReader();let total=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw new PhotoError(413,'Ukuran foto terlalu besar.');}chunks.push(value);}}finally{reader.releaseLock();}
 if(!total)throw new PhotoError(400,'Foto kosong.');return Buffer.concat(chunks,total);
}
async function stored(key:string,path:string){
 const r=await call('/storage/v1/object/authenticated/'+BUCKET+'/'+path,key);
 if(!r.ok){await r.body?.cancel();return null;}
 if(r.headers.get('content-type')?.split(';')[0]!=='image/jpeg'){await r.body?.cancel();throw new PhotoError(409,'Foto belum tersedia.');}
 const b=await bounded(r.body,MAX_OUTPUT);
 if(b.length<4||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw new PhotoError(409,'Foto belum tersedia.');return b;
}
const objectPath=(id:string)=>'a9c5b40d-b704-47db-b58c-3527a98da937/'+id+'.jpg';
function config(req:Request){
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 const pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='mobile'||
    process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==TARGET||!key?.startsWith('sb_secret_')||
    !pub?.startsWith('sb_publishable_')||new URL(req.url).origin!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')return null;
 return {key,pub};
}
async function rpc(key:string,mode:string,id:string|null,actor:string|null=null,old:string|null=null,offset=0){
 const r=await call('/rest/v1/rpc/cabuci_identity_j11r2_rpc',key,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({p_actor:actor,p_mode:mode,p_id:id,p_old:old,p_offset:offset})});
 if(!r.ok)throw new PhotoError(r.status===403?403:503,'Profil belum tersedia.');
 return r.json();
}
async function remove(key:string,id:string){
 if(!uuid(id))return false;
 try{
   const r=await call('/storage/v1/object/'+BUCKET,key,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[objectPath(id)]})});
   return r.ok;
 }catch{return false;}
}
export async function GET(req:Request){
 const cfg=config(req);if(!cfg)return fail(404,'Tidak tersedia.');
 const q=new URL(req.url).searchParams,id=q.get('id'),mode=q.get('mode'),offset=Number(q.get('offset')??'0');
 if(!uuid(id)||!Number.isSafeInteger(offset)||offset<0||offset>10000)return fail(400,'Permintaan tidak valid.');
 try{
   if(mode==='image'){
     if((await rpc(cfg.key,'image',id))?.ok!==true)return fail(404,'Foto tidak tersedia.');
     const bytes=await stored(cfg.key,objectPath(id));
     if(!bytes)return fail(404,'Foto tidak tersedia.');
     return new Response(Uint8Array.from(bytes),{headers:{...headers,'Content-Type':'image/jpeg'}});
   }
   if(mode!=='seller'&&mode!=='list')return fail(400,'Tidak tersedia.');
   const data=await rpc(cfg.key,mode,id,null,null,offset);
   if(!data||typeof data.alias!=='string')return fail(404,'Tidak tersedia.');
   return Response.json({name:data.name||data.alias,avatar:uuid(data.avatar)?data.avatar:null,joined:data.joined,
     items:Array.isArray(data.items)?data.items.map((x:{id:string;title:string;price:number})=>({id:x.id,title:x.title,price:x.price})):[]},{headers});
 }catch{return fail(503,'Profil belum dapat dimuat.');}
}
async function compress(raw:Buffer,mime:string){
 try{
  const opt={limitInputPixels:24000000,failOn:'error' as const};
  const info=await sharp(raw,opt).metadata();
  if(!formats[mime]||info.format!==formats[mime]||(info.pages??1)!==1)throw Error();
  for(const quality of [84,74,62,48,35,24]){
    const out=await sharp(raw,opt).rotate().resize(512,512,{fit:'cover'}).flatten({background:'#fff'}).jpeg({quality,mozjpeg:false}).toBuffer();
    if(out.length<=MAX_OUTPUT)return out;
  }
 }catch{throw new PhotoError(415,'Gunakan JPEG, PNG atau WebP yang dapat dibaca.');}
 throw new PhotoError(413,'Pilih foto lain.');
}
export async function POST(req:Request){
 const cfg=config(req);
 if(!cfg||req.headers.get('origin')!==ORIGIN)return fail(403,'Tidak diizinkan.');
 const owner=req.headers.get('x-profile-account'),old=req.headers.get('x-avatar-version')||null;
 const action=req.headers.get('x-avatar-action');
 const setup=action==='register-photo'||action==='register-initials';
 const photo=action==='register-photo';
 if(setup&&old!==null)return fail(400,'Periksa profil.');
 if(!uuid(owner)||(old!==null&&!uuid(old))||!setup&&!['replace','remove'].includes(action||''))return fail(400,'Periksa foto.');
 try{
   const s=await resolvePersistentSession(req);
   if(!s)return fail(401,'Masuk kembali.');
   const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:'Bearer '+s.access}});
   const u=auth.ok?await auth.json():null;
   if(!u||u.id!==owner||!u.email_confirmed_at||u.is_anonymous)return fail(403,'Periksa sesi akun.');
   const key=cfg.key;
   let name:string|null=null;
   const gender=req.headers.get('x-profile-gender');
   if(setup){
     try{name=displayName(decodeURIComponent(req.headers.get('x-profile-name')||''));}catch{}
     if(!name)return fail(400,'Periksa nama. Gunakan maksimal 6 angka, tanpa kontak atau sebutan admin.');
     if(!gender||!['male','female'].includes(gender))return fail(400,'Pilih gender.');
   }
   async function register(mode:string,id:string|null){
     const r=await call('/rest/v1/rpc/cabuci_registration_j19_rpc',key,{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({p_actor:owner,p_mode:mode,p_name:name,p_gender:gender,p_id:id})});
     if(!r.ok)throw new PhotoError(503,'Periksa kembali profil sebelum mencoba lagi.');
     return r.json();
   }
   let next:string|null=null;
   if(action==='replace'||photo){
     const mime=req.headers.get('content-type')?.split(';')[0]||'';
     if(!Object.prototype.hasOwnProperty.call(formats,mime))return fail(415,'Jenis foto tidak didukung.');
     const [prep,raw]=await Promise.all([photo?register('prepare',null):rpc(key,'prepare',null,u.id,old),bounded(req.body,MAX_INPUT)]);
     if(prep?.slow)return fail(429,'Tunggu beberapa detik sebelum mengganti foto.');
     if(prep?.ok!==true)return fail(409,'Profil berubah. Muat ulang profil.');
     const image=await compress(raw,mime);
     next=randomUUID();
     const path=objectPath(next);
     await capacityStart('marketplace',BUCKET,path,image.length);
     const confirmed=await confirmCabuciUpload(
       ()=>call('/storage/v1/object/'+BUCKET+'/'+path,key,{method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false','Cache-Control':'0'},body:Uint8Array.from(image)}),
       async()=>!!(await stored(key,path))?.equals(image));
     if(!confirmed)return fail(409,'Unggahan belum terkonfirmasi. Muat ulang profil.');
     await capacitySettle('marketplace',BUCKET,path,image.length);
   }
   const result=setup?await register(photo?'finish':'initials',next):await rpc(key,next?'replace':'remove',next,u.id,old);
   if(result?.conflict){if(next)await remove(key,next);return fail(409,'Foto sudah berubah. Muat ulang profil.');}
   if(!result||result.avatar!==next)throw Error();
   if(setup){
     if(result.name!==name||typeof result.alias!=='string')throw Error();
     return Response.json({ok:true,name,avatar:next,alias:result.alias,joined:result.joined},{headers});
   }
   const cleanup=old?await remove(key,old):true;
   return Response.json({ok:true,avatar:next,cleanup},{headers});
 }catch(e){
   if(e instanceof CapacityUploadError||e instanceof PhotoError)return fail(e.status,e.message);
   return fail(503,'Perubahan foto belum dapat dipastikan. Muat ulang profil.');
 }
}
