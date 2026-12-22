import {runMacDiagnostic} from '../../lib/cabuci-j28-mac-diagnostic';
import {handleJ28} from '../../lib/cabuci-qris-webhook-j28r4';
export const runtime='nodejs';
export const maxDuration=60;

const reply=(status:number)=>Response.json(
  {ok:status===200},
  {status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}
);

export async function POST(req:Request){
  const env=process.env;
  const host='https://batam-go-app-git-mobile-batam-go.vercel.app';

  if(env.VERCEL_ENV!=='preview' ||
     env.VERCEL_GIT_COMMIT_REF!=='mobile' ||
     new URL(req.url).origin!==host)return reply(404);

  const key=env.CABUCI_MIDTRANS_SERVER_KEY?.trim();
  const secret=env.CABUCI_MIDTRANS_SIGNATURE_SECRET_KEY?.trim();

  if(env.CABUCI_QRIS_SANDBOX!=='true' ||
     !key?.startsWith('SB-Mid-server-') ||
     !secret)return reply(503);

  if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
    return reply(415);

  if(Number(req.headers.get('content-length'))>16384)
    return reply(413);

  const reader=req.body?.getReader();
  if(!reader)return reply(400);

  let bytes=0,raw='';
  const decoder=new TextDecoder('utf-8',{fatal:true});

  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>16384)return reply(413);
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
  }catch{return reply(400);}
  finally{
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }

  let body:unknown;
  try{body=JSON.parse(raw);}
  catch{return reply(400);}

  if(req.headers.has('x-cabuci-diagnostic-token'))
    return runMacDiagnostic(req);

  return reply(await handleJ28(req,body,{key,secret}));
}