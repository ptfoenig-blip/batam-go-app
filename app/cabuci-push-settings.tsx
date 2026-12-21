'use client';
import {useEffect,useRef,useState} from 'react';
import type {MessagePayload,Messaging} from 'firebase/messaging';
import {firebaseConfig,vapidKey} from './cabuci-fcm-config-v138';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
async function request(accountId:string,action:string,extra:object={},signal?:AbortSignal){
 const r=await fetch('/api/cabuci-push-web',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,account_id:accountId,...extra}),signal});
 const d=await r.json().catch(()=>null);if(!r.ok||d?.ok!==true)throw Error(typeof d?.error==='string'?d.error:'Notifikasi belum tersedia.');return d;
}
export async function sdk(){const [app,m]=await Promise.all([import('firebase/app'),import('firebase/messaging')]);if(!await m.isSupported())throw Error('Browser ini belum mendukung notifikasi.');const a=app.getApps().find(x=>x.name==='cabuci-push-preview')??app.initializeApp(firebaseConfig,'cabuci-push-preview');return {m,messaging:m.getMessaging(a)};}
// One Firebase callback per instance; enrollment and foreground subscribers coexist.
const listeners=new Set<(p:MessagePayload)=>void>();
let detach:(()=>void)|undefined;
export function subscribeCabuciFcm(m:typeof import('firebase/messaging'),messaging:Messaging,listener:(p:MessagePayload)=>void){
 listeners.add(listener);
 try{if(!detach)detach=m.onMessage(messaging,p=>{for(const cb of [...listeners]){try{cb(p);}catch{}}});}
 catch(e){listeners.delete(listener);throw e;}
 return ()=>{listeners.delete(listener);if(!listeners.size){detach?.();detach=undefined;}};
}
async function worker(){
 const reg=await navigator.serviceWorker.register('/cabuci-fcm-sw.js',{scope:'/cabuci-push/'});
 if(reg.active)return reg;
 const w=reg.installing??reg.waiting;if(!w)throw Error('Notifikasi belum siap.');
 await new Promise<void>((resolve,reject)=>{const finish=(err?:Error)=>{clearTimeout(timer);w.removeEventListener('statechange',check);err?reject(err):resolve();};const check=()=>{if(w.state==='activated')finish();else if(w.state==='redundant')finish(Error('Notifikasi belum siap.'));};const timer=window.setTimeout(()=>finish(Error('Notifikasi belum siap. Coba lagi.')),15000);w.addEventListener('statechange',check);check();});return reg;
}
import {AndroidAlerts} from './cabuci-android-alerts';
export function CabuciPushSettings({accountId}:{accountId:string}){
 const [native,setNative]=useState<boolean|null>(null);
 useEffect(()=>setNative(location.origin===ORIGIN&&'CabuciAndroid' in window),[]);
 if(native===null)return null;
 return native?<AndroidAlerts key={accountId} accountId={accountId}/>:<BrowserAlerts accountId={accountId}/>;
}
function BrowserAlerts({accountId}:{accountId:string}){
 const [available,setAvailable]=useState(false),[enabled,setEnabled]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');const active=useRef<AbortController|null>(null),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;setAvailable(location.origin===ORIGIN);const c=new AbortController();if(location.origin===ORIGIN)void request(accountId,'status',{},c.signal).then(async d=>{if(c.signal.aborted)return;if(d.enabled===true&&('Notification' in window)&&Notification.permission!=='granted'){await request(accountId,'revoke',{},c.signal);if(!c.signal.aborted)setEnabled(false);}else setEnabled(d.enabled===true);}).catch(()=>{if(!c.signal.aborted){setEnabled(null);setMessage('Pengaturan notifikasi belum dapat dimuat.');}});return()=>{mounted.current=false;c.abort();active.current?.abort();};},[accountId]);
 async function enable(){
  if(active.current||!available)return;const c=new AbortController();active.current=c;setBusy(true);setMessage('Menyiapkan notifikasi…');const started=performance.now();let last=started;const timings:Record<string,number>={};const mark=(phase:string)=>{const now=performance.now();timings[phase]=Math.round(now-last);last=now;};let unsubscribe:(()=>void)|undefined;let timer=0;
  try{
   if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))throw Error('Browser ini belum mendukung notifikasi.');
   if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw Error('Izin notifikasi belum diberikan.');
   mark('permission');const [{m,messaging},reg]=await Promise.all([sdk(),worker()]);mark('sdk_worker');if(c.signal.aborted)throw Error('Dibatalkan.');const token=await m.getToken(messaging,{vapidKey,serviceWorkerRegistration:reg});mark('fcm_token');if(!token||c.signal.aborted)throw Error('Perangkat belum siap.');
   const id=crypto.randomUUID();let deliver:(proof:string)=>void=()=>{};const received=new Promise<string>(resolve=>{deliver=resolve;});
   unsubscribe=subscribeCabuciFcm(m,messaging,p=>{if(p.data?.kind==='cabuci_enrollment'&&p.data.challenge_id===id&&typeof p.data.proof==='string'&&/^[0-9a-f]{64}$/.test(p.data.proof))deliver(p.data.proof);});
   setMessage('Memverifikasi perangkat. Tetap di halaman ini.');await request(accountId,'challenge',{id,token,accepted:true},c.signal);mark('challenge_request');
   const proof=await Promise.race([received,new Promise<string>((_,reject)=>{timer=window.setTimeout(()=>reject(Error('Verifikasi belum diterima. Coba lagi.')),35000);c.signal.addEventListener('abort',()=>reject(Error('Dibatalkan.')),{once:true});})]);
   mark('proof_wait');if(c.signal.aborted)throw Error('Dibatalkan.');const d=await request(accountId,'confirm',{id,token,proof,accepted:true},c.signal);mark('confirm');
   if(!c.signal.aborted){setEnabled(d.enabled===true);setMessage('Perangkat terdaftar.');window.dispatchEvent(new Event('cabuci-push-enrollment-changed'));}
  }catch(e){if(!c.signal.aborted)setMessage(e instanceof Error&&/^(Browser ini|Izin notifikasi|Notifikasi belum|Perangkat belum|Verifikasi belum|Verifikasi terlalu|Setujui panduan|Perangkat atau sesi|Sesi akun|Permintaan tidak)/.test(e.message)&&e.message.length<180?e.message:'Perangkat belum dapat diverifikasi.');}
  finally{console.info('[CABUCI V13.8 enrollment timing ms]',{...timings,total:Math.round(performance.now()-started)});unsubscribe?.();clearTimeout(timer);if(active.current===c)active.current=null;if(mounted.current)setBusy(false);}
 }
 async function disable(){if(active.current)return;const c=new AbortController();active.current=c;setBusy(true);setMessage('');try{await request(accountId,'revoke',{},c.signal);if(!c.signal.aborted){setEnabled(false);setMessage('Notifikasi perangkat dinonaktifkan.');window.dispatchEvent(new Event('cabuci-push-enrollment-changed'));}}catch{if(!c.signal.aborted)setMessage('Belum dapat dinonaktifkan. Coba lagi.');}finally{if(active.current===c)active.current=null;if(mounted.current)setBusy(false);}}
 if(!available)return null;
 return <section className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"><h3 className="font-bold text-sm">Notifikasi perangkat</h3><p className="text-xs text-slate-600">Dapatkan pemberitahuan pesan baru. Anda dapat menonaktifkannya kapan saja.</p><p className="text-xs font-medium text-slate-600">{enabled===true?'Perangkat terdaftar':enabled===false?'Belum diaktifkan':'Status belum diketahui'}</p><button type="button" disabled={busy} className="w-full rounded-xl bg-blue-600 text-white py-2.5 text-sm font-semibold disabled:opacity-50" onClick={()=>void (enabled===true?disable():enable())}>{busy?'Memproses…':enabled===true?'Nonaktifkan notifikasi':'Aktifkan notifikasi'}</button>{message&&<p role="status" className="text-xs text-slate-600">{message}</p>}</section>;
}
