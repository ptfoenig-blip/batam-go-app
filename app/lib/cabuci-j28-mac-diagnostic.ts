
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';

const host='https://batam-go-app-git-mobile-batam-go.vercel.app';
const project='https://fctgkpsdixykwctepgnv.supabase.co';
const tokenHash='5282d24e608ae84e552f1a4bf33204edb6e31c3cb5e3b5f342ce582b90a93614';
const nonce='f84b96d13c4b17f4c1e3a7e2442dc73f8ed47ade2095d103b119ccc2a7be8bb2';
const expires=Date.parse('2026-12-22T15:46:22.334Z');

function result(status:number,code:string){
  return Response.json(
    {ok:status===200,code},
    {status,headers:{
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff'
    }}
  );
}

export async function runMacDiagnostic(req:Request){
  try{
    const env=process.env;

    if(env.VERCEL_ENV!=='preview' ||
       env.VERCEL_GIT_COMMIT_REF!=='mobile' ||
       new URL(req.url).origin!==host ||
       req.method!=='POST')
      return result(404,'NOT_AVAILABLE');

    const token=req.headers.get('x-cabuci-diagnostic-token');

    if(!token || !/^[0-9a-f]{64}$/.test(token))
      return result(403,'DENIED');

    const digest=createHash('sha256')
      .update(token,'utf8').digest();

    if(!timingSafeEqual(
      digest,Buffer.from(tokenHash,'hex')
    ))return result(403,'DENIED');

    if(Date.now()>=expires)
      return result(410,'CHALLENGE_EXPIRED');

    const rawProject=env.CABUCI_SELLER_SUPABASE_URL?.trim()??'';
    const normalizedProject=rawProject.endsWith('/')
      ? rawProject.slice(0,-1)
      : rawProject;

    if(normalizedProject!==project)
      return result(503,'CONFIG_INVALID');

    const dbKey=env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
    const macKey=env.CABUCI_J28_PREVIEW_MAC_KEY?.trim();

    if(!dbKey?.startsWith('sb_secret_') ||
       !macKey || !/^[0-9a-f]{64}$/.test(macKey))
      return result(503,'CONFIG_INVALID');

    const proof=createHmac('sha256',macKey)
      .update('CABUCI_J28_C5G_MAC_CHALLENGE\n'+nonce,'utf8')
      .digest('hex');

    const response=await fetch(
      project+'/rest/v1/rpc/cabuci_j28_mac_challenge_c5g',
      {
        method:'POST',
        cache:'no-store',
        redirect:'error',
        signal:AbortSignal.timeout(5000),
        headers:{
          apikey:dbKey,
          'Content-Type':'application/json',
          Accept:'application/json'
        },
        body:JSON.stringify({
          p_scope:'preview',
          p_nonce:nonce,
          p_proof:proof
        })
      }
    );

    if(!response.ok)
      return result(502,'DATABASE_REJECTED');

    const data=await response.json();

    if(data.ok===true &&
       data.status==='MATCH' &&
       data.challenge_consumed===true &&
       data.payment_created===false &&
       data.promotion_activated===false)
      return result(200,'MATCH');

    if(data.status==='MISMATCH' &&
       data.challenge_consumed===true)
      return result(409,'MISMATCH');

    return result(409,'CHALLENGE_REJECTED');

  }catch{
    return result(503,'DIAGNOSTIC_FAILED');
  }
}
