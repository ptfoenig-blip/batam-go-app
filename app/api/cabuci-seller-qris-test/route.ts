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
  const keys=Object.keys(b).sort().join(',');
  const generate=b.operation==='generate'&&keys==='operation,reservation_id'&&uuid(b.reservation_id);
  const lookup=b.operation==='status'&&keys==='operation';
  const retire=b.operation==='retire_expired'&&keys==='operation';
  if(!generate&&!lookup&&!retire)return fail('invalid_request',400);
  const dbkey=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim(), key=process.env.CABUCI_MIDTRANS_SANDBOX_SERVER_KEY?.trim();
  if(!dbkey?.startsWith('sb_secret_')||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||process.env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID!==MERCHANT||!key?.startsWith('SB-Mid-server-')||key.length<=14||key.length>512||/[^\x21-\x7e]|:/.test(key))return fail('sandbox_config_unavailable',503);
  async function rpc(name:string,args:object){const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:dbkey!,'Content-Type':'application/json'},body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('database_unavailable');return await r.json();}
  const args={p_scope:'preview',p_actor_id:session.actor};
  // Preflight lookup before *any* prepare. This also verifies the recovery migration.
  let q=await rpc('cabuci_seller_qris_lookup_v1521c4b',args);let dispatch=false;
  if(q?.ok!==true){
   if(q?.code!=='no_prepared_order')return fail('not_eligible',403);
   if(!generate)return fail('no_prepared_order',404);
   q=await rpc('cabuci_seller_qris_prepare_v1521c4a',{...args,p_reservation_id:b.reservation_id});
   if(q?.ok!==true){if(['reservation_expired','quote_changed','existing_order_requires_reconciliation','replacement_limit','pilot_daily_only'].includes(q?.code))return fail(q.code,409);return fail('not_eligible',403);}
   if(typeof q.created!=='boolean')return fail('database_response_invalid',503);
   // prepare is a durable single-dispatch claim. ONLY its creator may POST charge.
   dispatch=q.created===true;
  }else if(generate&&q.reservation_id!==b.reservation_id){return fail('existing_order_requires_reconciliation',409);}
  if(q.scope!=='preview'||q.listing_id!==PILOT||!uuid(q.reservation_id)||q.provider_order_id!=='CABUCI-SELLER-'+q.reservation_id.replace(/-/g,'')||typeof q.plan!=='string'||!Object.prototype.hasOwnProperty.call(prices,q.plan)||q.price_idr!==prices[q.plan]||q.checkout_enabled!==false||q.payment_authorized!==false||q.live_payment!==false||typeof q.expires_at!=='string'||!Number.isFinite(Date.parse(q.expires_at)))return fail('database_response_invalid',503);
  if(q.plan!=='daily'||q.price_idr!==5000)return fail('pilot_order_mismatch',409);
  if(retire&&q.reservation_id!=='44ba5873-f41e-4221-836c-89165dbc6673')return fail('replacement_limit',409);
  // Never send a charge after the quote has expired. Preserve the claim for investigation.
  if(dispatch&&Date.parse(q.expires_at)<=Date.now())return fail('reconciliation_required',409);
  const path=dispatch?'/v2/charge':'/v2/'+encodeURIComponent(q.provider_order_id)+'/status';
  let d;
  try{const r=await fetch(BASE+path,{method:dispatch?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),Accept:'application/json',...(dispatch?{'Content-Type':'application/json'}:{})},...(dispatch?{body:JSON.stringify({payment_type:'qris',transaction_details:{order_id:q.provider_order_id,gross_amount:q.price_idr},qris:{acquirer:'gopay'}})}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)return fail('reconciliation_required',502);d=await r.json();}catch{return fail('reconciliation_required',502);}
  if(!d||typeof d!=='object'||d.order_id!==q.provider_order_id||d.merchant_id!==MERCHANT||d.currency!=='IDR'||d.payment_type!=='qris'||!uuid(d.transaction_id)||! /^\d{1,9}(?:\.00)?$/.test(String(d.gross_amount))||Number(d.gross_amount)!==q.price_idr||!['pending','settlement','expire','cancel','deny','refund','partial_refund'].includes(d.transaction_status))return fail('reconciliation_required',502);
  if(dispatch&&(String(d.status_code)!=='201'||d.transaction_status!=='pending'))return fail('reconciliation_required',502);
  if(d.transaction_status==='settlement'&&(String(d.status_code)!=='200'||d.fraud_status!=='accept'))return fail('reconciliation_required',502);
  let evidence: {recorded:boolean;observed_at:string}|null=null;
  if(retire||['pending','settlement'].includes(d.transaction_status)){
   if(retire&&d.transaction_status!=='expire')return fail('replacement_forbidden',409);
   const b=await rpc('cabuci_seller_qris_observe_v1521c5c',{...args,p_provider_order_id:d.order_id,p_transaction_id:d.transaction_id,p_amount_idr:Number(d.gross_amount),p_currency:d.currency,p_merchant_id:d.merchant_id,p_payment_type:d.payment_type,p_status:d.transaction_status,p_retire:retire});
   if(b?.ok!==true||b.scope!=='preview'||b.reservation_id!==q.reservation_id||b.transaction_id!==d.transaction_id||b.retired!==retire||b.payment_authorized!==false)return fail('observation_failed',503);
   if(retire)return reply({ok:true,retired:true,provider_order_id:d.order_id,transaction_id:d.transaction_id,provider_state:'expire'});
  }
  if(d.transaction_status==='settlement'){
   const e=await rpc('cabuci_seller_qris_observe_settlement_v1521c5a',{...args,p_provider_order_id:d.order_id,p_transaction_id:d.transaction_id,p_amount_idr:Number(d.gross_amount),p_currency:d.currency,p_merchant_id:d.merchant_id,p_payment_type:d.payment_type,p_status:d.transaction_status,p_status_code:String(d.status_code),p_fraud_status:d.fraud_status});
   if(e?.ok!==true||e.scope!=='preview'||e.reservation_id!==q.reservation_id||e.provider_order_id!==q.provider_order_id||e.transaction_id!==d.transaction_id||e.price_idr!==q.price_idr||typeof e.recorded!=='boolean'||typeof e.observed_at!=='string'||!Number.isFinite(Date.parse(e.observed_at))||e.promotion_activated!==false||e.payment_authorized!==false||e.live_payment!==false)return fail('settlement_recording_failed',503);
   evidence={recorded:e.recorded,observed_at:e.observed_at};
  }
  return reply({settlement_evidence:evidence,ok:true,authenticated:true,created:dispatch,provider_method:dispatch?'charge':'status',reservation_id:q.reservation_id,listing_id:PILOT,provider_order_id:q.provider_order_id,plan:q.plan,price_idr:q.price_idr,transaction_id:d.transaction_id,provider_state:d.transaction_status,qr_image_url:d.transaction_status==='pending'?BASE+'/v2/qris/'+encodeURIComponent(d.transaction_id)+'/qr-code':null});
 }catch(e){if(e instanceof SessionError)return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status===401?401:e.status===403?403:503);return fail('service_unavailable',503);}
}
