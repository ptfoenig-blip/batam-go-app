'use client';
import {EmojiField} from "./cabuci-emoji";
import {useEffect,useRef,useState} from 'react';
import type {FormEvent} from 'react';
const categories={semua:'Semua kategori',properti:'Properti',otomotif:'Otomotif',elektronik:'Elektronik',perkakas:'Perkakas',lainnya:'Lainnya'};
const districts={all:'Semua Batam','batam-kota':'Batam Kota','batu-aji':'Batu Aji','batu-ampar':'Batu Ampar','belakang-padang':'Belakang Padang',bengkong:'Bengkong',bulang:'Bulang',galang:'Galang','lubuk-baja':'Lubuk Baja',nongsa:'Nongsa',sagulung:'Sagulung','sei-beduk':'Sei Beduk',sekupang:'Sekupang'};
const field='mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm';
const panel='space-y-3 rounded-2xl border border-slate-200 bg-white p-4';
const primary='rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50';
const secondary='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Rule={id:string;keyword:string;category:keyof typeof categories;district:keyof typeof districts;max_price_idr:number|null;notify_enabled:boolean};
type Match={id:string;title:string;price_idr:number;category:keyof typeof categories;district:keyof typeof districts};
const money=(n:number)=>'Rp '+n.toLocaleString('id-ID');
function validRule(x:Rule){return !!x&&uuid.test(x.id)&&typeof x.keyword==='string'&&typeof x.notify_enabled==='boolean'&&Object.prototype.hasOwnProperty.call(categories,x.category)&&Object.prototype.hasOwnProperty.call(districts,x.district)&&(x.max_price_idr===null||(Number.isSafeInteger(x.max_price_idr)&&x.max_price_idr>0));}
function validMatch(x:Match){return !!x&&uuid.test(x.id)&&typeof x.title==='string'&&Number.isSafeInteger(x.price_idr)&&x.price_idr>0&&Object.prototype.hasOwnProperty.call(categories,x.category)&&Object.prototype.hasOwnProperty.call(districts,x.district);}
async function request(accountId:string,action:string,extra:object,signal:AbortSignal){
 const r=await fetch('/api/cabuci-radar',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,account_id:accountId,...extra}),signal});
 const d=await r.json().catch(()=>null);if(!r.ok||d?.ok!==true)throw Error(typeof d?.error==='string'&&d.error.length<160?d.error:'Radar belum tersedia. Coba lagi.');return d;
}
export function CabuciRadar({accountId,onOpen}:{accountId:string;onOpen:(id:string)=>void}){
 const [rules,setRules]=useState<Rule[]>([]),[keyword,setKeyword]=useState(''),[category,setCategory]=useState<keyof typeof categories>('semua'),[district,setDistrict]=useState<keyof typeof districts>('all'),[price,setPrice]=useState('');
 const [results,setResults]=useState<{id:string;items:Match[]}|null>(null),[busy,setBusy]=useState(true),[ready,setReady]=useState(false),[message,setMessage]=useState(''),[confirm,setConfirm]=useState<string|null>(null);
 const current=useRef<AbortController|null>(null);
 async function perform(action:string,extra:object={}){
  if(current.current)return;
  const c=new AbortController();current.current=c;setBusy(true);setMessage('');
  try{
   const d=await request(accountId,action,extra,c.signal);if(c.signal.aborted)return;
   if(action==='matches'){
    if(!Array.isArray(d.items)||!d.items.every(validMatch))throw Error('Hasil belum tersedia.');setResults({id:(extra as {id:string}).id,items:d.items});return;
   }
   if(action==='save'){setKeyword('');setPrice('');setMessage(d.created?'Radar tersimpan.':'Radar ini sudah tersimpan.');}
   if(action==='notify')setMessage('Pengaturan notifikasi disimpan.');
   if(action==='delete'){setConfirm(null);setResults(null);setMessage('Radar dihapus.');}
   const list=action==='list'?d:await request(accountId,'list',{},c.signal);
   if(c.signal.aborted)return;if(!Array.isArray(list.items)||!list.items.every(validRule))throw Error('Radar belum tersedia.');setRules(list.items);setReady(true);
  }catch(e){if(!c.signal.aborted){setReady(false);setRules([]);setResults(null);setConfirm(null);setMessage(e instanceof Error?e.message:'Radar belum tersedia.');}}
  finally{if(current.current===c){current.current=null;if(!c.signal.aborted)setBusy(false);}}
 }
 useEffect(()=>{void perform('list');return()=>{current.current?.abort();current.current=null;}; // eslint-disable-next-line react-hooks/exhaustive-deps
 },[accountId]);
 function save(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||!ready)return;const max=price===''?null:Number(price);if(keyword.trim().length<2||(max!==null&&(!Number.isSafeInteger(max)||max<1||max>999999999999999))){setMessage('Periksa kata kunci dan budget.');return;}void perform('save',{keyword:keyword.trim(),category,district,max_price_idr:max});}
 return <div className="space-y-3">
  <section className="rounded-2xl bg-gradient-to-r from-teal-500 via-sky-500 to-violet-500 p-4 text-white"><h2 className="text-xl font-extrabold">CABUCI Radar</h2><p className="mt-1 text-sm">Simpan barang incaranmu dan cek iklan yang cocok.</p></section>
  <form onSubmit={save} className={panel}><div className="flex justify-between"><h3 className="font-bold">Barang incaran</h3>{ready&&<span className="text-xs text-slate-500">{rules.length}/20</span>}</div>
   <label className="block text-xs font-semibold">Kata kunci<EmojiField label="Kata kunci"><input className={field} value={keyword} onChange={e=>setKeyword(e.target.value)} required minLength={2} maxLength={120} placeholder="Contoh: iPhone 13"/></EmojiField></label>
   <label className="block text-xs font-semibold">Kategori<select className={field} value={category} onChange={e=>setCategory(e.target.value as keyof typeof categories)}>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label className="block text-xs font-semibold">Lokasi<select className={field} value={district} onChange={e=>setDistrict(e.target.value as keyof typeof districts)}>{Object.entries(districts).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label className="block text-xs font-semibold">Budget maksimum (opsional)<input className={field} value={price} onChange={e=>setPrice(e.target.value.replace(/[^0-9]/g,'').slice(0,15))} inputMode="numeric" placeholder="Rp"/></label>
   <button type="submit" className={primary+' w-full'} disabled={busy||!ready||rules.length>=20}>Simpan Radar</button><p className="text-xs text-slate-500">Pencarian tersimpan di akun Anda. Aktifkan notifikasi pada Radar tersimpan dan perangkat melalui Profil.</p>
  </form>
  {message&&<p role="status" className="text-sm text-slate-600">{message}</p>}{busy&&<p role="status" className="text-sm text-slate-500">Memuat…</p>}{!ready&&!busy&&<button type="button" className={secondary+' w-full'} onClick={()=>void perform('list')}>Coba lagi</button>}
  {ready&&rules.length===0&&<p className="text-sm text-slate-500">Belum ada Radar tersimpan.</p>}
  {ready&&rules.map(r=><section key={r.id} className={panel}><h3 className="font-bold break-words">{r.keyword}</h3><p className="text-xs text-slate-600">{categories[r.category]} · {districts[r.district]}{r.max_price_idr!==null?' · Maks. '+money(r.max_price_idr):''}</p><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={r.notify_enabled} disabled={busy} onChange={e=>void perform('notify',{id:r.id,enabled:e.target.checked})}/> Notifikasi barang ditemukan</label><div className="flex gap-2"><button type="button" className={primary+' flex-1'} disabled={busy} onClick={()=>{setResults(null);void perform('matches',{id:r.id});}}>Cari sekarang</button><button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm(r.id)}>Hapus</button></div>
  {confirm===r.id&&<div className="space-y-2"><p className="text-sm">Hapus Radar ini?</p><div className="flex gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm(null)}>Batal</button><button type="button" className={secondary+' text-red-600'} disabled={busy} onClick={()=>void perform('delete',{id:r.id})}>Ya, hapus</button></div></div>}
  {results?.id===r.id&&<div className="space-y-2 border-t border-slate-100 pt-3"><p className="text-xs font-bold">{results.items.length?`${results.items.length} iklan cocok (maks. 20)`:'Belum ada iklan aktual yang cocok.'}</p>{results.items.map(m=><button key={m.id} type="button" className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-2 text-left" onClick={()=>onOpen(m.id)}><img src={'/api/cabuci-marketplace-photo?listing_id='+m.id+'&position=1'} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover"/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{m.title}</span><span className="block text-sm text-blue-700">{money(m.price_idr)}</span><span className="block text-xs text-slate-500">{districts[m.district]}</span></span></button>)}</div>}
  </section>)}
 </div>;
}
