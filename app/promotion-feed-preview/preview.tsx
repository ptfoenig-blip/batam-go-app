'use client';
import {EmojiField} from "../cabuci-emoji";
import {useEffect,useState} from 'react';
import SliderLab from './lab';
type Item={id:string;title:string;category:string;district:string;price_idr:number;published_at:string;preview_rank:number;preview_badge:string|null};
type Data={items:Item[];observed_at:string;search_order_preserved:boolean};
const cats=['properti','otomotif','elektronik','perkakas','lainnya'];
const districts=['batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang'];
const label=(s:string)=>s.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
const money=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
export default function Preview(){
 const [category,setCategory]=useState(''),[district,setDistrict]=useState(''),[search,setSearch]=useState('');
 const [query,setQuery]=useState(''),[revision,setRevision]=useState(0),[data,setData]=useState<Data|null>(null),[message,setMessage]=useState('Memuat preview…');
 useEffect(()=>{
  let active=true;const c=new AbortController();setData(null);setMessage('Memuat preview…');
  const timeout=window.setTimeout(()=>c.abort(),12000);
  void (async()=>{try{const r=await fetch('/api/cabuci-private-feed-preview'+(query?'?'+query:''),{credentials:'same-origin',cache:'no-store',signal:c.signal});const d=await r.json();if(!active)return;
   if(!r.ok||d.ok!==true||d.authenticated!==true||d.scope!=='preview'||d.sandbox_only!==true||d.public_ranking_enabled!==false||!Array.isArray(d.items)){setMessage(r.status===401?'Masuk ke akun seller terlebih dahulu.':r.status===404?'Preview hanya tersedia untuk pemilik iklan pengujian.':r.status===409?'Jumlah iklan melebihi batas preview.':'Preview belum dapat dimuat.');return;}
   setData(d);setMessage('');
  }catch{if(active)setMessage('Preview belum dapat dimuat.');}finally{window.clearTimeout(timeout);}})();
  return()=>{active=false;c.abort();window.clearTimeout(timeout);};
 },[query,revision]);
 return <main className="min-h-screen bg-slate-100 text-slate-900"><section className="mx-auto min-h-screen max-w-md bg-white p-3 space-y-3">
  <div className="rounded-xl bg-blue-700 p-4 text-white"><a href="/" className="text-sm text-white underline">← Kembali ke CABUCI</a><h1 className="mt-2 text-lg font-bold">Preview urutan iklan</h1><p className="text-xs">Uji coba privat · Tidak memengaruhi beranda publik</p></div>
  <form className="space-y-2 rounded-xl border border-slate-200 p-3" onSubmit={e=>{e.preventDefault();const p=new URLSearchParams();if(category)p.set('category',category);if(district)p.set('district',district);if(search.trim())p.set('search',search.trim());setQuery(p.toString());setRevision(v=>v+1);}}>
   <label className="block text-xs font-semibold">Kategori<select className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Semua kategori</option>{cats.map(x=><option key={x} value={x}>{label(x)}</option>)}</select></label>
   <label className="block text-xs font-semibold">Lokasi<select className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Semua Batam</option>{districts.map(x=><option key={x} value={x}>{label(x)}</option>)}</select></label>
   <label className="block text-xs font-semibold">Cari iklan<EmojiField label="Cari iklan"><input className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" value={search} maxLength={120} onChange={e=>setSearch(e.target.value)} placeholder="Kata kunci"/></EmojiField></label>
   <button type="submit" className="w-full rounded-lg bg-blue-700 p-2 text-sm font-bold text-white">Terapkan / Muat ulang</button>
  </form>
  {message&&<p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
  {data&&<><p className="text-xs text-slate-600">{data.items.length} iklan · {data.search_order_preserved?'Urutan pencarian asli':'Urutan preview promosi'} · Snapshot {new Date(data.observed_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p>
   <div className="grid grid-cols-2 gap-2">{data.items.map((i,n)=><article key={i.id} className="min-w-0 rounded-xl border border-slate-200 p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-1"><span className="text-xs text-slate-500">#{n+1}</span>{i.preview_rank===1&&<span className="rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">↑ SUNDUL</span>}</div><h2 className="break-words text-sm font-bold">{i.title}</h2><p className="mt-1 text-sm font-bold text-blue-700">{money.format(i.price_idr)}</p><p className="text-xs text-slate-500">{label(i.district)} · {label(i.category)}</p></article>)}</div>
   {!data.items.length&&<p className="p-3 text-sm">Tidak ada iklan yang sesuai.</p>}
   <p className="text-xs text-slate-500">Snapshot pengujian tanpa foto dan tanpa pagination. Muat ulang untuk melihat status terbaru.</p></>}
  {data&&<SliderLab/>}
 </section></main>;
}
