import { confirmCabuciUpload } from '../../lib/cabuci-upload-confirm-j10m';
import { capacityStart, capacitySettle, CapacityUploadError } from '../../lib/cabuci-capacity-upload-s5c';
import {cabuciScheduleChatPush} from '../../lib/cabuci-push-event-v138';
// CABUCI_CHAT_VOICE_V137: preview-only private audio, canonical server encoding.
import ffmpegPath from 'ffmpeg-static';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const TARGET='https://fctgkpsdixykwctepgnv.supabase.co';
const BUCKET='cabuci-chat-voice-v137';
const MAX_INPUT=1048576, MAX_OUTPUT=1048576;
const formats:Record<string,string>={'audio/webm':'matroska','audio/ogg':'ogg','audio/mp4':'mov'};
const headers={'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin'};
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)&&x!=='00000000-0000-0000-0000-000000000000';
const int=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=1&&x<=max;
class VoiceError extends Error{constructor(public status:number,message:string){super(message);}}
const fail=(status:number,error:string)=>Response.json({ok:false,error},{status,headers});
function call(path:string,key:string,init:RequestInit={}){return fetch(TARGET+path,{...init,headers:{apikey:key,...init.headers},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});}
async function bounded(body:ReadableStream<Uint8Array>|null,max:number){
 if(!body)throw new VoiceError(400,'Audio tidak tersedia.');
 const reader=body.getReader();let total=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw new VoiceError(413,'Ukuran audio terlalu besar.');}chunks.push(value);}}finally{reader.releaseLock();}
 if(!total)throw new VoiceError(400,'Audio kosong.');return Buffer.concat(chunks,total);
}
async function rpc(name:string,key:string,args:Record<string,unknown>){
 const r=await call('/rest/v1/rpc/'+name,key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)});
 if(!r.ok){const d=await r.json().catch(()=>null);throw new VoiceError(d?.code==='42501'?403:d?.code==='22023'?409:d?.code==='P0001'||d?.code==='54000'||r.status===429?429:503,d?.code==='42501'?'Percakapan tidak tersedia.':d?.code==='P0001'||d?.code==='54000'||r.status===429?'Batas pengiriman audio tercapai.':'Audio belum dapat diproses. Coba lagi.');}return r.json();
}

const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
// Never execute user-controlled command arguments. Restrict protocols, memory, output and time.
function ff(args:string[],input:Buffer,cap:number):Promise<Buffer>{
 return new Promise((resolve,reject)=>{
  if(!ffmpegPath){reject(new VoiceError(503,'Pemrosesan audio belum tersedia.'));return;}
  const child=spawn(ffmpegPath,['-hide_banner','-loglevel','error','-nostdin','-xerror','-max_alloc','33554432',...args],{stdio:['pipe','pipe','ignore'],env:{PATH:'/usr/bin:/bin',LANG:'C',NODE_ENV:'production'}});
  let total=0,finished=false;const chunks:Buffer[]=[];
  const timer=setTimeout(()=>stop(new VoiceError(415,'Audio tidak dapat diproses.')),8000);
  function stop(e:Error){if(finished)return;finished=true;clearTimeout(timer);child.kill('SIGKILL');reject(e);}
  child.on('error',()=>stop(new VoiceError(503,'Pemrosesan audio belum tersedia.')));
  child.stdin.on('error',()=>{});
  child.stdout.on('data',(b:Buffer)=>{total+=b.length;if(total>cap){stop(new VoiceError(413,'Durasi atau ukuran audio melebihi batas.'));return;}if(!finished)chunks.push(b);});
  child.on('close',code=>{if(finished)return;finished=true;clearTimeout(timer);if(code!==0||!total){reject(new VoiceError(415,'Audio tidak dapat dibaca.'));return;}resolve(Buffer.concat(chunks,total));});
  child.stdin.end(input);
 });
}
async function canonical(input:Buffer,mime:string){
 if(input.length<12||(mime==='audio/webm'&&!input.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])))||(mime==='audio/ogg'&&input.toString('ascii',0,4)!=='OggS')||(mime==='audio/mp4'&&input.toString('ascii',4,8)!=='ftyp'))throw new VoiceError(415,'Format audio tidak sesuai.');
 const pcm=await ff(['-protocol_whitelist','pipe','-codec_whitelist','opus,vorbis,aac','-threads','1','-f',formats[mime],'-i','pipe:0','-map','0:a:0','-vn','-sn','-dn','-ac','1','-ar','24000','-t','61','-f','s16le','pipe:1'],input,2928000);
 const ms=Math.ceil(pcm.length/48);
 if(pcm.length%2||ms<1||ms>59800)throw new VoiceError(413,'Durasi pesan suara maksimal 60 detik.');
 const data=await ff(['-protocol_whitelist','pipe','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-map','0:a:0','-map_metadata','-1','-c:a','aac','-b:a','32k','-fflags','+bitexact','-flags:a','+bitexact','-threads','1','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','pipe:1'],pcm,MAX_OUTPUT);
 if(data.length<12||data.toString('ascii',4,8)!=='ftyp')throw new VoiceError(415,'Audio tidak dapat diproses.');
 return {data,ms,sha:hash(data)};
}
async function stored(key:string,path:string){
 const r=await call('/storage/v1/object/authenticated/'+BUCKET+'/'+path,key);
 if(!r.ok){await r.body?.cancel();return null;}
 if(r.headers.get('content-type')?.split(';')[0]!=='audio/mp4'){await r.body?.cancel();throw new VoiceError(409,'Audio belum tersedia.');}
 const b=await bounded(r.body,MAX_OUTPUT);
 if(b.length<12||b.toString('ascii',4,8)!=='ftyp')throw new VoiceError(409,'Audio belum tersedia.');return b;
}
export async function POST(req:Request){
 try{
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||url.search)return fail(403,'Permintaan tidak diizinkan.');
  const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim(),pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  if(process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==TARGET||!secret?.startsWith('sb_secret_')||!pub?.startsWith('sb_publishable_'))return fail(503,'Layanan belum tersedia.');
  const thread=req.headers.get('x-cabuci-thread-id'),ack=req.headers.get('x-cabuci-ack-id'),voice=req.headers.get('x-cabuci-voice-id'),action=req.headers.get('x-cabuci-action');
  if(!uuid(thread)||!uuid(ack)||!uuid(voice)||!['upload','view'].includes(action??''))return fail(400,'Permintaan tidak valid.');
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
  const auth=await call('/auth/v1/user',pub,{headers:{Authorization:'Bearer '+session.access}});
  if(!auth.ok)return fail([400,401,403,404].includes(auth.status)?401:503,'Akun belum dapat diverifikasi.');
  const u=await auth.json();if(!uuid(u?.id)||u.id!==session.actor||!u.email_confirmed_at||u.is_anonymous===true)return fail(403,'Akun tidak dapat digunakan.');
  const common={p_actor_id:u.id,p_thread_id:thread,p_session_hash:session.sessionHash,p_ack_id:ack};

  const path=thread+'/'+voice+'.m4a';
  if(action==='view'){
   if(req.body!==null)return fail(400,'Permintaan tidak valid.');
   const args={...common,p_voice_id:voice};
   const meta=await rpc('cabuci_chat_voice_get_v137',secret,args);
   if(!meta||meta.voice_id!==voice||meta.object_path!==path||meta.mime_type!=='audio/mp4'||!int(meta.byte_size,MAX_OUTPUT)||!int(meta.duration_ms,60000)||typeof meta.content_sha256!=='string')return fail(404,'Audio tidak tersedia.');
   const bytes=await stored(secret,path);if(!bytes||bytes.length!==meta.byte_size||hash(bytes)!==meta.content_sha256)return fail(404,'Audio tidak tersedia.');
   const latest=await rpc('cabuci_chat_voice_get_v137',secret,args);
   if(!latest||latest.voice_id!==voice||latest.object_path!==path||latest.content_sha256!==meta.content_sha256||latest.byte_size!==bytes.length)return fail(403,'Audio tidak tersedia.');
   return new Response(Uint8Array.from(bytes),{headers:{...headers,'Content-Type':'audio/mp4','Content-Length':String(bytes.length)}});
  }
  const client=req.headers.get('x-cabuci-client-message-id'),mime=req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()??'';
  if(!uuid(client)||!Object.hasOwn(formats,mime))return fail(415,'Gunakan pesan suara yang didukung.');
  const len=req.headers.get('content-length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_INPUT))return fail(413,'Maksimum audio 1 MB.');
  const context=await rpc('cabuci_chat_sponsor_context_v135',secret,common);if(!context)return fail(403,'Percakapan tidak tersedia.');
  const audio=await canonical(await bounded(req.body,MAX_INPUT),mime);
  const ids={...common,p_voice_id:voice,p_client_message_id:client};
  const reserve=await rpc('cabuci_chat_voice_reserve_v137',secret,{...ids,p_mime_type:'audio/mp4',p_byte_size:audio.data.length,p_duration_ms:audio.ms,p_content_sha256:audio.sha});
  if(reserve?.ok!==true||reserve.voice_id!==voice)return fail(503,'Audio belum dapat diproses.');
  if(reserve.state==='attached'&&int(reserve.message_no,Number.MAX_SAFE_INTEGER)){cabuciScheduleChatPush(req,thread,reserve.message_no);return Response.json({ok:true,voice_id:voice,message_no:reserve.message_no},{headers});}
  if(!['reserved','expired'].includes(reserve.state)||reserve.object_path!==path||typeof reserve.expires_at!=='string')return fail(409,'Audio belum dapat diproses.');
  let existing=await stored(secret,path);
  const verifiedExistingBeforeUpload=existing!==null;
  if(!existing){
   if(reserve.state!=='reserved'||!Number.isFinite(Date.parse(reserve.expires_at))||Date.parse(reserve.expires_at)<=Date.now()+15000)return fail(409,'Waktu upload habis. Rekam ulang.');
   if(req.signal.aborted)return fail(409,'Upload dibatalkan.');
   await capacityStart('marketplace',BUCKET,path,audio.data.length);
   const confirmed=await confirmCabuciUpload(
    ()=>call('/storage/v1/object/'+BUCKET+'/'+path,secret,{method:'POST',headers:{'Content-Type':'audio/mp4','x-upsert':'false','Cache-Control':'0'},body:Uint8Array.from(audio.data)}),
    async ()=>{
     existing=await stored(secret,path);
     return existing!==null && existing.equals(audio.data);
    }
   );
   if(!confirmed)return fail(409,'Upload belum terkonfirmasi. Coba lagi dengan file yang sama.');
  }
  if(!existing||!existing.equals(audio.data)||hash(existing)!==audio.sha)return fail(409,'Upload belum selesai. Coba lagi.');
  await capacitySettle('marketplace',BUCKET,path,audio.data.length,verifiedExistingBeforeUpload);
  const done=await rpc('cabuci_chat_voice_finalize_v137',secret,{...ids,p_verified_sha256:hash(existing)});
  if(done?.ok!==true||done.state!=='attached'||done.voice_id!==voice||!int(done.message_no,Number.MAX_SAFE_INTEGER))return fail(503,'Audio belum terkirim. Coba lagi.');
  cabuciScheduleChatPush(req,thread,done.message_no);
  return Response.json({ok:true,voice_id:voice,message_no:done.message_no},{headers});
 }catch(e){if(e instanceof CapacityUploadError)return fail(e.status,e.message);if(e instanceof SessionError||e instanceof VoiceError)return fail(e.status,e instanceof VoiceError?e.message:'Silakan masuk kembali atau coba lagi.');return fail(503,'Audio belum dapat diproses. Coba lagi.');}
}
