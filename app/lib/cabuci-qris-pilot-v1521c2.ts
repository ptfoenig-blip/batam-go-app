import {createHash,timingSafeEqual} from 'node:crypto';
export const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co', BASE='https://api.sandbox.midtrans.com', MERCHANT='M416068788';
type Obj=Record<string,unknown>;
type Order={id:string;amount_idr:number;transaction_id:string|null;state:string;plan_code:string;rank_level:number;ends_at:string|null};
export const isOrderId=(v:unknown):v is string=>typeof v==='string'&&/^CABUCI-PILOT-[0-9a-f]{32}$/.test(v);
const validTransaction=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9-]{8,100}$/.test(v);
const validSecret=(v:string)=>v.length>14&&v.length<=512&&!/[^\x21-\x7e]|:/.test(v);
export function boundary(req:Request){return process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&new URL(req.url).origin===ORIGIN&&process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')===DB;}
function config(){const key=(process.env.CABUCI_MIDTRANS_SANDBOX_SERVER_KEY||'').trim(),secret=(process.env.CABUCI_MIDTRANS_SANDBOX_SIGNATURE_SECRET||'').trim();if(process.env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID!==MERCHANT||!key.startsWith('SB-Mid-server-')||!validSecret(key)||!validSecret(secret)||key===secret)return null;return {key,secret};}
export function signed(d:Obj,secret:string){if(!isOrderId(d.order_id)||typeof d.status_code!=='string'||!/^\d{3}$/.test(d.status_code)||typeof d.gross_amount!=='string'||!/^\d{1,9}(?:\.00)?$/.test(d.gross_amount)||typeof d.signature_key!=='string'||! /^[a-f0-9]{128}$/i.test(d.signature_key))return false;const expected=createHash('sha512').update(d.order_id+d.status_code+d.gross_amount+secret).digest();return timingSafeEqual(expected,Buffer.from(d.signature_key,'hex'));}
export function validateStatus(d:Obj,o:Order,charge=false){
 if(d.order_id!==o.id||d.merchant_id!==MERCHANT||!validTransaction(d.transaction_id)||(o.transaction_id&&d.transaction_id!==o.transaction_id)||d.currency!=='IDR'||d.payment_type!=='qris'||!/^\d{1,9}(?:\.00)?$/.test(String(d.gross_amount))||Number(d.gross_amount)!==o.amount_idr)throw Error('Identitas pembayaran tidak sesuai.');
 const state=d.transaction_status;
 if(typeof state!=='string'||!['pending','settlement','expire','cancel','deny','refund','partial_refund'].includes(state))throw Error('Status pembayaran belum didukung.');
 if(charge&&(state!=='pending'||String(d.status_code)!=='201'))throw Error('Charge belum dapat dikonfirmasi.');
 let paid:string|null=null;
 if(state==='settlement'){
  if(String(d.status_code)!=='200'||d.fraud_status!=='accept'||typeof d.settlement_time!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(d.settlement_time))throw Error('Settlement belum dapat diverifikasi.');
  const t=new Date(d.settlement_time.replace(' ','T')+'+07:00');if(!Number.isFinite(t.getTime()))throw Error('Waktu settlement tidak valid.');paid=t.toISOString();
 }
 return {transaction:d.transaction_id,amount:o.amount_idr,state,paid};
}
async function rpc(op:string,args:Obj={}){const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();if(process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!key?.startsWith('sb_secret_'))throw Error('Konfigurasi Marketplace belum tersedia.');const r=await fetch(DB+'/rest/v1/rpc/cabuci_qris_pilot_v1521c2',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview',p_op:op,...args}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Ledger Sandbox belum tersedia.');return await r.json();}
async function provider(key:string,path:string,body?:Obj){const r=await fetch(BASE+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Midtrans belum dapat dikonfirmasi (HTTP '+r.status+'). Jangan membuat order pengganti.');return await r.json() as Obj;}
async function apply(o:Order,d:Obj,charge=false){const v=validateStatus(d,o,charge);const result=await rpc('apply',{p_id:o.id,p_transaction:v.transaction,p_amount:v.amount,p_state:v.state,p_paid_at:v.paid});if(result.ok!==true)throw Error('Rekonsiliasi pembayaran ditolak.');return result.order as Order;}
function withQr(o:Order){return {...o,qr_image_url:o.state==='pending'&&validTransaction(o.transaction_id)?BASE+'/v2/qris/'+o.transaction_id+'/qr-code':null};}
export async function pilotAdmin(actor:string,b:Obj){
 try{const c=config();const op=b.operation;
 if(op==='list'&&Object.keys(b).length===2){const d=await rpc('list',{p_actor:actor});return {...d,gateway_configured:!!c,orders:Array.isArray(d.orders)?d.orders.map(withQr):[]};}
 if(!c)return {ok:false,error:'Server Key dan Signature Secret Key Sandbox belum dikonfigurasi.'};
 if(op==='create'&&Object.keys(b).length===3&&typeof b.plan==='string'&&['daily','weekly','monthly'].includes(b.plan)){
  const r=await rpc('reserve',{p_actor:actor,p_plan:b.plan});if(!r.ok)throw Error('Order Sandbox tidak dapat dibuat.');const o=r.order as Order;
  // Only the request which created the DB reservation may charge. Timeout recovery uses GET only.
  if(r.created===true){const d=await provider(c.key,'/v2/charge',{payment_type:'qris',transaction_details:{order_id:o.id,gross_amount:o.amount_idr},qris:{acquirer:'gopay'}});return {ok:true,order:withQr(await apply(o,d,true))};}
  return {ok:true,order:withQr(o)};
 }
 if(op==='status'&&Object.keys(b).length===3&&isOrderId(b.id)){
  const r=await rpc('get',{p_actor:actor,p_id:b.id});if(!r.ok)throw Error('Order tidak ditemukan.');const o=r.order as Order;
  return {ok:true,order:withQr(await apply(o,await provider(c.key,'/v2/'+encodeURIComponent(o.id)+'/status')))};
 }
 return {ok:false,error:'Permintaan tidak valid.'};
 }catch(e){return {ok:false,error:e instanceof Error?e.message:'Operasi Sandbox gagal.'};}
}
// Seller webhook: previous settled pilot and one DB-authorized fresh pilot. No charge or activation.
const SELLER_PILOT_ORDER='CABUCI-SELLER-23bf238bf8ec460c90fab1552a87962d';
const SELLER_PILOT_TRANSACTION='d61e074d-0af6-4cc2-a099-45d6a4e1b48e';
const sellerOrder=(v:unknown):v is string=>typeof v==='string'&&/^CABUCI-SELLER-[0-9a-f]{32}$/.test(v);
const sellerTx=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function sellerSignature(d:Obj,secret:string){
 if(!sellerOrder(d.order_id)||typeof d.status_code!=='string'||!/^\d{3}$/.test(d.status_code)||typeof d.gross_amount!=='string'||!/^\d{1,9}(?:\.00)?$/.test(d.gross_amount)||typeof d.signature_key!=='string'||!/^[a-f0-9]{128}$/i.test(d.signature_key))return false;
 return timingSafeEqual(createHash('sha512').update(d.order_id+d.status_code+d.gross_amount+secret).digest(),Buffer.from(d.signature_key,'hex'));
}
async function sellerPilotWebhook(d:Obj,c:{key:string;secret:string},reply:(status:number)=>Response){
 if(!sellerOrder(d.order_id)||!sellerSignature(d,c.secret))return reply(403);
 const order=d.order_id;
 if(Number(d.gross_amount)!==5000)return reply(400);
 const dbkey=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!dbkey?.startsWith('sb_secret_'))return reply(503);
 // Notification is only a trigger; independently verify the current provider state.
 const response=await fetch(BASE+'/v2/'+encodeURIComponent(order)+'/status',{method:'GET',headers:{Authorization:'Basic '+Buffer.from(c.key+':').toString('base64'),Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5500)});
 if(!response.ok)return reply(503);
 const v=await response.json() as Obj;
 if(!v||v.order_id!==order||!sellerTx(v.transaction_id)||(order===SELLER_PILOT_ORDER&&v.transaction_id!==SELLER_PILOT_TRANSACTION)||v.merchant_id!==MERCHANT||v.currency!=='IDR'||v.payment_type!=='qris'||!/^\d{1,9}(?:\.00)?$/.test(String(v.gross_amount))||Number(v.gross_amount)!==5000)return reply(503);
 if(v.transaction_status!=='settlement'){
  // Do not mutate a paid ledger from a pending, expired or refunded notification.
  // A contradictory settled notification is retried, not acknowledged as processed.
  if(String(d.status_code)==='200')return reply(503);
  return ['pending','expire','cancel','deny','refund','partial_refund'].includes(String(v.transaction_status))?reply(200):reply(503);
 }
 if(String(v.status_code)!=='200'||v.fraud_status!=='accept')return reply(503);
 const r=await fetch(DB+'/rest/v1/rpc/cabuci_seller_webhook_settle_v1521c6b',{method:'POST',headers:{apikey:dbkey,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview',p_provider_order_id:v.order_id,p_transaction_id:v.transaction_id,p_amount_idr:Number(v.gross_amount),p_currency:v.currency,p_merchant_id:v.merchant_id,p_payment_type:v.payment_type,p_status:v.transaction_status,p_status_code:String(v.status_code),p_fraud_status:v.fraud_status}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5500)});
 if(!r.ok)return reply(503);
 const e=await r.json();
 if(e?.ok!==true||e.scope!=='preview'||e.provider_order_id!==order||e.transaction_id!==v.transaction_id||e.price_idr!==5000||typeof e.receipt_created!=='boolean'||typeof e.settlement_created!=='boolean'||(order===SELLER_PILOT_ORDER&&e.settlement_created!==false)||typeof e.verified_at!=='string'||!Number.isFinite(Date.parse(e.verified_at))||e.payment_authorized!==false||e.promotion_activated!==false||e.live_payment!==false)return reply(503);
 // Minimal server log, no credentials, signatures or raw customer payloads.
 console.info('CABUCI_STEP15C7_SELLER_WEBHOOK_VERIFIED',e.receipt_created?'receipt_created':'receipt_replayed');
 return reply(200);
}

export async function pilotWebhook(req:Request){
 const reply=(status:number)=>Response.json({ok:status===200},{status,headers:{'Cache-Control':'no-store'}});
 if(!boundary(req))return reply(404);
 const c=config();if(!c)return reply(503);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply(415);
 try{
  if(Number(req.headers.get('content-length')||0)>16384)return reply(413);
  const reader=req.body?.getReader();if(!reader)return reply(400);let bytes=0,raw='';const dec=new TextDecoder('utf-8',{fatal:true});try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>16384){await reader.cancel();return reply(413);}raw+=dec.decode(value,{stream:true});}raw+=dec.decode();}finally{reader.releaseLock();}
  let d:Obj;try{d=JSON.parse(raw);if(!d||typeof d!=='object'||Array.isArray(d))return reply(400);}catch{return reply(400);}
  // Ignore other merchant workflows without performing provider calls or mutating data.
  if(sellerOrder(d.order_id))return await sellerPilotWebhook(d,c,reply);
  if(!isOrderId(d.order_id))return reply(200);
  if(!signed(d,c.secret))return reply(403);
  const r=await rpc('get',{p_id:d.order_id});if(r.code==='not_found')return reply(200);if(!r.ok)return reply(503);
  const o=r.order as Order;await apply(o,await provider(c.key,'/v2/'+encodeURIComponent(o.id)+'/status'));return reply(200);
 }catch{return reply(503);}
}
