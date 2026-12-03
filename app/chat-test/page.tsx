"use client";
import {useEffect,useRef,useState} from "react";
import type {ReactNode} from "react";
// Temporary staging fixture opener. Remove this page after live QC.
const ORIGIN="https://batam-go-app-git-staging-batam-go.vercel.app";
const LISTING_ID="c6b28f41-1965-4ac0-91b7-923523d0b131";
const POLICY="CABUCI_CHAT_SAFETY_1";
const primary="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50";
const secondary="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50";
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
type Stage='loading'|'guest'|'ready'|'seller'|'unavailable'|'opened';
async function post(path:string,body:Record<string,unknown>,signal:AbortSignal){
  if(window.location.origin!==ORIGIN)throw new Error('origin');
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal});
  const data=await r.json().catch(()=>null);return {status:r.status,ok:r.ok&&data?.ok===true,data};
}
function Modal({ title, onClose, children, success = false }: { title: string; onClose: () => void; children: ReactNode; success?: boolean }) {
  const dialog=useRef<HTMLElement>(null);const closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const el=dialog.current;el?.focus();
    const old=document.body.style.overflow;document.body.style.overflow="hidden";
    const handle=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeRef.current();return;}if(e.key!=="Tab"||!el)return;
      const items=Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')).filter(x=>x.getClientRects().length>0);
      if(!items.length){e.preventDefault();el.focus();return;}const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first.focus();}};
    document.addEventListener("keydown",handle,true);return()=>{document.removeEventListener("keydown",handle,true);document.body.style.overflow=old;if(previous?.isConnected)previous.focus();};},[]);
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation" onClick={onClose}>
    <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e)=>e.stopPropagation()} className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl outline-none">
      {!success&&<div className="flex items-center justify-between"><h2 className="font-extrabold">{title}</h2><button type="button" aria-label="Tutup" onClick={onClose} className={secondary}>✕</button></div>}
      {children}
    </section>
  </div>;
}
function ChatSafetyContent(){return <>
          <div className="space-y-3 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-blue-600" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg></div>
            <p className="text-sm text-slate-600">Jaga privasi dan keamanan Anda.</p>
          </div>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3">
            <div className="flex items-start gap-3 py-3"><svg className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><div><h3 className="text-sm font-bold">Lindungi data pribadi</h3><p className="mt-1 text-xs leading-relaxed text-slate-600">Jangan bagikan nomor telepon, email, alamat pribadi, rekening, atau OTP. Gunakan chat CABUCI.</p></div></div>
            <div className="flex items-start gap-3 py-3"><svg className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4m-12-9 2 2 3-4"/></svg><div><h3 className="text-sm font-bold">Periksa barang dahulu</h3><p className="mt-1 text-xs leading-relaxed text-slate-600">Pastikan kondisi barang sebelum membayar. Jangan terburu-buru mentransfer uang.</p></div></div>
            <div className="flex items-start gap-3 py-3"><svg className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg><div><h3 className="text-sm font-bold">Tanggung jawab pengguna</h3><p className="mt-1 text-xs leading-relaxed text-slate-600">CABUCI hanya menyediakan iklan dan chat, bukan layanan pembayaran. Kesepakatan, pembayaran, dan pembagian data pribadi menjadi tanggung jawab pengguna sesuai hukum.</p></div></div>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">Hak pengguna dan kewajiban CABUCI menurut hukum tetap berlaku.</p>
</>;}

export default function ChatTest(){
  const [stage,setStage]=useState<Stage>('loading');
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const actor=useRef('');
  const active=useRef<AbortController|null>(null);
  useEffect(()=>{
    const c=new AbortController();active.current=c;
    void post('/api/cabuci-account-auth',{action:'session'},c.signal).then(r=>{
      if(c.signal.aborted)return;
      if(r.status===401){setStage('guest');return;}
      if(!r.ok||!uuid(r.data?.account?.id)||typeof r.data.account.email!=='string'){setStage('unavailable');return;}
      actor.current=r.data.account.id;
      setStage(r.data.account.email.toLowerCase()==='pt.senju@gmail.com'?'seller':'ready');
    }).catch(()=>{if(!c.signal.aborted)setStage('unavailable');}).finally(()=>{if(active.current===c)active.current=null;});
    return()=>{active.current?.abort();active.current=null;};
  },[]);
  function close(){if(active.current)return;setConsent(false);setError('');}
  async function open(){
    if(stage!=='ready'||!consent||active.current)return;
    const c=new AbortController();active.current=c;setBusy(true);setError('');
    const timeout=window.setTimeout(()=>c.abort(),30000);
    try{
      const s=await post('/api/cabuci-account-auth',{action:'session'},c.signal);
      if(c.signal.aborted)throw new Error('timeout');
      if(s.status===401||(s.ok&&s.data?.account?.id!==actor.current)){setConsent(false);setStage('guest');return;}
      if(!s.ok){setError('Akun belum dapat diverifikasi. Coba lagi.');return;}
      const r=await post('/api/cabuci-chat',{action:'open',listing_id:LISTING_ID,policy_version:POLICY,accepted:true},c.signal);
      if(c.signal.aborted)throw new Error('timeout');
      if(r.status===401){setConsent(false);setStage('guest');return;}
      if(r.status===403){setError('Percakapan tidak dapat dibuka dengan akun ini.');return;}
      if(r.status===429){setError('Terlalu banyak permintaan. Coba lagi nanti.');return;}
      if(!r.ok||!uuid(r.data?.thread_id)||r.data.listing_id!==LISTING_ID||!uuid(r.data.ack_id)||r.data.policy_version!==POLICY||typeof r.data.created!=='boolean'||!Number.isFinite(Date.parse(r.data.expires_at))||Date.parse(r.data.expires_at)<=Date.now())throw new Error('response');
      setConsent(false);setStage('opened');
    }catch{if(active.current===c)setError('Percakapan belum dapat dibuka. Silakan coba lagi.');}
    finally{window.clearTimeout(timeout);if(active.current===c){active.current=null;setBusy(false);}}
  }
  return <main className="min-h-screen bg-slate-100 p-4 flex items-center justify-center text-slate-900">
    <section className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-bold text-blue-600">CABUCI · Uji internal</p>
      <h1 className="text-xl font-extrabold">Uji percakapan</h1>
      {stage==='loading'?<p role="status" className="text-sm text-slate-600">Memeriksa akun…</p>:stage==='guest'?<><p className="text-sm text-slate-600">Masuk dengan akun buyer uji.</p><a className={primary+' block text-center'} href="/account-test">Masuk</a></>:stage==='seller'?<><p className="text-sm text-slate-600">Gunakan akun buyer untuk membuka percakapan ini.</p><a className={primary+' block text-center'} href="/account-test">Kelola akun</a></>:stage==='unavailable'?<><p role="alert" className="text-sm text-slate-600">Akun belum dapat diverifikasi.</p><button className={primary} onClick={()=>window.location.reload()}>Coba lagi</button></>:stage==='opened'?<div className="space-y-4 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl font-bold text-green-700" aria-hidden="true">✓</div><h2 className="font-extrabold">Percakapan siap</h2><p className="text-sm text-slate-600">Buka menu Pesan untuk mulai chat.</p><a href="/" className={primary+' block text-center'}>Kembali ke beranda</a></div>:<><div className="rounded-xl border border-slate-200 p-4"><h2 className="font-bold">CABUCI - Uji Chat Internal</h2><p className="mt-1 text-sm text-slate-600">Iklan pengujian</p></div><button className={primary} onClick={()=>{setError('');setConsent(true);}}>Chat penjual</button></>}
      {stage!=='opened'&&<a href="/" className="block text-center text-sm font-semibold text-blue-600">Kembali ke beranda</a>}
    </section>
    {consent&&stage==='ready'&&<Modal title="Chat Aman" onClose={close}><ChatSafetyContent/>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}<button className={primary} disabled={busy} onClick={open}>{busy?'Memproses…':'Saya paham & lanjutkan'}</button><button className={secondary+' w-full'} disabled={busy} onClick={close}>Batal</button></Modal>}
  </main>;
}
