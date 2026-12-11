'use client';
import { useRef, useState } from 'react';
const PILOT='30bead5a-3dcc-42e7-9b5e-1352f257cf27';
const KEY='cabuci-preview-reservation-test-v1521c2:'+PILOT;
export default function CheckoutTest(){
 const [busy,setBusy]=useState(false),[output,setOutput]=useState(''); const running=useRef(false);
 async function run(){
  if(running.current)return;running.current=true;setBusy(true);setOutput('Memeriksa sesi dan reservasi...');
  const report:Record<string,unknown>={revision:'V15.2.1_STEP15C2_SELLER_CHECKOUT_HTTP',result:'FAIL'};
  try{
   let nonce=sessionStorage.getItem(KEY); if(!nonce){nonce=crypto.randomUUID();sessionStorage.setItem(KEY,nonce);}
   async function post(plan:string,n:string,extra:object={}){const res=await fetch('/api/cabuci-promotion-checkout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({listing_id:PILOT,plan,nonce:n,...extra}),cache:'no-store'});return {http:res.status,data:await res.json()};}
   const a=await post('daily',nonce);report.initial=a;
   if(a.http!==200||a.data.ok!==true||a.data.plan!=='daily'||a.data.price_idr!==5000||a.data.payment_authorized!==false||a.data.checkout_enabled!==false||a.data.live_payment!==false)throw Error('initial_reservation_failed');
   const b=await post('daily',nonce);report.replay=b;
   const c=await post('weekly',nonce);report.conflict=c;
   const d=await post('daily',crypto.randomUUID());report.second_active=d;
   const e=await post('daily',nonce,{price_idr:1});report.client_price=e;
   report.replay_pass=b.http===200&&b.data.ok===true&&b.data.created===false&&b.data.reservation_id===a.data.reservation_id&&b.data.expires_at===a.data.expires_at;
   report.conflict_pass=c.http===409&&c.data.code==='nonce_conflict';
   report.second_active_pass=d.http===409&&d.data.code==='active_reservation_exists';
   report.client_price_rejected=e.http===400&&e.data.code==='invalid_request';
   report.result=report.replay_pass&&report.conflict_pass&&report.second_active_pass&&report.client_price_rejected?'PASS':'FAIL';
  }catch(e){report.error=e instanceof Error?e.message:'test_failed';}finally{setOutput(JSON.stringify(report,null,2));setBusy(false);running.current=false;}
 }
 return <main style={{maxWidth:448,margin:'24px auto',padding:16,fontFamily:'Arial,sans-serif',color:'#18243a'}}><h1 style={{fontSize:21}}>CABUCI — Uji reservasi promosi</h1><p>Khusus staging. Masuk dengan akun pemilik TEST CABUCI PROMOSI SELLER sebelum menjalankan uji. Tidak membuat QRIS atau pembayaran.</p><p>Sundul Harian · Rp5.000 · Reservasi 15 menit</p><button type="button" disabled={busy} onClick={()=>void run()} style={{width:'100%',padding:12,background:'#075de0',color:'white',border:0,borderRadius:8,fontWeight:600}}>{busy?'Menguji...':'Jalankan uji reservasi'}</button><p style={{fontSize:13}}>Gunakan tab yang sama untuk pengulangan. Jika reservasi kedaluwarsa, laporkan hasilnya; jangan membuat order baru.</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:12,background:'#f1f5f9',padding:12}}>{output}</pre></main>;
}
