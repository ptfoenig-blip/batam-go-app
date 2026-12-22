/** CABUCI J28 R4G-B. Server-side adapter for Marketplace preview only. */
import {createHash, createHmac, timingSafeEqual} from 'node:crypto';

type Row = Record<string,unknown>;
export type Observation = {
  p_scope:'preview'; p_order_id:string; p_transaction_id:string; p_amount_idr:number;
  p_currency:'IDR'; p_merchant_id:'M416068788'; p_payment_type:'qris'; p_status:string;
  p_status_code:string; p_fraud_status:string|null; p_observed_at:string;
};
type Dependencies = {
  serverKey:string; signatureSecret:string; merchantId:string;
  context:(id:string)=>Promise<unknown>;
  statusFetch:typeof fetch;
  persist:(input: Readonly<Observation>) => Promise<unknown>;
};
const ORDER=/^CB28-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const TX=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validTx=(v:unknown):v is string => typeof v==='string' && TX.test(v) && v!=='00000000-0000-0000-0000-000000000000';
const obj=(x:unknown):x is Row => x!==null && typeof x==='object' && !Array.isArray(x);
const merchant='M416068788';
const statuses=new Set(['pending','settlement','expire','cancel','deny','failure','refund','partial_refund','chargeback','partial_chargeback']);
const money=(s:unknown):number|null => typeof s==='string' && /^(5000|35000|125000)(?:\.00)?$/.test(s) ? Number(s) : null;
const secret=(s:unknown):s is string=>typeof s==='string' && /^[\x21-\x39\x3b-\x7e]{15,512}$/.test(s);

async function readStatus(response:Response):Promise<unknown>{
  if (response.status!==200 || response.redirected ||
      response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json' ||
      Number(response.headers.get('content-length'))>65536 || !response.body) throw Error('status_unavailable');
  const reader=response.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let raw='',bytes=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();
      if (done) break;
      bytes+=value.byteLength;
      if(bytes>65536) throw Error('status_too_large');
      raw+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(raw+decoder.decode());
  } finally { await reader.cancel().catch(()=>{});reader.releaseLock(); }
}

// Invoke after the existing preview boundary, size limit and JSON parsing.
// Do not use notification status to decide whether an order is paid.
export async function processJ28(body:unknown, deps:Dependencies):Promise<null|200|400|403|503> {
  if (!obj(body) || typeof body.order_id!=='string' || !/^CB28-/i.test(body.order_id)) return null;
  const id=body.order_id;
  if(!ORDER.test(id))return 400;
  try {
    const {serverKey,signatureSecret,merchantId}=deps;
    if(merchantId!==merchant || !secret(serverKey) || !serverKey.startsWith('SB-Mid-server-') ||
       !secret(signatureSecret) || signatureSecret===serverKey || typeof deps.persist!=='function')return 503;
    const code=body.status_code,gross=body.gross_amount,amount=money(gross),sig=body.signature_key;
    if(!amount || typeof gross!=='string' || typeof code!=='string' || !/^\d{3}$/.test(code))return 400;
    if(typeof sig!=='string' || !/^[a-f0-9]{128}$/i.test(sig))return 403;
    const expected=createHash('sha512').update(id+code+gross+signatureSecret,'utf8').digest();
    if(!timingSafeEqual(expected,Buffer.from(sig,'hex')))return 403;

    // Snapshot at request start so a delayed GET cannot appear newer merely by arriving later.
    const ctx=await deps.context(id);
    if(!obj(ctx)||ctx.ok!==true||ctx.scope!=='preview'||ctx.order_id!==id||ctx.price_idr!==amount||
       ctx.live_payment!==false||ctx.payment_authorized!==false||typeof ctx.observed_at!=='string'||
       !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/.test(ctx.observed_at)||
       !Number.isFinite(Date.parse(ctx.observed_at)))return 503;
    // Preserve all six fractional digits from PostgreSQL. Do not round-trip through JS Date.
    const seen=ctx.observed_at;
    const response=await deps.statusFetch('https://api.sandbox.midtrans.com/v2/'+encodeURIComponent(id)+'/status',{
      method:'GET',headers:{Accept:'application/json',Authorization:'Basic '+Buffer.from(serverKey+':').toString('base64')},
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5500)
    });
    const v=await readStatus(response);
    if(!obj(v) || v.order_id!==id || v.merchant_id!==merchant || !validTx(v.transaction_id) ||
       v.payment_type!=='qris' || v.currency!=='IDR' || money(v.gross_amount)!==amount ||
       typeof v.status_code!=='string' || !/^\d{3}$/.test(v.status_code) ||
       typeof v.transaction_status!=='string' || !statuses.has(v.transaction_status))return 503;
    const state=v.transaction_status, fraud=v.fraud_status??null;
    if(fraud!==null && fraud!=='accept' && fraud!=='deny' && fraud!=='challenge')return 503;
    if(state==='settlement' && (v.status_code!=='200' || fraud!=='accept'))return 503;
    if(state==='pending' && (v.status_code!=='201' || code==='200' || body.transaction_status==='settlement'))return 503;
    if(body.transaction_id!=null && (!validTx(body.transaction_id) ||
        body.transaction_id.toLowerCase()!==v.transaction_id.toLowerCase()))return 503;
    const obs:Observation={p_scope:'preview',p_order_id:id,p_transaction_id:v.transaction_id.toLowerCase(),
       p_amount_idr:amount,p_currency:'IDR',p_merchant_id:merchant,p_payment_type:'qris',p_status:state,
       p_status_code:v.status_code,p_fraud_status:fraud,p_observed_at:seen};
    const ack=await deps.persist(Object.freeze(obs));
    if(!obj(ack) || ack.transaction_id!==obs.p_transaction_id || ack.price_idr!==amount ||
       ack.provider_status!==state || ack.ok!==true || ack.scope!=='preview' || ack.order_id!==id ||
       ack.promotion_activated!==false || ack.live_payment!==false || ack.ranking_changed!==false ||
       !validTx(ack.event_id) || typeof ack.reconciliation_required!=='boolean' ||
       typeof ack.order_changed!=='boolean' || typeof ack.duplicate_event!=='boolean' ||
       ack.event_written!==(!ack.duplicate_event) || typeof ack.state!=='string' ||
       !['pending','paid','review','closed','reversed'].includes(ack.state))return 503;
    if(ack.duplicate_event && ack.order_changed &&
       !(state==='pending' && ack.state==='review' && ack.reconciliation_required &&
         ack.reconciliation_event_written===true && validTx(ack.reconciliation_event_id)))return 503;
    if((ack.state==='review'||ack.state==='reversed') && !ack.reconciliation_required)return 503;
    if(state==='settlement' && !['paid','review','reversed'].includes(ack.state))return 503;
    return 200;
  } catch {return 503;}
}

const project='https://fctgkpsdixykwctepgnv.supabase.co';
const staging='https://batam-go-app-git-mobile-batam-go.vercel.app';
const rpcBase=project+'/rest/v1/rpc/';

// Use only after boundary(), config(), the size check and JSON parsing in pilotWebhook.
export async function handleJ28(req:Request, body:unknown, config:{key:string;secret:string}):Promise<number>{
  try{
    if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='mobile'||
       new URL(req.url).origin!==staging || req.method!=='POST' ||
       process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==project)return 404;
    if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return 415;
    const databaseKey=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
    const macKey=process.env.CABUCI_J28_PREVIEW_MAC_KEY?.trim();
    if(!databaseKey?.startsWith('sb_secret_') || !macKey || !/^[0-9a-f]{64}$/.test(macKey) ||
       macKey===config.secret || /^([0-9a-f])\1{63}$/.test(macKey))return 503;
    const rpc=async (operation:'cabuci_qris_context_j28r4'|'cabuci_qris_record_j28r4',args:Row)=>{
      const response=await fetch(rpcBase+operation,{
        method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500),
        headers:{apikey:databaseKey,'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify(args)
      });
      return readStatus(response);
    };
    const code=await processJ28(body,{
      serverKey:config.key,signatureSecret:config.secret,
      merchantId:process.env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID??'',
      context:id=>rpc('cabuci_qris_context_j28r4',{p_scope:'preview',p_order_id:id}),
      statusFetch:fetch,
      persist:input=>{
        const payload=JSON.stringify(input);
        const proof=createHmac('sha256',macKey).update('CABUCI_J28_R4G_B\n'+payload,'utf8').digest('hex');
        return rpc('cabuci_qris_record_j28r4',{p_payload:payload,p_proof:proof});
      }
    });
    return code??400;
  } catch {return 503;}
}
