// Server-side diagnostic only. No Supabase access, no live payments, no promotion activation.
import { createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const BASE = 'https://api.sandbox.midtrans.com';
const AMOUNT = 5000;
const ORDER = /^CABUCI-SBX-[a-f0-9]{32}$/;
const KEY = /^SB-Mid-server-[A-Za-z0-9_-]{8,200}$/;
const MERCHANT = /^[A-Za-z0-9_-]{2,80}$/;
const allowedStates = new Set(['pending','settlement','expire','cancel','deny','refund','partial_refund','failure']);
export function verifySignature(d,key) {
  if (!d || typeof d.order_id !== 'string' || typeof d.status_code !== 'string' || typeof d.gross_amount !== 'string' || typeof d.signature_key !== 'string' || !/^[a-f0-9]{128}$/i.test(d.signature_key)) return false;
  const expected = createHash('sha512').update(d.order_id+d.status_code+d.gross_amount+key).digest();
  return timingSafeEqual(expected,Buffer.from(d.signature_key,'hex'));
}
export function validateStatus(d, order, merchant, key, transactionId, requireSignature=true) {
  if (!ORDER.test(order) || !MERCHANT.test(merchant) || !KEY.test(key)) throw Error('Invalid sandbox configuration');
  if (!d || d.order_id !== order || d.merchant_id !== merchant || d.currency !== 'IDR' || d.payment_type !== 'qris' || typeof d.gross_amount !== 'string' || !/^5000(?:\.00)?$/.test(d.gross_amount) || typeof d.transaction_id !== 'string' || !/^[A-Za-z0-9-]{8,100}$/.test(d.transaction_id) || (transactionId && d.transaction_id !== transactionId) || !allowedStates.has(d.transaction_status) || (requireSignature && !verifySignature(d,key))) throw Error('Sandbox response validation failed');
  const verified = d.transaction_status === 'settlement' && d.status_code === '200' && (d.fraud_status === undefined || d.fraud_status === 'accept');
  return {order_id:order,transaction_id:d.transaction_id,amount_idr:AMOUNT,state:d.transaction_status,verified_sandbox_settlement:verified,live_payment:false,promotion_activated:false};
}
function qrAction(d) {
  for (const name of ['generate-qr-code-v2','generate-qr-code']) {
    const a=Array.isArray(d.actions)&&d.actions.find(x=>x?.name===name && x.method==='GET');
    if (!a || typeof a.url!=='string') continue;
    let u; try {u=new URL(a.url);}catch{continue;}
    if(u.origin===BASE && !u.username && !u.password && !u.hash) return u.href;
  }
  throw Error('No trusted sandbox QR action returned');
}
export function client(key, merchant, fetcher=fetch) {
  if (!KEY.test(key)||!MERCHANT.test(merchant)) throw Error('Use sandbox Server Key and Merchant ID only');
  const request=async(path,body)=>{
    const r=await fetcher(BASE+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
    if (!r.ok) throw Error('Midtrans sandbox HTTP '+r.status+'; check merchant, key and QRIS availability');
    return r.json();
  };
  return {
    async create(order){
      if(!ORDER.test(order)) throw Error('Invalid order ID');
      const d=await request('/v2/charge',{payment_type:'qris',transaction_details:{order_id:order,gross_amount:AMOUNT},qris:{acquirer:'gopay'},item_details:[{id:'cabuci-sandbox',price:AMOUNT,quantity:1,name:'CABUCI sandbox test'}]});
      // Charge response is authenticated HTTPS; Midtrans documents no signature in this response.
      const v=validateStatus(d,order,merchant,key,undefined,false);
      if(v.state!=='pending'||d.status_code!=='201')throw Error('Unexpected charge status; check existing order before retry');
      return {...v,qr_image_url:qrAction(d)};
    },
    async recover(order){
      if(!ORDER.test(order))throw Error('Invalid order ID');
      const v=validateStatus(await request('/v2/'+encodeURIComponent(order)+'/status'),order,merchant,key);
      return {...v,verified_sandbox_settlement:false,recovery_only:true};
    },
    async status(order,transactionId){
      if(!ORDER.test(order)||typeof transactionId!=='string'||! /^[A-Za-z0-9-]{8,100}$/.test(transactionId))throw Error('Provide exact order ID and transaction ID from create');
      return validateStatus(await request('/v2/'+encodeURIComponent(order)+'/status'),order,merchant,key,transactionId);
    }
  };
}
async function main(){
  const [mode,orderArg,transactionArg,...extra]=process.argv.slice(2);
  if(extra.length||!['create','status','recover'].includes(mode)||(mode==='create'&&(orderArg||transactionArg))||(mode==='recover'&&(!orderArg||transactionArg)))throw Error('Usage: create OR recover ORDER_ID OR status ORDER_ID TRANSACTION_ID');
  const c=client(process.env.CABUCI_MIDTRANS_SANDBOX_SERVER_KEY||'',process.env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID||'');
  const order=mode==='create'?'CABUCI-SBX-'+randomUUID().replaceAll('-',''):orderArg;
  if(mode==='create')console.log('SANDBOX order ID (save before request): '+order);
  const result=mode==='create'?await c.create(order):mode==='recover'?await c.recover(order):await c.status(order,transactionArg);
  console.log(JSON.stringify(result,null,2));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error('SANDBOX STOP: '+(e instanceof Error?e.message:'Unknown error'));process.exitCode=1;});
