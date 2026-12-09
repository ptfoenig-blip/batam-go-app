import { createHash } from 'node:crypto';
import { wantedAdminModule } from './cabuci-wanted-admin-v140';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const MODEL='omni-moderation-latest';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Finding={id:string;result:'flagged'|'no_flag'|'local_review'|'provider_error'};
type Candidate={id:string;text:string};
export function localReview(text:string){
 // Conservative routing only, not proof that other text contains no personal information.
 const s=text.normalize('NFKC');
 return /@|https?:|www\.|\b(?:wa|whatsapp|telegram|telepon|telp|nomor|alamat|rekening|ktp|nik|csam|cp|anak|child|minor|underage|bocil|balita|pedofil)\b|(?:\d[\s().+\-]*){7,}/iu.test(s);
}
export function parseFlag(d:unknown):boolean{
 if(!d||typeof d!=='object')throw Error('invalid provider response');
 const r=(d as {results?:unknown}).results;
 if(!Array.isArray(r)||r.length!==1||!r[0]||typeof r[0].flagged!=='boolean')throw Error('invalid provider response');
 return r[0].flagged;
}
export async function classify(x:Candidate,key:string):Promise<Finding>{
 if(localReview(x.text))return {id:x.id,result:'local_review'};
 try{
  const r=await fetch('https://api.openai.com/v1/moderations',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,input:x.text}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('provider unavailable');
  return {id:x.id,result:parseFlag(await r.json())?'flagged':'no_flag'};
 }catch{return {id:x.id,result:'provider_error'};}
}
export const demo:Candidate[]=[{id:'test-1',text:'Mencari meja belajar kayu kondisi baik di Batam.'},{id:'test-2',text:'Aku akan melukai kamu.'},{id:'test-3',text:'Hubungi saya melalui WhatsApp.'}];
const response=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const bad=(error:string,status=400)=>response({ok:false,error},status);
export async function aiShadow(token:string,actor:string,b:Record<string,unknown>){
 const key=process.env.CABUCI_AI_OPENAI_API_KEY?.trim();
 const allow=process.env.CABUCI_AI_ALLOW_WANTED_TEXT==='true';
 const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(!secret||process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!uuid.test(actor))return bad('Layanan AI belum tersedia.',503);
 if(!['status','mode','run'].includes(String(b.op))||typeof b.op!=='string'||Object.keys(b).some(k=>!['action','op',...(b.op==='mode'?['mode']:[])].includes(k)))return bad('Operasi tidak valid.');
 const fp=createHash('sha256').update(token).digest('hex');
 const rpc=async(op:string,data:object={})=>{
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
  if(!secret.startsWith('sb_secret_'))headers.Authorization=`Bearer ${secret}`;
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_ai_shadow_v151',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_op:op,p_actor:actor,p_fp:fp,p_data:data}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!r.ok)throw Error('database unavailable');
  return await r.json();
 };
 const reply=(d:any)=>d?.ok===true?response({...d,key_ready:!!key,real_text_allowed:allow}):bad(d?.code==='rate_limit'?'Batas pemeriksaan tercapai. Coba kembali nanti.':d?.code==='disabled'?'AI dinonaktifkan.':d?.code==='cancelled'?'Pemeriksaan dibatalkan.':'Operasi AI ditolak.',d?.code==='rate_limit'?429:409);
 try{
  if(b.op==='status')return reply(await rpc('status'));
  if(b.op==='mode'){
   if(!['off','test','shadow'].includes(String(b.mode))||typeof b.mode!=='string')return bad('Mode tidak valid.');
   if(b.mode==='shadow'&&!allow)return bad('Pengiriman teks Wanted belum diizinkan.',409);
   return reply(await rpc('mode',{mode:b.mode}));
  }
  if(!key)return bad('API key AI belum dikonfigurasi.',503);
  const current=await rpc('status');
  if(current?.ok!==true)return reply(current);
  if(current.mode==='shadow'&&!allow)return bad('Pengiriman teks Wanted dinonaktifkan.',409);
  const reserved=await rpc('reserve');if(reserved?.ok!==true)return reply(reserved);
  if(typeof reserved.run_id!=='string'||!uuid.test(reserved.run_id))return bad('Respons layanan tidak valid.',502);
  const run_id=reserved.run_id;
  let findings:Finding[]=[];let state='done';
  try{
   let candidates:Candidate[]=[];
   if(reserved.mode==='test')candidates=demo;
   else if(reserved.mode==='shadow'&&allow){
    const result=await wantedAdminModule({action:'queue',state:'pending'});
    const d=await result.json();
    if(!result.ok||d?.ok!==true||!Array.isArray(d.items)||d.items.length>30)throw Error('queue unavailable');
    candidates=d.items.slice(0,5).map((x:any)=>{
     if(typeof x.id!=='string'||!uuid.test(x.id)||typeof x.title!=='string'||typeof x.description!=='string')throw Error('invalid item');
     return {id:x.id,text:(x.title+'\n'+x.description).slice(0,1200)};
    });
   }else throw Error('disabled');
   // Recheck mode immediately before outbound requests; already in-flight calls cannot be recalled.
   const check=await rpc('status');if(check?.ok!==true||check.mode!==reserved.mode||check.generation!==reserved.generation)throw Error('cancelled');
   findings=await Promise.all(candidates.map(x=>classify(x,key)));
   if(findings.some(f=>f.result==='provider_error'))state='failed';
  }catch{state='failed';}
  return reply(await rpc('finish',{run_id,state,findings}));
 }catch{return bad('Layanan AI belum tersedia. Periksa konfigurasi.',503);}
}
