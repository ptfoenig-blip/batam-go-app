import { confirmCabuciUpload } from '../../lib/cabuci-upload-confirm-j10m';
import { capacityStart, capacitySettle, CapacityUploadError } from '../../lib/cabuci-capacity-upload-s5c';
import {cabuciScheduleChatPush} from '../../lib/cabuci-push-event-v138';
// CABUCI_CHAT_PHOTO_V137: private, preview-only photo gateway.
import sharp from 'sharp';
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const TARGET='https://fctgkpsdixykwctepgnv.supabase.co';
const BUCKET='cabuci-chat-photos-v136';
const MAX_INPUT=4000000, MAX_OUTPUT=1048576;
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
async function rpc(name:string,key:string,args:Record<string,unknown>){
 const r=await call('/rest/v1/rpc/'+name,key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)});
 if(!r.ok){const d=await r.json().catch(()=>null);throw new PhotoError(d?.code==='42501'?403:d?.code==='22023'?409:d?.code==='P0001'||d?.code==='54000'||r.status===429?429:503,d?.code==='42501'?'Percakapan tidak tersedia.':d?.code==='P0001'||d?.code==='54000'||r.status===429?'Batas pengiriman foto tercapai.':'Foto belum dapat diproses. Coba lagi.');}return r.json();
}
async function compress(input:Buffer,mime:string){
 try{
  const options={limitInputPixels:24000000,failOn:'error' as const};
  const info=await sharp(input,options).metadata();
  if(info.format!==formats[mime]||!info.width||!info.height||(info.pages??1)!==1)throw new Error('invalid format');
  for(const quality of [80,65,50,35]){
   const out=await sharp(input,options).rotate().resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality}).toBuffer({resolveWithObject:true});
   if(out.data.length<=MAX_OUTPUT&&int(out.info.width,1280)&&int(out.info.height,1280))return out;
  }
  throw new PhotoError(413,'Foto terlalu besar setelah kompresi.');
 }catch(e){if(e instanceof PhotoError)throw e;throw new PhotoError(415,'Gunakan foto JPEG, PNG, atau WebP yang dapat dibaca.');}
}
async function stored(key:string,path:string){
 const r=await call('/storage/v1/object/authenticated/'+BUCKET+'/'+path,key);
 if(!r.ok){await r.body?.cancel();return null;}
 if(r.headers.get('content-type')?.split(';')[0]!=='image/jpeg'){await r.body?.cancel();throw new PhotoError(409,'Foto belum tersedia.');}
 const b=await bounded(r.body,MAX_OUTPUT);
 if(b.length<4||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw new PhotoError(409,'Foto belum tersedia.');return b;
}
export async function POST(req:Request){
 try{
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||url.search)return fail(403,'Permintaan tidak diizinkan.');
  const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim(),pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  if(process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==TARGET||!secret?.startsWith('sb_secret_')||!pub?.startsWith('sb_publishable_'))return fail(503,'Layanan belum tersedia.');
  const thread=req.headers.get('x-cabuci-thread-id'),ack=req.headers.get('x-cabuci-ack-id'),photo=req.headers.get('x-cabuci-photo-id'),action=req.headers.get('x-cabuci-action');
  if(!uuid(thread)||!uuid(ack)||!uuid(photo)||!['upload','view'].includes(action??''))return fail(400,'Permintaan tidak valid.');
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
  const auth=await call('/auth/v1/user',pub,{headers:{Authorization:'Bearer '+session.access}});
  if(!auth.ok)return fail([400,401,403,404].includes(auth.status)?401:503,'Akun belum dapat diverifikasi.');
  const u=await auth.json();if(!uuid(u?.id)||u.id!==session.actor||!u.email_confirmed_at||u.is_anonymous===true)return fail(403,'Akun tidak dapat digunakan.');
  const common={p_actor_id:u.id,p_thread_id:thread,p_session_hash:session.sessionHash,p_ack_id:ack};
  const path=thread+'/'+photo+'.jpg';
  if(action==='view'){
   if(req.body!==null)return fail(400,'Permintaan tidak valid.');
   const args={...common,p_photo_id:photo};
   const meta=await rpc('cabuci_chat_photo_get_v137',secret,args);
   if(!meta||meta.photo_id!==photo||meta.object_path!==path||meta.mime_type!=='image/jpeg'||!int(meta.byte_size,MAX_OUTPUT)||!int(meta.width_px,1280)||!int(meta.height_px,1280))return fail(404,'Foto tidak tersedia.');
   const bytes=await stored(secret,path);if(!bytes||bytes.length!==meta.byte_size)return fail(404,'Foto tidak tersedia.');
   const latest=await rpc('cabuci_chat_photo_get_v137',secret,args);
   if(!latest||latest.photo_id!==photo||latest.object_path!==path||latest.byte_size!==bytes.length)return fail(403,'Foto tidak tersedia.');
   return new Response(Uint8Array.from(bytes),{headers:{...headers,'Content-Type':'image/jpeg','Content-Length':String(bytes.length)}});
  }
  const client=req.headers.get('x-cabuci-client-message-id'),mime=req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()??'';
  if(!uuid(client)||!Object.hasOwn(formats,mime))return fail(415,'Gunakan foto JPEG, PNG, atau WebP.');
  const len=req.headers.get('content-length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_INPUT))return fail(413,'Maksimum foto 4 MB.');
  const context=await rpc('cabuci_chat_sponsor_context_v135',secret,common);if(!context)return fail(403,'Percakapan tidak tersedia.');
  const image=await compress(await bounded(req.body,MAX_INPUT),mime);
  const ids={...common,p_photo_id:photo,p_client_message_id:client};
  const reserve=await rpc('cabuci_chat_photo_reserve_v137',secret,{...ids,p_byte_size:image.data.length,p_width_px:image.info.width,p_height_px:image.info.height});
  if(reserve?.ok!==true||reserve.photo_id!==photo)return fail(503,'Foto belum dapat diproses.');
  if(reserve.state==='attached'&&int(reserve.message_no,Number.MAX_SAFE_INTEGER)){cabuciScheduleChatPush(req,thread,reserve.message_no);return Response.json({ok:true,photo_id:photo,message_no:reserve.message_no},{headers});}
  if(!['reserved','expired'].includes(reserve.state)||reserve.object_path!==path||typeof reserve.expires_at!=='string')return fail(409,'Foto belum dapat diproses.');
  // Check existing bytes first. Never overwrite or delete a possibly finalized object.
  let existing=await stored(secret,path);
  const verifiedExistingBeforeUpload=existing!==null;
  if(!existing){
   if(reserve.state!=='reserved'||!Number.isFinite(Date.parse(reserve.expires_at))||Date.parse(reserve.expires_at)<=Date.now()+15000)return fail(409,'Waktu upload habis. Pilih foto kembali.');
   if(req.signal.aborted)return fail(409,'Upload dibatalkan.');
   await capacityStart('marketplace',BUCKET,path,image.data.length);
   const confirmed=await confirmCabuciUpload(
    ()=>call('/storage/v1/object/'+BUCKET+'/'+path,secret,{method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false','Cache-Control':'0'},body:Uint8Array.from(image.data)}),
    async ()=>{
     existing=await stored(secret,path);
     return existing!==null && existing.equals(image.data);
    }
   );
   if(!confirmed)return fail(409,'Upload belum terkonfirmasi. Coba lagi dengan file yang sama.');
  }
  if(!existing||!existing.equals(image.data))return fail(409,'Upload belum selesai. Coba lagi dengan foto yang sama.');
  await capacitySettle('marketplace',BUCKET,path,image.data.length,verifiedExistingBeforeUpload);
  const done=await rpc('cabuci_chat_photo_finalize_v137',secret,ids);
  if(done?.ok!==true||done.state!=='attached'||done.photo_id!==photo||!int(done.message_no,Number.MAX_SAFE_INTEGER))return fail(503,'Foto belum terkirim. Coba lagi.');
  cabuciScheduleChatPush(req,thread,done.message_no);
  return Response.json({ok:true,photo_id:photo,message_no:done.message_no},{headers});
 }catch(e){if(e instanceof CapacityUploadError)return fail(e.status,e.message);if(e instanceof SessionError||e instanceof PhotoError)return fail(e.status,e instanceof PhotoError?e.message:'Silakan masuk kembali atau coba lagi.');return fail(503,'Foto belum dapat diproses. Coba lagi.');}
}
