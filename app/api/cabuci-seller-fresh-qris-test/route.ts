import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app', DB='https://fctgkpsdixykwctepgnv.supabase.co', BASE='https://api.sandbox.midtrans.com', MERCHANT='M416068788', PILOT='30bead5a-3dcc-42e7-9b5e-1352f257cf27';
const prices:Record<string,number>={daily:5000,weekly:35000,monthly:125000};
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function reply(data:object,status=200){return Response.json({...data,scope:'preview',checkout_enabled:false,payment_authorized:false,live_payment:false,promotion_activated:false},{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});}
const fail=(code:string,status:number)=>reply({ok:false,code},status);
export async function POST(req:Request){
 const url=new URL(req.url);
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail('scope_forbidden',404);
 const site=req.headers.get('sec-fetch-site');
 if(req.headers.get('origin')!==ORIGIN||(site&&site!=='same-origin'))return fail('request_forbidden',403);
 if(url.search||req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return fail('invalid_request',400);
 try{
  const session=await resolvePersistentSession(req);if(!session||!uuid(session.actor))return fail('login_required',401);
  if(!req.body)return fail('invalid_request',400);
  const reader=req.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});let raw='',size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return fail('invalid_request',400);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return fail('invalid_request',400);}finally{reader.releaseLock();}
  let b;try{b=JSON.parse(raw);}catch{return fail('invalid_request',400);}
  if(!b||typeof b!=='object'||Array.isArray(b))return fail('invalid_request',400);
  if(Object.keys(b).join(',')!=='operation'||b.operation!=='prepare')return fail('invalid_request',400);
  const dbkey=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim(), key=process.env.CABUCI_MIDTRANS_SANDBOX_SERVER_KEY?.trim();
  if(!dbkey?.startsWith('sb_secret_')||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||process.env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID!==MERCHANT||!key?.startsWith('SB-Mid-server-')||key.length<=14||key.length>512||/[^\x21-\x7e]|:/.test(key))return fail('sandbox_config_unavailable',503);
  async function rpc(name:string,args:object){const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:dbkey!,'Content-Type':'application/json'},body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('database_unavailable');return await r.json();}
  const args={p_scope:'preview',p_actor_id:session.actor};
  const q=await rpc('cabuci_seller_fresh_qris_prepare_v1521c7',args);
  if(q?.ok!==true)return fail('fresh_prepare_rejected',409);
  if(typeof q.created!=='boolean')return fail('database_response_invalid',503);
  const dispatch=q.created===true;
  if(q.scope!=='preview'||q.listing_id!==PILOT||!uuid(q.reservation_id)||q.provider_order_id!=='CABUCI-SELLER-'+q.reservation_id.replace(/-/g,'')||typeof q.plan!=='string'||!Object.prototype.hasOwnProperty.call(prices,q.plan)||q.price_idr!==prices[q.plan]||q.checkout_enabled!==false||q.payment_authorized!==false||q.live_payment!==false||typeof q.expires_at!=='string'||!Number.isFinite(Date.parse(q.expires_at)))return fail('database_response_invalid',503);
  if(q.plan!=='daily'||q.price_idr!==5000)return fail('pilot_order_mismatch',409);
  // Never send a charge after the quote has expired. Preserve the claim for investigation.
  if(dispatch&&Date.parse(q.expires_at)<=Date.now())return fail('reconciliation_required',409);
  const path=dispatch?'/v2/charge':'/v2/'+encodeURIComponent(q.provider_order_id)+'/status';
  let d;
  try{const r=await fetch(BASE+path,{method:dispatch?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),Accept:'application/json',...(dispatch?{'Content-Type':'application/json'}:{})},...(dispatch?{body:JSON.stringify({payment_type:'qris',transaction_details:{order_id:q.provider_order_id,gross_amount:q.price_idr},qris:{acquirer:'gopay'}})}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)return fail('reconciliation_required',502);d=await r.json();}catch{return fail('reconciliation_required',502);}
  if(!d||typeof d!=='object'||d.order_id!==q.provider_order_id||d.merchant_id!==MERCHANT||d.currency!=='IDR'||d.payment_type!=='qris'||!uuid(d.transaction_id)||! /^\d{1,9}(?:\.00)?$/.test(String(d.gross_amount))||Number(d.gross_amount)!==q.price_idr||!['pending','settlement','expire','cancel','deny','refund','partial_refund'].includes(d.transaction_status))return fail('reconciliation_required',502);
  if(dispatch&&(String(d.status_code)!=='201'||d.transaction_status!=='pending'))return fail('reconciliation_required',502);
  if(d.transaction_status==='settlement'&&(String(d.status_code)!=='200'||d.fraud_status!=='accept'))return fail('reconciliation_required',502);
  // Bind the verified transaction before displaying the QR. Never call the settlement RPC here.
  if(q.bound_transaction_id!==null&&(!uuid(q.bound_transaction_id)||q.bound_transaction_id!==d.transaction_id))return fail('transaction_mismatch',503);
  if(['pending','settlement'].includes(d.transaction_status)){
   const obs=await rpc('cabuci_seller_qris_observe_v1521c5c',{...args,p_provider_order_id:d.order_id,p_transaction_id:d.transaction_id,p_amount_idr:Number(d.gross_amount),p_currency:d.currency,p_merchant_id:d.merchant_id,p_payment_type:d.payment_type,p_status:d.transaction_status,p_retire:false});
   if(obs?.ok!==true||obs.scope!=='preview'||obs.reservation_id!==q.reservation_id||obs.transaction_id!==d.transaction_id||obs.retired!==false||obs.payment_authorized!==false)return fail('observation_failed',503);
  }
  return reply({ok:true,authenticated:true,created:dispatch,provider_method:dispatch?'charge':'status',reservation_id:q.reservation_id,listing_id:PILOT,provider_order_id:q.provider_order_id,plan:'daily',price_idr:5000,transaction_id:d.transaction_id,provider_state:d.transaction_status,qr_image_url:d.transaction_status==='pending'?BASE+'/v2/qris/'+encodeURIComponent(d.transaction_id)+'/qr-code':null,settlement_rpc_called:false});
 }catch(e){if(e instanceof SessionError)return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status===401?401:e.status===403?403:503);return fail('service_unavailable',503);}
}
