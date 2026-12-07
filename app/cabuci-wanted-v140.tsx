'use client';
import {useEffect,useRef,useState} from 'react';
import type {FormEvent,ReactNode} from 'react';
import {WantedOfferActions,WantedSentOffers} from './cabuci-wanted-offers-v140';
const cats={properti:'Properti',otomotif:'Otomotif',elektronik:'Elektronik',perkakas:'Perkakas',lainnya:'Lainnya'};
const districts={all:'Semua Batam','batam-kota':'Batam Kota','batu-aji':'Batu Aji','batu-ampar':'Batu Ampar','belakang-padang':'Belakang Padang',bengkong:'Bengkong',bulang:'Bulang',galang:'Galang','lubuk-baja':'Lubuk Baja',nongsa:'Nongsa',sagulung:'Sagulung','sei-beduk':'Sei Beduk',sekupang:'Sekupang'};
const states={pending:'Menunggu review',approved:'Tayang',rejected:'Ditolak',withdrawn:'Ditarik',expired:'Kedaluwarsa'};
type Item={id:string;title:string;description:string;category:keyof typeof cats;district:keyof typeof districts;max_price_idr:number|null;created_at:string;expires_at:string;state?:keyof typeof states};
const panel='space-y-3 rounded-2xl border border-slate-200 bg-white p-4';
const field='mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm';
const primary='rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50';
const secondary='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50';
const own=(o:object,k:unknown)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
function valid(x:Item,mine:boolean){return !!x&&typeof x.id==='string'&&/^[0-9a-f-]{36}$/i.test(x.id)&&typeof x.title==='string'&&typeof x.description==='string'&&own(cats,x.category)&&own(districts,x.district)&&(x.max_price_idr===null||Number.isSafeInteger(x.max_price_idr)&&x.max_price_idr>0)&&typeof x.created_at==='string'&&Number.isFinite(Date.parse(x.created_at))&&typeof x.expires_at==='string'&&Number.isFinite(Date.parse(x.expires_at))&&(!mine||own(states,x.state));}
async function request(action:string,extra:object,signal:AbortSignal){const r=await fetch('/api/cabuci-wanted',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra}),signal});const d=await r.json().catch(()=>null);if(!r.ok||d?.ok!==true)throw Error(typeof d?.error==='string'&&d.error.length<180?d.error:'Wanted belum tersedia.');return d;}
function Board({accountId,onLogin,onOpen}:{accountId:string|null;onLogin:()=>void;onOpen:(id:string)=>void}){
 const [view,setView]=useState<'feed'|'mine'>('feed'),[items,setItems]=useState<Item[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[ready,setReady]=useState(false),[more,setMore]=useState(false);
 const [filterCat,setFilterCat]=useState('semua'),[filterDistrict,setFilterDistrict]=useState('all');
 const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[category,setCategory]=useState('elektronik'),[district,setDistrict]=useState('all'),[price,setPrice]=useState(''),[confirm,setConfirm]=useState<string|null>(null);
 const current=useRef<AbortController|null>(null);
 async function perform(action:'feed'|'list'|'create'|'withdraw',append=false,id?:string){
  if(current.current)return;const c=new AbortController();current.current=c;setBusy(true);setMessage('');
  try{
   const last=append?items[items.length-1]:null;
   const filters={category:filterCat,district:filterDistrict,before_at:last?.created_at??null,before_id:last?.id??null};
   if(action==='create'||action==='withdraw'){
    if(!accountId)throw Error('Silakan masuk.');
    const d=await request(action,action==='create'?{account_id:accountId,title:title.trim(),description:description.trim(),category,district,max_price_idr:price===''?null:Number(price)}:{account_id:accountId,id},c.signal);
    if(c.signal.aborted)return;
    if(action==='create'){setTitle('');setDescription('');setPrice('');setMessage(d.created?'Permintaan dikirim untuk review.':'Permintaan ini sudah tersimpan.');}else{setConfirm(null);setMessage(d.changed?'Permintaan ditarik.':'Permintaan sudah tidak aktif.');}
   }
   const d=await request(action==='feed'?'feed':'list',action==='feed'?filters:{account_id:accountId},c.signal);if(c.signal.aborted)return;
   if(!Array.isArray(d.items)||!d.items.every((x:Item)=>valid(x,action!=='feed')))throw Error('Data Wanted belum tersedia.');
   setItems(prev=>append?[...prev,...d.items.filter((x:Item)=>!prev.some(p=>p.id===x.id))]:d.items);setMore(action==='feed'&&d.items.length===30);setReady(true);
  }catch(e){if(!c.signal.aborted){setReady(false);setItems([]);setMore(false);setMessage(e instanceof Error?e.message:'Wanted belum tersedia.');}}
  finally{if(current.current===c){current.current=null;if(!c.signal.aborted)setBusy(false);}}
 }
 useEffect(()=>{setItems([]);setReady(false);setMore(false);setConfirm(null);void perform(view==='feed'?'feed':'list');return()=>{current.current?.abort();current.current=null;}; // eslint-disable-next-line react-hooks/exhaustive-deps
 },[view,filterCat,filterDistrict,accountId]);
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!accountId||busy||!ready)return;const n=price===''?null:Number(price);if(title.trim().length<3||(n!==null&&(!Number.isSafeInteger(n)||n<1||n>999999999999999))){setMessage('Periksa judul dan budget.');return;}void perform('create');}
 return <div className="space-y-3">
  <section className="rounded-2xl bg-gradient-to-r from-sky-500 to-violet-600 p-4 text-white"><h2 className="text-xl font-extrabold">CABUCI Wanted</h2><p className="mt-1 text-sm">Umumkan barang yang kamu cari.</p></section>
  <div className="flex gap-2"><button type="button" className={(view==='feed'?primary:secondary)+' flex-1'} onClick={()=>setView('feed')}>Barang dicari</button><button type="button" className={(view==='mine'?primary:secondary)+' flex-1'} onClick={()=>accountId?setView('mine'):onLogin()}>Permintaan saya</button></div>
  {view==='feed'?<section className={panel}><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold">Kategori<select className={field} value={filterCat} onChange={e=>setFilterCat(e.target.value)}><option value="semua">Semua kategori</option>{Object.entries(cats).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="text-xs font-bold">Lokasi<select className={field} value={filterDistrict} onChange={e=>setFilterDistrict(e.target.value)}>{Object.entries(districts).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div><button type="button" className={primary+' w-full'} onClick={()=>accountId?setView('mine'):onLogin()}>+ Buat permintaan barang</button></section>:<form onSubmit={submit} className={panel}><h3 className="font-bold">Barang yang kamu cari</h3><label className="block text-xs font-bold">Judul<input className={field} value={title} onChange={e=>setTitle(e.target.value)} minLength={3} maxLength={100} required placeholder="Contoh: Dicari iPhone 13"/></label><label className="block text-xs font-bold">Deskripsi (opsional)<textarea className={field} value={description} onChange={e=>setDescription(e.target.value.replace(/[\r\n]/g,' '))} maxLength={500} rows={3} placeholder="Kondisi atau spesifikasi barang"/></label><label className="block text-xs font-bold">Kategori<select className={field} value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(cats).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="block text-xs font-bold">Lokasi<select className={field} value={district} onChange={e=>setDistrict(e.target.value)}>{Object.entries(districts).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="block text-xs font-bold">Budget maksimum (opsional)<input className={field} inputMode="numeric" value={price} onChange={e=>setPrice(e.target.value.replace(/[^0-9]/g,'').slice(0,15))} placeholder="Rp"/></label><p className="text-xs text-slate-500">Jangan cantumkan kontak pribadi. Permintaan ditinjau sebelum tayang dan berlaku selama 30 hari sejak dibuat.</p><button className={primary+' w-full'} disabled={busy||!ready}>Kirim permintaan</button></form>}
  {message&&<p role="status" className="text-sm text-slate-600">{message}</p>}{busy&&<p role="status" className="text-sm text-slate-500">Memuat…</p>}{!ready&&!busy&&<button type="button" className={secondary+' w-full'} onClick={()=>void perform(view==='feed'?'feed':'list')}>Coba lagi</button>}
  {ready&&items.length===0&&<p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{view==='feed'?'Belum ada permintaan barang yang sesuai.':'Belum ada permintaan kamu.'}</p>}
  {accountId&&view==='feed'&&<WantedSentOffers accountId={accountId} onOpen={onOpen}/>}
  {ready&&items.map(x=><section key={x.id} className={panel}>{view==='mine'&&x.state&&<span className="text-xs font-bold text-blue-700">{states[x.state]}</span>}<h3 className="break-words font-extrabold">{x.title}</h3><p className="text-xs text-slate-500">{cats[x.category]} · {districts[x.district]}</p>{x.description&&<p className="break-words text-sm">{x.description}</p>}<p className="text-sm font-bold text-blue-700">{x.max_price_idr===null?'Budget fleksibel':'Maks. Rp '+x.max_price_idr.toLocaleString('id-ID')}</p><p className="text-xs text-slate-500">Berlaku hingga {new Date(x.expires_at).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta'})}</p>{view==='mine'&&(x.state==='pending'||x.state==='approved')&&(confirm===x.id?<div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm(null)}>Batal</button><button type="button" className={secondary+' text-red-600'} disabled={busy} onClick={()=>void perform('withdraw',false,x.id)}>Ya, tarik permintaan</button></div>:<button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm(x.id)}>Tarik permintaan</button>)}{(view==='feed'||x.state==='approved')&&<WantedOfferActions mine={view==='mine'} wanted={x} accountId={accountId} onLogin={onLogin} onOpen={onOpen}/>}</section>)}
  {ready&&more&&<button type="button" className={secondary+' w-full'} disabled={busy} onClick={()=>void perform('feed',true)}>Muat lainnya</button>}
 </div>;
}
export function CabuciRadarWanted({children,accountId,onLogin,onOpen}:{children:ReactNode;accountId:string|null;onLogin:()=>void;onOpen:(id:string)=>void}){
 const [tab,setTab]=useState<'radar'|'wanted'>(accountId?'radar':'wanted');
 return <div className="space-y-3"><div className="grid grid-cols-2 gap-2" aria-label="Radar dan Wanted"><button type="button" aria-pressed={tab==='radar'} className={tab==='radar'?primary:secondary} onClick={()=>setTab('radar')}>Radar</button><button type="button" aria-pressed={tab==='wanted'} className={tab==='wanted'?primary:secondary} onClick={()=>setTab('wanted')}>Wanted</button></div>{tab==='radar'?children:<Board key={accountId??'guest'} accountId={accountId} onLogin={onLogin} onOpen={onOpen}/>}</div>;
}
