import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-mobile-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const PILOT='30bead5a-3dcc-42e7-9b5e-1352f257cf27';
const reply=(v:object,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'}});
const fail=(code:string,status:number)=>reply({ok:false,code},status);
export async function GET(){
  return Response.json({ok:false,code:"seller_promotion_disabled",error:"Promosi berbayar penjual dinonaktifkan."},{status:403,headers:{"Cache-Control":"no-store"}});
}
async function archived_GET(req:Request){
 const url=new URL(req.url);
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='mobile'||url.origin!==ORIGIN)return fail('scope_forbidden',404);
 const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
 if((origin&&origin!==ORIGIN)||(site&&site!=='same-origin'&&site!=='none'))return fail('request_forbidden',403);
 try{
  const session=await resolvePersistentSession(req);
  if(!session||typeof session.actor!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.actor))return fail('login_required',401);
  if(url.searchParams.getAll('listing_id').length!==1||Array.from(url.searchParams.keys()).some(k=>k!=='listing_id'))return fail('invalid_parameter',400);
  if(url.searchParams.get('listing_id')!==PILOT)return fail('not_eligible',404);
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key?.startsWith('sb_secret_')||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail('service_unavailable',503);
  const res=await fetch(DB+'/rest/v1/rpc/cabuci_seller_entitlement_preview_v1521d2',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview',p_actor_id:session.actor,p_listing_id:PILOT}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!res.ok)return fail('service_unavailable',503);
  const d=await res.json();
  if(d?.ok!==true)return fail('not_eligible',404);
  if(d.promotion_activated!==false||d.public_ranking_enabled!==false)return fail('service_unavailable',503);
  const common={ok:true,scope:'preview',authenticated:true,listing_id:PILOT,promotion_activated:false,public_ranking_enabled:false,sandbox_entitlement_only:true};
  if(d.entitlement_present===false&&d.rank_level===0)return reply({...common,entitlement_present:false,rank_level:0,badge:null});
  if(d.entitlement_present!==true||d.scope!=='preview'||d.listing_id!==PILOT||d.sandbox_entitlement_only!==true||d.sandbox_projection_only!==true||d.refund_state_verified!==false||d.payment_authorized!==false||d.plan!=='daily'||d.price_idr!==5000||![0,1].includes(d.rank_level))return fail('service_unavailable',503);
  const a=Date.parse(d.as_of),s=Date.parse(d.starts_at),e=Date.parse(d.ends_at);
  if(![a,s,e].every(Number.isFinite)||e-s!==86400000||(d.rank_level===1&&(a<s||a>=e||d.badge!=='SUNDUL')))return fail('service_unavailable',503);
  return reply({...common,entitlement_present:true,plan:'daily',rank_level:d.rank_level,badge:d.rank_level===1?'SUNDUL':null,starts_at:d.starts_at,ends_at:d.ends_at,as_of:d.as_of,refund_state_verified:false});
 }catch(e){if(e instanceof SessionError)return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status);return fail('service_unavailable',503);}
}
