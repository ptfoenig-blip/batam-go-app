'use client';
import {useEffect,useState} from 'react';
// CABUCI_SONIC_V137: original approved assets, local device preferences only.
const files={chat:'01_CABUCI_Pop.mp3',publish:'02_CABUCI_Glow.mp3',radar:'03_CABUCI_Bounce.mp3',sent:'04_CABUCI_Soft.mp3',app:'05_CABUCI_Signature.mp3'} as const;
type Tone=keyof typeof files;
type Channel="chat"|"app"|"sent";
const toneKey="cabuci-selected-tones-v1";
const channelOf=(t:Tone):Channel=>t==="chat"||t==="sent"?t:"app";
function selectedTones(){
 const result:Partial<Record<Channel,Tone>>={};
 try{const data=JSON.parse(localStorage.getItem(toneKey)||"{}");
 for(const k of ["chat","app","sent"] as const)if(typeof data?.[k]==="string"&&Object.hasOwn(files,data[k]))result[k]=data[k] as Tone;}catch{}
 return result;
}
type Prefs={chat:boolean;app:boolean;sent:boolean;vibration:boolean};
const defaultPrefs:Prefs={chat:true,app:true,sent:false,vibration:true};
const prefKey='cabuci-sonic-settings-v1';
const seenKey='cabuci-sonic-events-v1';
let context:AudioContext|null=null;
let active:AudioBufferSourceNode|null=null;
let generation=0;
const buffers=new Map<Tone,AudioBuffer>();
const pending=new Map<Tone,Promise<AudioBuffer>>();
const memory=new Map<string,number>();
function preferences():Prefs{
 try{const v=JSON.parse(localStorage.getItem(prefKey)||'null');if(v&&typeof v==='object')return {chat:typeof v.chat==='boolean'?v.chat:true,app:typeof v.app==='boolean'?v.app:true,sent:typeof v.sent==='boolean'?v.sent:false,vibration:typeof v.vibration==='boolean'?v.vibration:true};}catch{}
 return {...defaultPrefs};
}
function getContext(){
 if(typeof window==='undefined')return null;
 if(!context){try{const C=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(C)context=new C();}catch{}}
 return context;
}
function unlock(){const c=getContext();if(c&&c.state!=='running')void c.resume().catch(()=>{});}
function stop(){generation++;if(active){try{active.stop();}catch{}active=null;}}
export function useCabuciSoundUnlock(){
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible')stop();};window.addEventListener('pointerdown',unlock,{passive:true,capture:true});window.addEventListener('keydown',unlock,true);document.addEventListener('visibilitychange',hidden);return()=>{window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true);document.removeEventListener('visibilitychange',hidden);stop();};},[]);
}
async function play(tone:Tone,preview=false):Promise<boolean>{
 if(document.visibilityState!=='visible')return false;
 const c=getContext();if(!c)return false;
 if(preview&&c.state!=='running'){try{await c.resume();}catch{return false;}}
 if(c.state!=='running')return false;
 const eventTone=tone;if(!preview)tone=selectedTones()[channelOf(tone)]??tone;
 const id=++generation;
 try{
  let b=buffers.get(tone);
  if(!b){let job=pending.get(tone);if(!job){job=fetch('/cabuci-sounds/'+files[tone],{credentials:'same-origin',cache:'force-cache'}).then(async r=>{if(!r.ok)throw Error('audio');const data=await r.arrayBuffer();if(data.byteLength>16000)throw Error('size');const decoded=await c.decodeAudioData(data);if(decoded.duration>3)throw Error('duration');buffers.set(tone,decoded);return decoded;});pending.set(tone,job);}try{b=await job;}finally{pending.delete(tone);}}
  if(id!==generation||document.visibilityState!=='visible'||c.state!=='running')return false;
  const p=preferences();if(!preview&&!p[channelOf(eventTone)])return false;
  if(active){try{active.stop();}catch{}}
  const source=c.createBufferSource();source.buffer=b;source.connect(c.destination);active=source;source.onended=()=>{if(active===source)active=null;source.disconnect();};source.start();return true;
 }catch{return false;}
}
// Bounded, device-local duplicate suppression. No message text or email is stored.
function claim(key:string,n:number):Promise<boolean>{
 if(!Number.isSafeInteger(n)||n<1||key.length>200)return Promise.resolve(false);
 const go=()=>{let entries:Record<string,number>={};try{const parsed=JSON.parse(localStorage.getItem(seenKey)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))entries=parsed;}catch{}
  if(Math.max(memory.get(key)||0,Number(entries[key])||0)>=n)return false;
  memory.delete(key);memory.set(key,n);while(memory.size>200)memory.delete(memory.keys().next().value!);
  try{delete entries[key];entries[key]=n;localStorage.setItem(seenKey,JSON.stringify(Object.fromEntries(Object.entries(entries).slice(-200))));}catch{}
  return true;};
 // Synchronous storage update minimizes repeats; Web Locks serializes supported tabs.
 if(typeof navigator!=='undefined'&&navigator.locks)return navigator.locks.request('cabuci-sonic-events',go).catch(()=>false);
 return Promise.resolve(go());
}
export function cabuciNotify(tone:Tone,key:string,n=1){
 if(typeof document==='undefined'||document.visibilityState!=='visible')return;
 void (async()=>{if(!(await claim(key,n))||document.visibilityState!=='visible')return;const p=preferences();if(tone==='chat'&&p.vibration){try{navigator.vibrate?.(80);}catch{}}if(tone==='chat'?p.chat:tone==='sent'?p.sent:p.app)await play(tone);})().catch(()=>{});
}
export function CabuciSoundSettings(){
 const [prefs,setPrefs]=useState<Prefs>(defaultPrefs);
 const [channel,choose]=useState<Channel>("chat");
 const [choices,setChoices]=useState<Partial<Record<Channel,Tone>>>({});
 useEffect(()=>{const sync=()=>setChoices(selectedTones());sync();window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);},[]);
 const [notice,setNotice]=useState('');
 useEffect(()=>{setPrefs(preferences());const sync=(event:StorageEvent)=>{if(event.key===prefKey)setPrefs(preferences());};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[]);
 function toggle(key:keyof Prefs){const next={...preferences()};next[key]=!next[key];try{localStorage.setItem(prefKey,JSON.stringify(next));setPrefs(next);setNotice('');if(!next[key])stop();}catch{setNotice('Pengaturan belum dapat disimpan.');}}
 async function preview(tone:Tone){setNotice('');
 try{const next={...selectedTones(),[channel]:tone};localStorage.setItem(toneKey,JSON.stringify(next));setChoices(next);}catch{setNotice("Pilihan nada belum tersimpan.");return;}
 if(!await play(tone,true))setNotice('Suara belum dapat diputar. Periksa volume perangkat.');}
 const rows:{key:keyof Prefs;label:string;detail:string}[]=[{key:'chat',label:'Pesan masuk',detail:'CABUCI Pop'},{key:'app',label:'Notifikasi aplikasi',detail:'CABUCI Signature, Glow & Bounce'},{key:'sent',label:'Pesan terkirim',detail:'CABUCI Soft'},{key:'vibration',label:'Getaran',detail:'Jika didukung perangkat'}];
 const tones:{id:Tone;label:string}[]=[{id:'chat',label:'Pop'},{id:'app',label:'Signature'},{id:'sent',label:'Soft'},{id:'radar',label:'Bounce'},{id:'publish',label:'Glow'}];
 const activeTone=choices[channel]??channel;
 const labelOf=(t:Tone)=>tones.find(x=>x.id===t)?.label;
 return <section aria-label="Suara dan notifikasi" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3"><h3 className="font-extrabold text-slate-900">Suara &amp; Notifikasi</h3><div className="divide-y divide-slate-100">{rows.map(r=><div key={r.key} className="flex items-center gap-3 py-2"><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-900">{r.label}</p><p className="text-xs text-slate-500">{r.key==="vibration"?r.detail:choices[r.key]?"CABUCI "+labelOf(choices[r.key]!):r.detail}</p></div><button type="button" role="switch" aria-label={r.label} aria-checked={prefs[r.key]} onClick={()=>toggle(r.key)} className={'relative h-7 w-12 shrink-0 rounded-full transition-colors '+(prefs[r.key]?'bg-blue-600':'bg-slate-300')}><span className={'absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all '+(prefs[r.key]?'left-6':'left-1')}/></button></div>)}</div><label className="block text-sm font-semibold">Pilih nada untuk<select className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2" value={channel} onChange={e=>{stop();choose(e.target.value as Channel);setNotice("");}}>{rows.slice(0,3).map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label><div className="flex flex-wrap gap-2" role="group" aria-label="Nada CABUCI">{tones.map(t=><button key={t.id} type="button" onClick={()=>void preview(t.id)} aria-pressed={activeTone===t.id} className={"min-h-11 rounded-full border px-3 py-2 text-xs font-semibold "+(activeTone===t.id?"border-blue-900 bg-blue-900 text-white":"border-blue-100 bg-blue-50 text-blue-700")}>{activeTone===t.id?"✓":"▶"} {t.label}</button>)}</div>{notice&&<p role="status" className="text-xs text-slate-600">{notice}</p>}<p className="text-xs text-slate-500">Ketuk nada untuk mendengar dan menyimpan pilihan di aplikasi ini. Suara saat aplikasi tertutup mengikuti pengaturan Android.</p></section>;
}
