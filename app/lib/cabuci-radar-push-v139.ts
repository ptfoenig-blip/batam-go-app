// CABUCI V13.9: Radar delivery, separate from chat.
import {cabuciFcmAccessToken,invalidateCabuciFcmAccessToken} from './cabuci-fcm-oauth-v138';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const PROJECT='cabuci-202627';
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const enabled=()=>process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')===DB;
async function rpc(name:string,args:object){
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();if(!enabled()||!key)throw Error('configuration');
 const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!r.ok){await r.body?.cancel();throw Error('rpc');}return await r.json();
}
type Outcome='accepted'|'retry'|'permanent_failure'|'cancelled';
async function dispatch(jobId:string,lease:string){
 const args={p_scope:'preview',p_job_id:jobId,p_lease_token:lease};let outcome:Outcome='retry';
 try{
  // Get OAuth before checking the lease so the recipient check stays close to provider send.
  const access=await cabuciFcmAccessToken();const d=await rpc('cabuci_radar_push_authorize_v139',args);
  if(d?.ok!==true)return; // revoked or expired lease; DB already cancels ineligible jobs.
  const token=d?.subscription?.token;
  if(d.kind!=='radar'||d.provider!=='web_fcm'||d.notification_id!==jobId||typeof token!=='string'||token.length<20||token.length>4096||!/^[A-Za-z0-9_:.~-]+$/.test(token))outcome='permanent_failure';
  else{
   const r=await fetch('https://fcm.googleapis.com/v1/projects/'+PROJECT+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({message:{token,data:{kind:'cabuci_radar',notification_id:jobId},notification:{title:'CABUCI Radar',body:'Ada barang baru yang sesuai dengan Radar kamu.'},webpush:{headers:{TTL:'60',Urgency:'high'},notification:{tag:'cabuci-radar-'+jobId,renotify:false},fcm_options:{link:ORIGIN+'/'}}}}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
   if(r.status===401)invalidateCabuciFcmAccessToken(access);
   const data=await r.json().catch(()=>null);
   if(r.ok&&typeof data?.name==='string')outcome='accepted';
   else if(Array.isArray(data?.error?.details)&&data.error.details.some((x:unknown)=>!!x&&typeof x==='object'&&'errorCode' in x&&x.errorCode==='UNREGISTERED'))outcome='permanent_failure';
   else if(r.status===400)outcome='permanent_failure';
  }
 }catch{outcome='retry';}
 try{const result=await rpc('cabuci_radar_push_finish_v139',{...args,p_outcome:outcome});if(result?.ok!==true)console.warn('CABUCI Radar completion unavailable');}
 catch{console.warn('CABUCI Radar completion unavailable');}
}
export async function cabuciRecoverRadarPush():Promise<number>{
 if(!enabled())throw Error('configuration');
 const result=await rpc('cabuci_radar_push_claim_v139',{p_scope:'preview',p_limit:5});
 if(result?.ok!==true||!Array.isArray(result.jobs)||result.jobs.length>5)throw Error('claim');
 await Promise.all(result.jobs.map(async (j:{job_id?:unknown;lease_token?:unknown})=>{if(uuid(j?.job_id)&&uuid(j?.lease_token))await dispatch(j.job_id,j.lease_token);}));
 return result.jobs.length;
}
