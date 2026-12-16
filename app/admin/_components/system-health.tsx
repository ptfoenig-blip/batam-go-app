'use client';
import {useEffect,useRef,useState} from 'react';
import UnifiedController from './unified-controller-v16e';
import type {ControllerNavigation} from './unified-controller-v16e';

type Capacity={database_bytes:number;known_media_bytes:number;media_object_count:number;unknown_size_count:number;database_mib:number;media_mib:number;database_budget_pct:number;known_media_budget_pct:number};
type Policy={optimization_pct:number;high_pct:number;critical_pct:number;cleanup_enabled:boolean};
type Bucket={bucket_id:string;is_public:boolean;known_bytes:number;object_count:number;unknown_size_count:number};
type Job={jobid:number;jobname:string;active:boolean;schedule:string;failures_7d:number;last_run_status:string|null;last_success_at:string|null};
type Cleaner={worker_enabled:boolean|null;expected_scheduler_active:boolean|null;last_dispatch_ok:boolean|null;http_status:number|null;last_failed:number|null;last_removed:number|null;eligible_cancelled_photos:number|null;worker_last_run_at:string|null;dummy_fixture_exists:boolean|null};
type Health={scope:'preview';project_kind:'marketplace'|'commercial';observed_at:string;capacity:Capacity;policy:Policy;buckets:Bucket[];scheduled_jobs:Job[];photo_integrity?:{listing_photo_references:number;missing_listing_photo_objects:number};photo_cleaner?:Cleaner;inventory?:{referenced_keep:number;unresolved_keep:number;missing_references:number};observation?:{registered_objects:number;due_for_review:number;deletion_approved_count:number;earliest_review_at:string|null}};
type Data={marketplace:Health|null;advertising:Health|null};
const nf=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
const fmt=(n:number)=>nf.format(n);
const bytes=(n:number)=>n>=1048576?`${fmt(n/1048576)} MiB`:n>=1024?`${fmt(n/1024)} KiB`:`${fmt(n)} B`;
const date=(s:string|null|undefined)=>s&&Number.isFinite(Date.parse(s))?new Date(s).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'Belum tercatat';
const val=(n:number|null|undefined)=>n==null?'—':fmt(n);
const yes=(b:boolean|null|undefined)=>b==null?'Belum diketahui':b?'Ya':'Tidak';
const box='bg-white border border-slate-200 rounded-lg p-3 min-w-0';
const jobLabels:Record<string,string>={
 'cabuci-preview-push-recovery-v138':'Pemulihan push', 'cabuci-preview-radar-match-v139':'Pencocokan Radar', 'cabuci-preview-radar-push-v139':'Notifikasi Radar', 'cabuci-retention-scan-v15212-market':'Pemindaian retensi Marketplace', 'cabuci-photo-cleaner-s1c3':'Pembersih foto listing', 'cabuci-v151-ai-shadow-hourly-preview':'AI shadow', 'cabuci-retention-scan-v15212-ads':'Pemindaian retensi Advertising', 'cabuci-retention-temp-pilot-v15212':'Retensi sementara', 'cabuci-retention-commercial-v15212':'Retensi komersial', 'cabuci-media-observation-s1d9':'Observasi multimedia'};
function readHealth(v:unknown,kind:Health['project_kind']):Health|null{
 if(!v||typeof v!=='object')return null;
 const r=v as {ok?:boolean;data?:Health};const h=r.data;
 // Gateway validates and allowlists all nested fields before returning them.
 if(r.ok!==true||!h||h.scope!=='preview'||h.project_kind!==kind||!h.capacity||!h.policy||!Array.isArray(h.buckets)||!Array.isArray(h.scheduled_jobs)||!Number.isFinite(Date.parse(h.observed_at)))return null;
 return h;
}
function Metric({label,value,note}:{label:string;value:string|number;note?:string}){return <div className={box}><p className="text-xs text-slate-600">{label}</p><strong className="text-xl tabular-nums break-words">{value}</strong>{note&&<p className="text-xs text-slate-500 mt-1">{note}</p>}</div>;}
function Usage({label,pct,used,budget,policy,unknown=0}:{label:string;pct:number;used:number;budget:number;policy:Policy;unknown?:number}){
 const band=pct>=policy.critical_pct?['Kritis','#b91c1c']:pct>=policy.high_pct?['Tinggi','#c2410c']:pct>=policy.optimization_pct?['Optimasi','#a16207']:['Normal','#15803d'];
 return <div className="space-y-1"><div className="flex flex-wrap justify-between gap-1"><strong>{label}</strong><span style={{color:band[1]}}>{fmt(pct)}% · {unknown?`Minimal ${band[0].toLowerCase()}`:band[0]}</span></div><div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.max(0,pct))} aria-valuetext={`${fmt(pct)} persen dari anggaran internal`} className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{width:`${Math.max(0,Math.min(pct,100))}%`,background:band[1]}}/></div><p className="text-xs text-slate-600">{bytes(used)} / {fmt(budget)} MiB anggaran internal{unknown?` · ${unknown} ukuran belum diketahui`:''}</p></div>;
}
function Project({title,h}:{title:string;h:Health|null}){
 if(!h)return <section className={box}><h2 className="font-bold">{title}</h2><p className="text-amber-800 mt-2">Data tidak tersedia. Coba muat ulang.</p></section>;
 const c=h.capacity,p=h.policy,jobs=h.scheduled_jobs,w=h.photo_cleaner,i=h.inventory,o=h.observation;
 const missing=h.photo_integrity?.missing_listing_photo_objects??i?.missing_references??null;
 const waiting=jobs.filter(j=>j.active&&!j.last_success_at).length;
 const failures=jobs.reduce((n,j)=>n+j.failures_7d,0);
 return <section className={box+' space-y-3'}><div className="flex flex-wrap justify-between items-center gap-2"><h2 className="font-bold text-slate-800">{title}</h2><span className="text-xs text-slate-500">{date(h.observed_at)}</span></div>
 <Usage label="Database" pct={c.database_budget_pct} used={c.database_bytes} budget={c.database_mib} policy={p}/><Usage label="Penyimpanan media" pct={c.known_media_budget_pct} used={c.known_media_bytes} budget={c.media_mib} policy={p} unknown={c.unknown_size_count}/>
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-2"><Metric label="File media" value={c.media_object_count}/><Metric label="Referensi hilang" value={val(missing)}/><Metric label="Jadwal aktif" value={`${jobs.filter(j=>j.active).length}/${jobs.length}`} note={`${waiting} belum pernah sukses`}/><Metric label="Kegagalan 7 hari" value={failures}/></div>
 <details className="cabuci-tools"><summary>Rincian penyimpanan</summary><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Bucket</th><th>Akses</th><th>File</th><th>Ukuran diketahui</th><th>Ukuran tidak diketahui</th></tr></thead><tbody>{h.buckets.map(b=><tr key={b.bucket_id}><td className="break-all">{b.bucket_id}</td><td>{b.is_public?'Publik':'Privat'}</td><td>{b.object_count}</td><td>{bytes(b.known_bytes)}</td><td>{b.unknown_size_count}</td></tr>)}</tbody></table></div></details>
 <details className="cabuci-tools"><summary>Jadwal otomatis & riwayat eksekusi</summary><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Proses</th><th>Status</th><th>Jadwal (UTC)</th><th>Sukses terakhir</th><th>Gagal / 7 hari</th></tr></thead><tbody>{jobs.map(j=><tr key={j.jobid}><td>{jobLabels[j.jobname]??j.jobname}</td><td>{!j.active?'Nonaktif':j.last_run_status==='failed'?'Gagal terakhir':!j.last_success_at?'Menunggu bukti sukses':j.last_run_status==='succeeded'?'Aktif · sukses':`Aktif · ${j.last_run_status??'belum diketahui'}`}</td><td>{j.schedule}</td><td>{date(j.last_success_at)}</td><td>{j.failures_7d}</td></tr>)}</tbody></table></div></details>
 {w&&<div className="border rounded-lg p-3 space-y-1"><h3 className="font-bold">Pembersih foto Marketplace</h3><p>Worker aktif: {yes(w.worker_enabled)} · Jadwal aktif: {yes(w.expected_scheduler_active)}</p><p>Eksekusi terakhir: {date(w.worker_last_run_at)} · HTTP {val(w.http_status)}</p><p>Hasil dispatch: {yes(w.last_dispatch_ok)} · Kandidat: {val(w.eligible_cancelled_photos)} · Dihapus: {val(w.last_removed)} · Gagal: {val(w.last_failed)}</p><p className="text-xs text-slate-600">Foto uji masih tersedia: {yes(w.dummy_fixture_exists)}. Keberadaan atau ketiadaan foto saja bukan bukti penghapusan terjadwal.</p></div>}
 {i&&o&&<div className="border rounded-lg p-3 space-y-1"><h3 className="font-bold">Retensi multimedia Advertising</h3><p>Referensi terlindungi: {i.referenced_keep} · Belum teridentifikasi: {i.unresolved_keep}</p><p>Dalam observasi: {o.registered_objects} · Perlu review: {o.due_for_review} · Disetujui hapus: {o.deletion_approved_count}</p><p>Review pertama: {date(o.earliest_review_at)}</p><p className="text-xs text-slate-600">Observasi tidak sama dengan persetujuan penghapusan.</p></div>}
 </section>;
}
export default function SystemHealthPanel(nav:ControllerNavigation){
 const [data,setData]=useState<Data|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const current=useRef<AbortController|null>(null);
 async function load(){
  if(current.current)return;
  const ctrl=new AbortController();current.current=ctrl;setBusy(true);setData(null);setMessage('');
  const timer=window.setTimeout(()=>ctrl.abort(),20000);
  try{
   const r=await fetch('/api/cabuci-system-health',{method:'POST',credentials:'same-origin',cache:'no-store',body:'',signal:ctrl.signal,redirect:'error'});
   if(current.current!==ctrl)return;
   if(r.status===401){setMessage('Sesi berakhir. Silakan login ulang.');window.dispatchEvent(new Event('cabuci-admin-expired'));return;}
   if(r.status===403){setMessage('Akses khusus Super Admin.');return;}
   if(r.status!==200&&r.status!==503)throw Error('unavailable');
   const d=await r.json();if(current.current!==ctrl)return;
   if(d.scope!=='preview'||d.revision!=='CABUCI_STEP15S2D')throw Error('unavailable');
   const marketplace=readHealth(d.marketplace,'marketplace'),advertising=readHealth(d.advertising,'commercial');
   if(!marketplace&&!advertising){setMessage('Data kesehatan kedua project belum tersedia.');return;}
   setData({marketplace,advertising});if(!marketplace||!advertising)setMessage('Sebagian data belum tersedia. Ringkasan gabungan tidak ditampilkan.');
  }catch{if(current.current===ctrl)setMessage('Pemeriksaan belum berhasil. Silakan muat ulang.');}
  finally{window.clearTimeout(timer);if(current.current===ctrl){current.current=null;setBusy(false);}}
 }
 useEffect(()=>{void load();return()=>{const ctrl=current.current;current.current=null;ctrl?.abort();};},[]);
 const both=data?.marketplace&&data?.advertising?[data.marketplace,data.advertising]:null;
 const jobs=both?.flatMap(h=>h.scheduled_jobs)??[];
 return <div className="cabuci-module space-y-3"><UnifiedController {...nav} health={data} healthBusy={busy} refreshHealth={()=>void load()}/><header id="cabuci-health-detail" className={box+' flex flex-wrap items-center justify-between gap-2'}><div><h2 className="font-bold">System Health</h2><p className="text-xs text-slate-600">Kapasitas, integritas penyimpanan dan jadwal otomatis · Staging</p></div><button type="button" className="cabuci-action" disabled={busy} onClick={()=>void load()}>{busy?'Memeriksa…':'Muat ulang'}</button></header>
 {busy&&<p role="status" className="text-slate-600">Mengambil status aktual…</p>}{message&&<p role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900">{message}</p>}
 {both&&<div className="grid grid-cols-2 lg:grid-cols-4 gap-2"><Metric label="Total database" value={bytes(both.reduce((n,h)=>n+h.capacity.database_bytes,0))}/><Metric label="Total media diketahui" value={bytes(both.reduce((n,h)=>n+h.capacity.known_media_bytes,0))}/><Metric label="Jadwal aktif" value={`${jobs.filter(j=>j.active).length}/${jobs.length}`} note={`${jobs.filter(j=>j.active&&!j.last_success_at).length} belum pernah sukses`}/><Metric label="Kegagalan 7 hari" value={jobs.reduce((n,j)=>n+j.failures_7d,0)}/></div>}
 {data&&<div className="grid xl:grid-cols-2 gap-3"><Project title="Marketplace" h={data.marketplace}/><Project title="Advertising" h={data.advertising}/></div>}
 <section className={box}><h3 className="font-bold">Batas pemantauan</h3><p className="text-xs text-slate-600 mt-1">Anggaran internal bukan kuota Supabase. CPU, RAM dan kuota provider belum tersedia. Hasil ini adalah snapshot saat dimuat, bukan pemantauan real-time kontinu. Dashboard hanya membaca data dan tidak mengubah kebijakan atau menghapus media.</p></section></div>;
}
