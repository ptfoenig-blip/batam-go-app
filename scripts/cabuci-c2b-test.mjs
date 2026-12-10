import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { client,validateStatus } from './cabuci-qris-sandbox.mjs';
const key='SB-Mid-server-mockonly123', merchant='MTEST123', order='CABUCI-SBX-'+'a'.repeat(32), tid='test-transaction-001';
const payload={order_id:order,merchant_id:merchant,transaction_id:tid,currency:'IDR',payment_type:'qris',gross_amount:'5000.00',status_code:'201',transaction_status:'pending',fraud_status:'accept',actions:[{name:'generate-qr-code',method:'GET',url:'https://api.sandbox.midtrans.com/v4/qris/test/qr-code'}]};
const sign=d=>({...d,signature_key:createHash('sha512').update(d.order_id+d.status_code+d.gross_amount+key).digest('hex')});
let calls=0;
const c=client(key,merchant,async(url,init)=>{calls++;assert.ok(url.startsWith('https://api.sandbox.midtrans.com/'));assert.equal(init.redirect,'error');assert.equal(init.headers.Authorization,'Basic '+Buffer.from(key+':').toString('base64'));if(init.method==='POST'){assert.equal(url,'https://api.sandbox.midtrans.com/v2/charge');assert.equal(JSON.parse(init.body).transaction_details.gross_amount,5000);return {ok:true,json:async()=>payload};}assert.equal(url,`https://api.sandbox.midtrans.com/v2/${order}/status`);return {ok:true,json:async()=>sign({...payload,status_code:'200',transaction_status:'settlement'})};});
assert.equal((await c.create(order)).state,'pending');assert.equal((await c.status(order,tid)).verified_sandbox_settlement,true);assert.equal(calls,2);assert.equal((await c.recover(order)).verified_sandbox_settlement,false);
assert.throws(()=>client('Mid-server-production123',merchant));
for(const bad of [{gross_amount:'5001.00'},{merchant_id:'wrong'},{currency:'USD'},{payment_type:'bank_transfer'},{order_id:order+'x'},{transaction_id:'wrong-transaction'}])assert.throws(()=>validateStatus(sign({...payload,...bad}),order,merchant,key,tid));
assert.throws(()=>validateStatus({...sign(payload),signature_key:'a'.repeat(128)},order,merchant,key,tid));
assert.equal(validateStatus(sign({...payload,status_code:'200',transaction_status:'settlement',fraud_status:'deny'}),order,merchant,key,tid).verified_sandbox_settlement,false);
assert.equal(validateStatus(sign({...payload,status_code:'200',transaction_status:'refund'}),order,merchant,key,tid).verified_sandbox_settlement,false);
await assert.rejects(client(key,merchant,async()=>({ok:true,json:async()=>sign({...payload,actions:[{name:'generate-qr-code',method:'GET',url:'https://api.midtrans.com/v4/qris/x'}]})})).create(order));
await assert.rejects(c.status(order,'invalid'));
console.log('QRIS sandbox mock tests PASS (no network)');
// Load the actual Next proxy via TypeScript compiler. No network or credentials.
const req=createRequire(import.meta.url);let ts;try{ts=req('typescript');}catch{if(!process.env.CABUCI_TEST_TYPESCRIPT_PATH)throw Error('typescript not installed');ts=req(process.env.CABUCI_TEST_TYPESCRIPT_PATH);}
const source=readFileSync(new URL('../proxy.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});assert.equal(compiled.diagnostics.filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'staging',CABUCI_SELLER_SUPABASE_URL:'https://fctgkpsdixykwctepgnv.supabase.co'};
const exp={};runInNewContext(compiled.outputText,{exports:exp,process:{env},require:name=>{assert.equal(name,'next/server');return {NextResponse:{next:()=>({status:200}),json:(_,o)=>o}};}});
const request={nextUrl:{origin:'https://batam-go-app-git-staging-batam-go.vercel.app'}};
assert.equal(exp.proxy(request).status,200);env.VERCEL_ENV='production';assert.equal(exp.proxy(request).status,404);env.VERCEL_ENV='preview';env.VERCEL_GIT_COMMIT_REF='main';assert.equal(exp.proxy(request).status,404);env.VERCEL_GIT_COMMIT_REF='staging';assert.equal(exp.proxy({nextUrl:{origin:'https://other.example'}}).status,404);env.CABUCI_SELLER_SUPABASE_URL='https://other.supabase.co';assert.equal(exp.proxy(request).status,503);assert.equal(exp.config.matcher.length,21);
console.log('Marketplace preview boundary mock tests PASS');
