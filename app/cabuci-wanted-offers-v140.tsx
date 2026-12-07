'use client';
import {useEffect,useRef,useState} from 'react';
type Cursor={before_at:string;before_id:string};
type Row={id:string;title:string;listing_id?:string;price_idr?:number;category?:string;district?:string;state?:string};
type Wanted={id:string;category:string;district:string;max_price_idr:number|null};
const button='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50';
const primary='rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50';
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
async function request(action:string,accountId:string,extra:object,signal:AbortSignal){const r=await fetch('/api/cabuci-wanted-offers',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,account_id:accountId,...extra}),signal});const d=await r.json().catch(()=>null);if(!r.ok||d?.ok!==true)throw Error(typeof d?.error==='string'&&d.error.length<180?d.error:'Penawaran belum tersedia.');return d;}
function OfferPanel({mode,accountId,wanted,onOpen}:{mode:'candidates'|'received'|'sent';accountId:string;wanted?:Wanted;onOpen:(id:string)=>void}){
 const [rows,setRows]=useState<Row[]>([]),[next,setNext]=useState<Cursor|null>(null),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[notice,setNotice]=useState(''),[selected,setSelected]=useState<string|null>(null);
 const current=useRef<AbortController|null>(null);
 async function load(cursor:Cursor|null=null,action?:'create'|'withdraw',id?:string){
  if(current.current)return;const c=new AbortController();current.current=c;setBusy(true);setNotice('');
  try{
   if(action==='create'){if(!wanted||!uuid(id))throw Error('Pilih iklan.');const d=await request(action,accountId,{wanted_id:wanted.id,listing_id:id},c.signal);if(c.signal.aborted)return;setSelected(null);setNotice(d.created?'Penawaran dikirim.':'Penawaran sudah dikirim.');return;}
   if(action==='withdraw'){if(!uuid(id))return;const d=await request(action,accountId,{offer_id:id},c.signal);if(c.signal.aborted)return;setSelected(null);setNotice(d.changed?'Penawaran ditarik.':'Penawaran sudah tidak aktif.');}
   const d=await request(mode,accountId,{...(mode==='received'?{wanted_id:wanted?.id}:{}),before_at:cursor?.before_at??null,before_id:cursor?.before_id??null},c.signal);if(c.signal.aborted)return;
   if(!Array.isArray(d.items)||!d.items.every((x:Row)=>x&&uuid(x.id)&&typeof x.title==='string'&&(mode==='candidates'||uuid(x.listing_id))))throw Error('Data penawaran belum tersedia.');
   const list:Row[]=mode==='candidates'&&wanted?d.items.filter((x:Row)=>x.category===wanted.category&&(wanted.district==='all'||x.district===wanted.district)&&typeof x.price_idr==='number'&&(wanted.max_price_idr===null||x.price_idr<=wanted.max_price_idr)):d.items;
   setRows(prev=>cursor?[...prev,...list.filter(x=>!prev.some(p=>p.id===x.id))]:list);setNext(d.next&&uuid(d.next.before_id)&&typeof d.next.before_at==='string'?d.next:null);setReady(true);
  }catch(e){if(!c.signal.aborted)setNotice(e instanceof Error?e.message:'Penawaran belum tersedia.');}finally{if(current.current===c){current.current=null;if(!c.signal.aborted)setBusy(false);}}
 }
 useEffect(()=>{void load();return()=>{current.current?.abort();current.current=null;}; // eslint-disable-next-line react-hooks/exhaustive-deps
 },[accountId,mode,wanted?.id]);
 return <div className="space-y-2 rounded-xl border border-slate-200 p-3"><p className="text-sm font-bold">{mode==='candidates'?'Pilih iklan aktif milikmu':mode==='received'?'Penawaran diterima':'Penawaran terkirim'}</p>
 {notice&&<p role="status" className="text-sm text-slate-600">{notice}</p>}{busy&&<p role="status" className="text-xs text-slate-500">Memuat…</p>}
 {!busy&&ready&&!rows.length&&<p className="text-sm text-slate-500">{mode==='candidates'?'Tidak ada iklan yang sesuai pada halaman ini.':'Belum ada penawaran.'}</p>}
 {rows.map(x=><article key={x.id} className="space-y-2 rounded-xl bg-slate-50 p-3"><p className="break-words text-sm font-bold">{x.title}</p>{typeof x.price_idr==='number'&&<p className="text-sm font-bold text-blue-700">Rp {x.price_idr.toLocaleString('id-ID')}</p>}
 {mode==='received'&&<button type="button" className={primary} disabled={busy} onClick={()=>{if(uuid(x.listing_id))onOpen(x.listing_id);}}>Lihat iklan & chat penjual</button>}
 {mode==='sent'&&<p className="text-xs text-slate-500">{x.state==='offered'?'Terkirim':x.state==='withdrawn'?'Ditarik':'Tidak tersedia'}</p>}
 {(mode==='candidates'||mode==='sent'&&x.state==='offered')&&(selected===x.id?<div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={busy} onClick={()=>void load(null,mode==='candidates'?'create':'withdraw',x.id)}>{mode==='candidates'?'Ya, tawarkan':'Ya, tarik'}</button><button type="button" className={button} disabled={busy} onClick={()=>setSelected(null)}>Batal</button></div>:<button type="button" className={button} disabled={busy} onClick={()=>setSelected(x.id)}>{mode==='candidates'?'Tawarkan barang':'Tarik penawaran'}</button>)}
 </article>)}
 {next&&<button type="button" className={button} disabled={busy} onClick={()=>void load(next)}>Muat lainnya</button>}<button type="button" className={button} disabled={busy} onClick={()=>{setSelected(null);void load();}}>Muat ulang</button></div>;
}
export function WantedOfferActions({mine,wanted,accountId,onLogin,onOpen}:{mine:boolean;wanted:Wanted;accountId:string|null;onLogin:()=>void;onOpen:(id:string)=>void}){
 const [open,setOpen]=useState(false);return <><button type="button" className={primary+' w-full'} onClick={()=>accountId?setOpen(v=>!v):onLogin()}>{open?'Tutup penawaran':mine?'Lihat penawaran':'Saya punya barang ini'}</button>{open&&accountId&&<OfferPanel key={accountId+wanted.id} accountId={accountId} wanted={wanted} mode={mine?'received':'candidates'} onOpen={onOpen}/>}</>;
}
export function WantedSentOffers({accountId,onOpen}:{accountId:string;onOpen:(id:string)=>void}){const [open,setOpen]=useState(false);return <section className="space-y-2"><button type="button" className={button+' w-full'} onClick={()=>setOpen(v=>!v)}>{open?'Tutup penawaran terkirim':'Penawaran saya'}</button>{open&&<OfferPanel key={accountId} mode="sent" accountId={accountId} onOpen={onOpen}/>}</section>;}
