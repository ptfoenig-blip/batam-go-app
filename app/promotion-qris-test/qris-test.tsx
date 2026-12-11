'use client';
import {useRef,useState} from 'react';
const PILOT='30bead5a-3dcc-42e7-9b5e-1352f257cf27', KEY='cabuci-qr-pilot-reservation-v1521c4b:'+PILOT;
const OLD='b8268648-5a62-4ab8-81eb-be72473ca4eb', OLD_EXP='2026-12-11T04:01:41.791979+00:00';
type Result={ok?:boolean;code?:string;reservation_id?:string;expires_at?:string;plan?:string;price_idr?:number;provider_order_id?:string;transaction_id?:string;provider_state?:string;created?:boolean;qr_image_url?:string|null;live_payment?:boolean;payment_authorized?:boolean;promotion_activated?:boolean;provider_method?:string};
export default function QrisTest(){
 const [busy,setBusy]=useState(false),[report,setReport]=useState(''),[qr,setQr]=useState(''),[message,setMessage]=useState('');const lock=useRef(false);
 async function post(path:string,body:object){const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});return {http:r.status,data:await r.json() as Result};}
 async function run(generate:boolean){if(lock.current)return;lock.current=true;setBusy(true);setMessage('Memeriksa order Sandbox...');setQr('');const out:Record<string,unknown>={revision:'V15.2.1_STEP15C4B2_SELLER_QRIS_GATEWAY',result:'FAIL'};
  try{
   let a=await post('/api/cabuci-seller-qris-test',{operation:'status'});out.preflight=a;
   if(generate&&a.http===404&&a.data.code==='no_prepared_order'){
    let id:string;
    if(Date.parse(OLD_EXP)>Date.now()+3000){id=OLD;}else{
     let nonce=sessionStorage.getItem(KEY);if(!nonce){nonce=crypto.randomUUID();sessionStorage.setItem(KEY,nonce);}
     const r=await post('/api/cabuci-promotion-checkout',{listing_id:PILOT,plan:'daily',nonce});out.reservation=r;
     if(r.http!==200||r.data.ok!==true||r.data.price_idr!==5000||r.data.plan!=='daily'||typeof r.data.reservation_id!=='string'){if(r.data.code==='reservation_expired')sessionStorage.removeItem(KEY);throw Error(r.data.code||'reservation_failed');}id=r.data.reservation_id;
    }
    a=await post('/api/cabuci-seller-qris-test',{operation:'generate',reservation_id:id});out.generation=a;
   }
   if(a.http!==200||a.data.ok!==true||a.data.price_idr!==5000||a.data.plan!=='daily'||a.data.live_payment!==false||a.data.payment_authorized!==false||a.data.promotion_activated!==false||!a.data.provider_order_id||!a.data.transaction_id)throw Error(a.data.code||'gateway_response_invalid');
   const b=await post('/api/cabuci-seller-qris-test',{operation:'status'});out.status=b;
   out.same_order_status_pass=b.http===200&&b.data.ok===true&&b.data.provider_method==='status'&&b.data.created===false&&b.data.provider_order_id===a.data.provider_order_id&&b.data.transaction_id===a.data.transaction_id&&b.data.price_idr===a.data.price_idr&&b.data.payment_authorized===false&&b.data.live_payment===false&&b.data.promotion_activated===false;
   if(!out.same_order_status_pass)throw Error('status_reconciliation_required');
   if(b.data.provider_state!=='pending'||typeof b.data.qr_image_url!=='string'||!/^https:\/\/api\.sandbox\.midtrans\.com\/v2\/qris\/[A-Za-z0-9-]+\/qr-code$/.test(b.data.qr_image_url))throw Error('pending_qr_not_available');
   setQr(b.data.qr_image_url);out.result='PASS';setMessage('QRIS Sandbox berhasil. Jangan lakukan pembayaran dulu.');
  }catch(e){out.error=e instanceof Error?e.message:'test_failed';setMessage('Pengujian belum selesai. Gunakan cek status; jangan membuat order pengganti.');}finally{setReport(JSON.stringify(out,null,2));setBusy(false);lock.current=false;}
 }
 return <main style={{maxWidth:448,margin:'24px auto',padding:16,fontFamily:'Arial,sans-serif',color:'#18243a'}}><h1 style={{fontSize:21}}>CABUCI — QRIS Sandbox Seller</h1><p>Uji internal · TEST CABUCI PROMOSI SELLER</p><p>Sundul Harian · Rp5.000</p><p>Hanya Sandbox. Jangan bayar atau gunakan aplikasi pembayaran nyata. Promosi tidak diaktifkan.</p><button type="button" disabled={busy} onClick={()=>void run(true)} style={{width:'100%',padding:12,background:'#075de0',color:'white',border:0,borderRadius:8,fontWeight:600}}>Buat QRIS Sandbox</button><button type="button" disabled={busy} onClick={()=>void run(false)} style={{width:'100%',padding:12,marginTop:8,border:'1px solid #cad5e3',background:'white',borderRadius:8}}>Cek status order</button><p role="status">{message}</p>{qr&&<><img src={qr} width={220} height={220} alt="QRIS Sandbox — jangan bayar" style={{display:'block',margin:'12px auto'}}/><a href={qr} target="_blank" rel="noreferrer">Buka QRIS Sandbox</a></>}<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f1f5f9',padding:12,fontSize:12}}>{report}</pre></main>;
}
