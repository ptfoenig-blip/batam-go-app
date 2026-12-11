'use client';
import {useRef,useState} from 'react';
const ORDER='CABUCI-SELLER-44ba5873f41e4221836c89165dbc6673', TX='c42719f3-5410-4cf0-b4ba-36b48f183f6b';
export default function QrisTest(){
 const [busy,setBusy]=useState(false),[report,setReport]=useState(''),[message,setMessage]=useState('');const lock=useRef(false);
 async function status(){const r=await fetch('/api/cabuci-seller-qris-test',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'status'}),cache:'no-store'});return {http:r.status,data:await r.json()};}
 async function run(){if(lock.current)return;lock.current=true;setBusy(true);setMessage('Memeriksa status Sandbox...');const out:Record<string,unknown>={revision:'V15.2.1_STEP15C5B_SELLER_SETTLEMENT_HTTP',result:'FAIL'};
 try{const a=await status();out.first=a;const d=a.data;
 const valid=(x:typeof a)=>x.http===200&&x.data?.ok===true&&x.data.authenticated===true&&x.data.provider_method==='status'&&x.data.created===false&&x.data.provider_order_id===ORDER&&x.data.transaction_id===TX&&x.data.price_idr===5000&&x.data.scope==='preview'&&x.data.live_payment===false&&x.data.payment_authorized===false&&x.data.promotion_activated===false;
 if(!valid(a))throw Error(d?.code||'status_invalid');
 if(d.provider_state!=='settlement'){if(d.settlement_evidence!==null)throw Error('unexpected_evidence');out.result=d.provider_state==='pending'?'PENDING':'REVIEW';setMessage(d.provider_state==='pending'?'Menunggu simulasi pembayaran Sandbox.':'Order tidak dalam status settlement. Jangan membuat QRIS pengganti.');return;}
 const b=await status();out.replay=b;
 const e=d.settlement_evidence,f=b.data?.settlement_evidence;
 out.replay_pass=valid(b)&&b.data.provider_state==='settlement'&&typeof e?.recorded==='boolean'&&f?.recorded===false&&typeof e?.observed_at==='string'&&e.observed_at===f.observed_at;
 if(!out.replay_pass)throw Error('settlement_replay_failed');out.result='PASS';setMessage('Settlement Sandbox terverifikasi dan tercatat satu kali. Promosi belum aktif.');
 }catch(e){out.error=e instanceof Error?e.message:'test_failed';setMessage('Pemeriksaan belum berhasil. Jangan membuat order pengganti.');}finally{setReport(JSON.stringify(out,null,2));setBusy(false);lock.current=false;}}
 return <main style={{maxWidth:448,margin:'24px auto',padding:16,fontFamily:'Arial,sans-serif',color:'#18243a'}}><h1 style={{fontSize:21}}>CABUCI — Verifikasi pembayaran Sandbox</h1><p>Uji internal · TEST CABUCI PROMOSI SELLER</p><p>Sundul Harian · Rp5.000</p><p>Order existing saja. Jangan gunakan aplikasi pembayaran nyata. Promosi tidak diaktifkan.</p><button type="button" disabled={busy} onClick={()=>void run()} style={{width:'100%',padding:12,background:'#075de0',color:'white',border:0,borderRadius:8,fontWeight:600}}>Cek status &amp; settlement</button><p role="status">{message}</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f1f5f9',padding:12,fontSize:12}}>{report}</pre></main>;
}
