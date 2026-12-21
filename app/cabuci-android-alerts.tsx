'use client';
import {useEffect,useRef,useState} from 'react';

type Port={postMessage:(s:string)=>void;onmessage:((e:{data:string})=>void)|null};
function port(){return (window as Window & {CabuciAndroid?:Port}).CabuciAndroid;}
async function api(account:string, action:string,signal:AbortSignal, extra:object={}){
 const response=await fetch('/api/cabuci-push-web',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({account_id:account,action,...extra})});
 const d=await response.json();
 if(!response.ok||d?.ok!==true)throw Error(response.status===403?'consent':'server');
 return d.enabled===true;
}
function exchange(p:Port,id:string,signal:AbortSignal,cmd:string,expected:string){
 return new Promise<string>((resolve,reject)=>{
   let done=false;
   const end=(s?:string)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);if(p.onmessage===receive)p.onmessage=null;if(s)resolve(s);else reject(Error('timeout'));};
   const receive=(e:{data:string})=>{const [ref,k,v]=e.data.split('|');if(ref!==id)return;if(k==='error')end();else if(k===expected)end(v);};
   const abort=()=>end();
   const timer=setTimeout(abort,expected==='status'?4000:42000);
   signal.addEventListener('abort',abort,{once:true});p.onmessage=receive;
   if(signal.aborted){abort();return;}
   if(cmd)p.postMessage(cmd+':'+id);
 });
}
export function AndroidAlerts({accountId}:{accountId:string}){
 const [mode,setMode]=useState('checking'),[message,setMessage]=useState('');
 const active=useRef<AbortController|null>(null);
 async function run(action:string){
   const p=port();if(!p||active.current)return;
   const id=crypto.randomUUID(),c=new AbortController(),signal=c.signal;
   active.current=c;setMode('checking');setMessage('');
   const timeout=setTimeout(()=>c.abort(),60000);
   try{
     if(action==='disable'){
       await api(accountId,'revoke',signal);if(!signal.aborted)setMode('off');return;
     }
     const state=await exchange(p,id,signal,'status','status');
     if(state==='blocked'){
       if(action==='enable')p.postMessage('settings:'+id);
       if(!signal.aborted)setMode('blocked');return;
     }
     if(action==='check'){
       const enabled=await api(accountId,'status',signal);
       if(!signal.aborted)setMode(enabled?(state==='refresh'?'refresh':'on'):'off');return;
     }
     const token=await exchange(p,id,signal,'begin','token');
     if(!/^[A-Za-z0-9_:.~-]{20,4096}$/.test(token))throw Error('token');
     setMessage('Memverifikasi perangkat. Tetap di halaman ini.');
     const args={id,token,accepted:true};
     const [,proof]=await Promise.all([api(accountId,'challenge',signal,args),exchange(p,id,signal,'','proof')]);
     if(!/^[a-f0-9]{64}$/.test(proof)||!(await api(accountId,'confirm',signal,{...args,proof})))throw Error('confirm');
     if(!signal.aborted){p.postMessage('confirmed:'+id);setMode('on');setMessage('Perangkat terdaftar.');}
   }catch(e){
     if(active.current===c){setMode('retry');setMessage(e instanceof Error&&e.message==='consent'?'Periksa akun dan setujui panduan privasi di Chat.':'Verifikasi belum selesai. Periksa koneksi dan coba lagi.');}
   }finally{
     clearTimeout(timeout);c.abort();if(active.current===c)active.current=null;
     try{p.postMessage('cancel:'+id);}catch{}
   }
 }
 useEffect(()=>{
   const refresh=()=>{if(!document.hidden)void run('check');};
   refresh();window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
   return()=>{const old=active.current;active.current=null;old?.abort();window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[accountId]);
 return <section className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
   <h3 className="font-bold text-sm">Notifikasi pesan</h3>
   <p className="text-xs text-slate-600" role="status">{message||(mode==='on'?'Notifikasi aktif di perangkat ini.':mode==='blocked'?'Izinkan notifikasi di Android, lalu aktifkan pesan.':mode==='refresh'?'Perangkat perlu diverifikasi kembali.':mode==='checking'?'Memeriksa perangkat…':'Terima pemberitahuan saat ada pesan baru.')}</p>
   <button type="button" disabled={mode==='checking'} className="w-full rounded-xl bg-blue-600 text-white py-2.5 text-sm font-semibold disabled:opacity-50" onClick={()=>void run(mode==='on'?'disable':mode==='retry'?'check':'enable')}>{mode==='on'?'Nonaktifkan notifikasi':mode==='blocked'?'Izinkan notifikasi':mode==='checking'?'Memproses…':mode==='retry'?'Coba lagi':'Aktifkan notifikasi'}</button>
 </section>;
}
