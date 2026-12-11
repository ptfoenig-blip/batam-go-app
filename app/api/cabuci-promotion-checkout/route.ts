import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const DB = 'https://fctgkpsdixykwctepgnv.supabase.co';
const PILOT = '30bead5a-3dcc-42e7-9b5e-1352f257cf27';
const prices: Record<string, number> = { daily: 5000, weekly: 35000, monthly: 125000 };
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const planOK = (v: unknown): v is string => typeof v === 'string' && Object.prototype.hasOwnProperty.call(prices,v);
function reply(data: object, status=200) {
 return Response.json(data,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
}
const fail = (code: string,status: number) => reply({ok:false,code,checkout_enabled:false,payment_authorized:false},status);
export async function POST(req: Request) {
 const url=new URL(req.url);
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN) return fail('scope_forbidden',404);
 const site=req.headers.get('sec-fetch-site');
 if(req.headers.get('origin')!==ORIGIN||(site&&site!=='same-origin')) return fail('request_forbidden',403);
 if(url.search||req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return fail('invalid_request',400);
 try {
  const session=await resolvePersistentSession(req);
  if(!session||!uuid(session.actor)) return fail('login_required',401);
  if(!req.body) return fail('invalid_request',400);
  const reader=req.body.getReader(); const decoder=new TextDecoder('utf-8',{fatal:true}); let raw='',size=0;
  try {while(true){const {done,value}=await reader.read(); if(done)break; size+=value.byteLength;if(size>2048){await reader.cancel();return fail('invalid_request',400);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return fail('invalid_request',400);}finally{reader.releaseLock();}
  let body;try{body=JSON.parse(raw);}catch{return fail('invalid_request',400);}
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='listing_id,nonce,plan'||!uuid(body.listing_id)||!uuid(body.nonce)||!planOK(body.plan))return fail('invalid_request',400);
  if(body.listing_id!==PILOT)return fail('pilot_listing_only',403);
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key?.startsWith('sb_secret_')||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail('service_unavailable',503);
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_seller_checkout_reserve_v1521c1',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview',p_actor_id:session.actor,p_listing_id:body.listing_id,p_plan:body.plan,p_nonce:body.nonce}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return fail('service_unavailable',503);
  const v=await r.json();
  if(v?.ok===false){
   const code=typeof v.code==='string'?v.code:'';
   if(['nonce_conflict','active_reservation_exists','reservation_expired'].includes(code))return fail(code,409);
   if(code==='daily_limit')return fail(code,429);
   if(['invalid_request','invalid_plan'].includes(code))return fail(code,400);
   if(['scope_forbidden','not_eligible','pilot_listing_only','unregistered_scope','insufficient_remaining_life'].includes(code))return fail(code,403);
   return fail('service_unavailable',503);
  }
  if(v?.ok!==true||v.scope!=='preview'||v.listing_id!==PILOT||v.plan!==body.plan||v.price_idr!==prices[body.plan]||!uuid(v.reservation_id)||typeof v.created!=='boolean'||typeof v.expires_at!=='string'||!Number.isFinite(Date.parse(v.expires_at))||v.checkout_enabled!==false||v.payment_authorized!==false||v.live_payment!==false)return fail('service_unavailable',503);
  return reply({ok:true,scope:'preview',authenticated:true,created:v.created,reservation_id:v.reservation_id,listing_id:PILOT,plan:v.plan,price_idr:v.price_idr,expires_at:v.expires_at,checkout_enabled:false,payment_authorized:false,live_payment:false});
 }catch(e){if(e instanceof SessionError)return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status===401?401:e.status===403?403:503);return fail('service_unavailable',503);}
}
