import { classify, demo } from '../../lib/cabuci-ai-shadow-v151';
import { wantedAdminModule } from '../../lib/cabuci-wanted-admin-v140';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const response=(ok:boolean,status=200)=>Response.json({ok},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return response(false,404);
 const key=process.env.CABUCI_AI_OPENAI_API_KEY?.trim();
 const allow=process.env.CABUCI_AI_ALLOW_WANTED_TEXT==='true';
 const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(!key||!secret||process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return response(false,503);
 let ticket:string;
 try{if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return response(false,415);const raw=await req.text();if(raw.length>256)return response(false,400);const b=JSON.parse(raw);if(!b||typeof b!=='object'||Object.keys(b).length!==1||typeof b.ticket!=='string'||!uuid.test(b.ticket))return response(false,400);ticket=b.ticket;}catch{return response(false,400);}
 const rpc=async(op:string,data:object={})=>{
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
  if(!secret.startsWith('sb_secret_'))headers.Authorization=`Bearer ${secret}`;
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_ai_worker_v151',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_op:op,p_ticket:ticket,p_data:data}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!r.ok)throw Error('database unavailable');return await r.json();
 };
 try{
  const reserved=await rpc('reserve');if(reserved?.ok!==true)return response(false,403);
  let findings:Awaited<ReturnType<typeof classify>>[]=[];let state='done';
  try{
   let candidates:{id:string;text:string}[]=[];
   if(reserved.mode==='test')candidates=demo;
   else if(reserved.mode==='shadow'&&allow){
    const result=await wantedAdminModule({action:'queue',state:'pending'});const d=await result.json();
    if(!result.ok||d?.ok!==true||!Array.isArray(d.items)||d.items.length>30||!Array.isArray(reserved.seen))throw Error('queue unavailable');
    const seen=new Set(reserved.seen);
    candidates=d.items.filter((x:any)=>!seen.has(x.id)).slice(0,5).map((x:any)=>{
     if(typeof x.id!=='string'||!uuid.test(x.id)||typeof x.title!=='string'||typeof x.description!=='string')throw Error('invalid item');
     return {id:x.id,text:(x.title+'\n'+x.description).slice(0,1200)};
    });
   }else throw Error('disabled');
   const check=await rpc('check');if(check?.ok!==true||check.mode!==reserved.mode)throw Error('cancelled');
   findings=await Promise.all(candidates.map(x=>classify(x,key)));
   if(findings.some(f=>f.result==='provider_error'))state='failed';
  }catch{state='failed';}
  const finished=await rpc('finish',{state,findings});
  return response(finished?.ok===true&&state==='done',finished?.ok!==true?409:state==='done'?200:503);
 }catch{return response(false,503);}
}
