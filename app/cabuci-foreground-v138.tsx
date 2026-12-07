'use client';
import {useEffect,useState} from 'react';
import {sdk,subscribeCabuciFcm} from './cabuci-push-settings';
import {cabuciNotify} from './cabuci-sonic';
const origin='https://batam-go-app-git-staging-batam-go.vercel.app';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let openThread:{account:string;thread:string}|null=null;
export function useCabuciOpenThread(account:string,thread:string){
 useEffect(()=>{const current={account,thread};openThread=current;return()=>{if(openThread===current)openThread=null;};},[account,thread]);
}
export function CabuciForeground({accountId,onOpen,onOpenRadar}:{accountId:string;onOpen:()=>void;onOpenRadar:()=>void}){
 const [notice,setNotice]=useState<{id:string;radar:boolean}|null>(null);
 useEffect(()=>{
  if(location.origin!==origin||!('Notification' in window)||!('serviceWorker' in navigator))return;
  const controller=new AbortController(),signal=controller.signal;
  let off:(()=>void)|undefined,starting=false,timer=0;
  const pending=new Set<string>(),seen=new Set<string>();
  const visible=()=>!signal.aborted&&document.visibilityState==='visible'&&document.hasFocus()&&Notification.permission==='granted';
  const receive=async(id:string,radar:boolean)=>{
   if(!visible()||pending.has(id)||seen.has(id)||pending.size>=8)return;
   pending.add(id);
   try{
    const r=await fetch(radar?'/api/cabuci-radar':'/api/cabuci-push-web',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'foreground',account_id:accountId,id}),signal});
    if(!r.ok||!visible())return;
    const d=await r.json();if(!visible()||d?.ok!==true||(!radar&&(typeof d.thread_id!=='string'||!uuid.test(d.thread_id)||!Number.isSafeInteger(d.message_no)||d.message_no<1)))return;
    if(!radar&&openThread?.account===accountId&&openThread.thread===d.thread_id)return; // polling handles the active chat
    // A focused tab alone shows the toast. Sonic helper shares the exact chat polling deduplication key.
    const show=()=>{if(!visible()||(!radar&&openThread?.account===accountId&&openThread.thread===d.thread_id))return;
     const key='cabuci-foreground-v138:'+accountId;let ids:string[]=[];
     try{const old=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(old))ids=old.filter(x=>typeof x==='string'&&uuid.test(x)).slice(-99);}catch{}
     if(ids.includes(id)||seen.has(id))return;
     seen.add(id);if(seen.size>100)seen.delete(seen.values().next().value!);
     try{localStorage.setItem(key,JSON.stringify([...ids,id]));}catch{}
     if(radar)cabuciNotify('radar','radar:'+accountId+':'+id);else cabuciNotify('chat','in:'+accountId+':'+d.thread_id,d.message_no);
     window.dispatchEvent(new CustomEvent("cabuci-verified-notice-v141",{detail:{accountId,id,radar,at:Date.now()}}));
     setNotice({id,radar});window.clearTimeout(timer);timer=window.setTimeout(()=>setNotice(null),6000);
    };
    if(navigator.locks)await navigator.locks.request('cabuci-foreground-v138',show);else show();
   }catch{}finally{pending.delete(id);}
  };
  async function start(){
   if(signal.aborted||off||starting||Notification.permission!=='granted')return;
   starting=true;
   try{const {m,messaging}=await sdk();if(signal.aborted)return;off=subscribeCabuciFcm(m,messaging,p=>{if((p.data?.kind==='cabuci_chat'||p.data?.kind==='cabuci_radar')&&typeof p.data.notification_id==='string'&&uuid.test(p.data.notification_id))void receive(p.data.notification_id,p.data.kind==='cabuci_radar');});}catch{}finally{starting=false;}
  }
  const change=()=>{if(Notification.permission!=='granted'){off?.();off=undefined;setNotice(null);}else void start();};
  void start();window.addEventListener('cabuci-push-enrollment-changed',change);window.addEventListener('focus',change);
  return()=>{controller.abort();off?.();window.clearTimeout(timer);window.removeEventListener('cabuci-push-enrollment-changed',change);window.removeEventListener('focus',change);};
 },[accountId]);
 if(!notice)return null;
 return <aside role="status" aria-live="polite" className="fixed z-[120] top-3 left-1/2 w-[calc(100%-24px)] max-w-[420px] -translate-x-1/2 rounded-2xl border border-blue-100 bg-white p-3 shadow-xl flex items-center gap-3"><div className="min-w-0 flex-1"><p className="font-bold text-sm text-blue-700">{notice.radar?'Barang incaranmu ditemukan!':'Pesan baru di CABUCI'}</p><p className="text-xs text-slate-600">{notice.radar?'Ada barang baru yang sesuai dengan Radar kamu.':'Anda menerima pesan baru.'}</p></div><button type="button" className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white" onClick={()=>{setNotice(null);if(notice.radar)onOpenRadar();else onOpen();}}>{notice.radar?'Lihat Radar':'Buka Pesan'}</button><button type="button" aria-label="Tutup notifikasi" className="px-2 text-slate-600" onClick={()=>setNotice(null)}>×</button></aside>;
}
