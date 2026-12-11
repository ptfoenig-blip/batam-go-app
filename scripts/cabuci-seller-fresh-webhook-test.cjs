const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const ts=require('typescript');
const file=process.argv[2]||'app/lib/cabuci-qris-pilot-v1521c2.ts';
const tr=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal(tr.diagnostics.filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
const m={exports:{}};new Function('require','exports','module',tr.outputText)(require,m.exports,m);
const {pilotWebhook,ORIGIN}=m.exports;
const order='CABUCI-SELLER-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', tx='11111111-2222-4333-8444-555555555555', secret='test-signature-secret-only-123';
Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'staging',CABUCI_SELLER_SUPABASE_URL:'https://fctgkpsdixykwctepgnv.supabase.co',CABUCI_SELLER_SUPABASE_SECRET_KEY:'sb_secret_test_only',CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID:'M416068788',CABUCI_MIDTRANS_SANDBOX_SERVER_KEY:'SB-Mid-server-test-only',CABUCI_MIDTRANS_SANDBOX_SIGNATURE_SECRET:secret});
let calls=[],state='settlement',amount='5000.00',rpcFail=false,receiptCount=0,transaction=tx,fraud='accept';
const sign=(id=order,code='200',gross='5000.00')=>({order_id:id,status_code:code,gross_amount:gross,signature_key:crypto.createHash('sha512').update(id+code+gross+secret).digest('hex')});
const request=(b,origin=ORIGIN)=>new Request(origin+'/api/cabuci-qris-webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
global.fetch=async (url,opts)=>{calls.push({url,method:opts.method});if(url==='https://api.sandbox.midtrans.com/v2/'+order+'/status'){assert.equal(opts.method,'GET');return Response.json({order_id:order,transaction_id:transaction,merchant_id:'M416068788',currency:'IDR',payment_type:'qris',gross_amount:amount,transaction_status:state,status_code:state==='settlement'?'200':'201',fraud_status:fraud});}if(url.endsWith('/rpc/cabuci_seller_webhook_settle_v1521c6b')){assert.equal(opts.method,'POST');assert.equal(JSON.parse(opts.body).p_amount_idr,5000);if(rpcFail)return Response.json({}, {status:500});return Response.json({ok:true,scope:'preview',provider_order_id:order,transaction_id:tx,price_idr:5000,receipt_created:receiptCount++===0,settlement_created:receiptCount===1,verified_at:'2026-12-11T05:00:00Z',payment_authorized:false,promotion_activated:false,live_payment:false});}throw Error('unexpected request');};
(async()=>{
 async function check(b,status,n){calls=[];const r=await pilotWebhook(request(b));assert.equal(r.status,status);assert.equal(calls.length,n);}
 await check({...sign(),signature_key:'0'.repeat(128)},403,0);
 await check(sign(order,'200','1.00'),400,0);
 await check(sign('CABUCI-SELLER-'+'a'.repeat(32)),503,1);
 await check(sign('CABUCI-PILOT-'+'a'.repeat(32)),503,1); // original pilot branch still calls its original RPC (mock refuses)
 await check(sign(),200,2);await check(sign(),200,2);assert.equal(receiptCount,2);
 state='pending';await check(sign(order,'201'),200,1);await check(sign(),503,1);
 state='settlement';amount='1.00';await check(sign(),503,1);amount='5000.00';transaction='wrong';await check(sign(),503,1);transaction=tx;fraud='deny';await check(sign(),503,1);fraud='accept';rpcFail=true;await check(sign(),503,2);
 process.env.VERCEL_ENV='production';await check(sign(),404,0);
 console.log('CABUCI STEP15C7 FRESH WEBHOOK MOCK PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
