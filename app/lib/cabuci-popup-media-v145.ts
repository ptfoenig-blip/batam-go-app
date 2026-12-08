import sharp from 'sharp';
import ffmpegPath from 'ffmpeg-static';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const exec=promisify(execFile);
export type PopupPlacement='opening'|'floating';
const mimes=['image/jpeg','image/png','image/webp','image/gif','video/mp4'] as const;
type Mime=typeof mimes[number];
export class PopupMediaError extends Error {constructor(message:string,public status=400){super(message);}}
function bad(message:string):never{throw new PopupMediaError(message);}
export function popupBase64(value:unknown,max=750000){
 if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||! /^[A-Za-z0-9+/]+={0,2}$/.test(value))bad('File media tidak valid atau terlalu besar.');
 const bytes=Buffer.from(value,'base64');if(bytes.length<12||bytes.length>max||bytes.toString('base64')!==value)bad('File media tidak valid atau terlalu besar.');return bytes;
}
async function poster(input:Buffer){
 for(const width of [320,240,160])for(const quality of [65,45]){
  const out=await sharp(input,{limitInputPixels:16000000}).rotate().resize({width,height:width,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality}).toBuffer();
  if(out.length<=40000)return out;
 }return bad('Poster media tidak dapat dibuat.');
}
async function video(bytes:Buffer,maxMs:number,maxDim:number){
 if(bytes.toString('ascii',4,8)!=='ftyp')bad('Gunakan MP4 H.264 standar.');
 if(!ffmpegPath)throw new PopupMediaError('Pemeriksa video belum tersedia di server.',503);
 const dir=await mkdtemp(join(tmpdir(),'cabuci-popup-'));
 try{
  const src=join(dir,'input.mp4'),out=join(dir,'poster.jpg');await writeFile(src,bytes,{flag:'wx'});
  const common=['-nostdin','-hide_banner','-v','info','-xerror','-max_alloc','67108864','-threads','1','-protocol_whitelist','file','-f','mov','-i',src];
  // Probe by opening the bounded local container, without network references or shell.
  let info:string;
  try{const r=await exec(ffmpegPath,[...common,'-map','0:v:0','-an','-sn','-dn','-t','0','-f','null','-'],{timeout:8000,maxBuffer:262144});info=r.stderr;}
  catch(e){const code=(e as NodeJS.ErrnoException).code;if(code==='ENOENT'||code==='EACCES')throw new PopupMediaError('Pemeriksa video belum tersedia di server.',503);return bad('Video tidak dapat dibaca. Gunakan MP4 H.264.');}
  const duration=info.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/),stream=info.split('\n').find(l=>l.includes('Video:'));
  const size=stream?.match(/\b(\d{2,5})x(\d{2,5})\b/);
  if(!duration||!stream||! /Video:\s*h264\b/.test(stream)||!size)bad('Video wajib MP4 H.264 dengan durasi valid.');
  const ms=Math.round((+duration[1]*3600+ +duration[2]*60+ +duration[3])*1000),w=+size[1],h=+size[2];
  if(ms<1||ms>maxMs||w<1||h<1||Math.max(w,h)>maxDim)bad(`Video maksimal ${maxMs/1000} detik dan ${maxDim} px.`);
  try{
   await exec(ffmpegPath,[...common,'-map','0:v:0','-an','-sn','-dn','-t',String(maxMs/1000+0.1),'-f','null','-'],{timeout:12000,maxBuffer:262144});
   await exec(ffmpegPath,[...common,'-map','0:v:0','-an','-sn','-dn','-frames:v','1','-vf','scale=320:320:force_original_aspect_ratio=decrease','-q:v','5','-threads','1',out],{timeout:8000,maxBuffer:262144});
  }catch{return bad('Video gagal didekode. Gunakan MP4 H.264 yang tidak rusak.');}
  return {duration:ms,poster:await poster(await readFile(out))};
 }finally{await rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
export async function validatePopupMedia(value:unknown,declared:unknown,placement:PopupPlacement){
 if(typeof declared!=='string'||!mimes.includes(declared as Mime))bad('Format media tidak didukung.');
 const mime=declared as Mime,opening=placement==='opening',maxDim=opening?1080:512,maxMs=opening?10000:5000;
 const bytes=popupBase64(value,opening?750000:200000);
 if(mime==='video/mp4'){
  const v=await video(bytes,maxMs,maxDim);return {bytes,mime,ext:'mp4',kind:'video',duration:v.duration,poster:v.poster};
 }
 const expected={'image/jpeg':'jpeg','image/png':'png','image/webp':'webp','image/gif':'gif'}[mime];
 try{
  const input=sharp(bytes,{animated:true,limitInputPixels:16000000,failOn:'error'}),meta=await input.metadata(),pages=meta.pages??1,height=meta.pageHeight??meta.height??0,width=meta.width??0;
  if(meta.format!==expected||width<1||height<1||Math.max(width,height)>maxDim||pages>240||width*height*pages>16000000)bad(`Format/resolusi media tidak valid. Maksimal ${maxDim} px.`);
  const animated=mime==='image/gif'||(mime==='image/webp'&&pages>1);
  if(!animated&&pages!==1)bad('Gunakan GIF atau Animated WebP untuk animasi.');
  const duration=animated?(meta.delay??[]).reduce((a,b)=>a+b,0):0;
  if(animated&&(!Number.isInteger(duration)||duration<1||duration>maxMs||(meta.delay??[]).length!==pages))bad(`Animasi maksimal ${maxMs/1000} detik.`);
  const cap=animated?(opening?500000:150000):(opening?150000:40000);
  if(bytes.length>cap)bad(`File melebihi batas ${Math.floor(cap/1000)} KB.`);
  await input.raw().toBuffer(); // decode every frame; pixel budget above limits memory.
  const kind=animated?(mime==='image/gif'?'gif':'animated_webp'):'image';
  return {bytes,mime,kind,ext:expected==='jpeg'?'jpg':expected,duration,poster:animated?await poster(bytes):null};
 }catch(e){if(e instanceof PopupMediaError)throw e;return bad('Media gambar rusak atau tidak dapat didekode.');}
}
