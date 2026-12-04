"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import {adminRequest} from './admin-client';

type Status='open'|'in_review'|'resolved'|'dismissed';
type Outcome='resolved'|'dismissed';
type Report={id:string;reason_code:string;status:Status;created_at:string;reviewed_at:string|null;has_message_evidence:boolean;reporter_role?:'buyer'|'seller'};
type Counts=Record<Status|'total',number>;
type Cursor={before_at:string;before_id:string};
type Evidence={message_no:number;body:string;sender_role:'buyer'|'seller';created_at:string};
type Queue={reports:Report[];counts:Counts;has_more:boolean;next_cursor:Cursor|null};
type Detail={report:Report;evidence:Evidence|null};
const labels:Record<Status,string>={open:'Menunggu review',in_review:'Dalam review',resolved:'Diselesaikan',dismissed:'Ditolak'};
const reasons:Record<string,string>={fraud:'Indikasi penipuan',personal_data:'Data pribadi',spam:'Spam',harassment:'Pelecehan',prohibited_content:'Konten terlarang',other:'Lainnya'};
const roles={buyer:'Pembeli',seller:'Penjual'};
const wib=(v:string)=>new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(v))+' WIB';
const num=(n:number)=>new Intl.NumberFormat('id-ID').format(n);
const btn='cabuci-action';
const primary='rounded-md bg-sky-700 text-white font-semibold px-3 py-2';
const outline='rounded-md border border-slate-300 bg-white px-3 py-2 font-semibold';
const card='rounded-lg border border-slate-200 bg-white p-3';
const isClosed=(r:Report)=>r.status==='resolved'||r.status==='dismissed';
async function request(body:Record<string,unknown>){
 const d=await adminRequest('module',{module:'chat',body});
 if(d?.ok!==true||d.revision!=='V13.1_ADMIN_CHAT_API')throw Error('Layanan moderasi belum tersedia.');
 return d;
}
function StatusLabel({status}:{status:Status}){
 const color=status==='open'?'bg-amber-50 text-amber-800':status==='in_review'?'bg-sky-50 text-sky-800':status==='resolved'?'bg-emerald-50 text-emerald-800':'bg-slate-100 text-slate-700';
 return <span className={'inline-block rounded-md px-2 py-1 text-xs font-semibold '+color}>{labels[status]}</span>;
}
export default function ChatModerationPanel(){
 const [filter,setFilter]=useState<Status|''>('');
 const [queue,setQueue]=useState<Queue|null>(null);
 const [detail,setDetail]=useState<Detail|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const [decision,setDecision]=useState<Outcome|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const generation=useRef(0), lock=useRef(false), drawer=useRef<HTMLDialogElement>(null);
 const trigger=useRef<HTMLButtonElement|null>(null);
 const run=useCallback(async(fn:(current:()=>boolean)=>Promise<void>)=>{
  if(lock.current)return;lock.current=true;const n=++generation.current;
  const current=()=>generation.current===n;
  setBusy(true);setError('');setNotice('');
  try{await fn(current);}catch(e){if(current()){
   setDetail(null);setSelected(null);setDecision(null);setQueue(null);
   setError(e instanceof Error?e.message:'Operasi gagal. Silakan coba lagi.');
  }}finally{if(current()){lock.current=false;setBusy(false);}}
 },[]);
 const load=useCallback((status:Status|'',cursor:Cursor|null=null)=>run(async current=>{
  if(!cursor)setQueue(null);
  const d=await request({action:'queue',status:status||null,limit:30,...(cursor??{})}) as Queue;
  if(!Array.isArray(d.reports)||!d.counts||typeof d.has_more!=='boolean'||(d.has_more&&!d.next_cursor))throw Error('Daftar laporan tidak tersedia.');
  if(current())setQueue(prev=>({...d,reports:cursor&&prev?[...new Map([...prev.reports,...d.reports].map(r=>[r.id,r])).values()]:d.reports}));
 }),[run]);
 useEffect(()=>{void load('');return()=>{generation.current++;lock.current=false;};},[load]);
 useEffect(()=>{
  const el=drawer.current;if(!el)return;
  if(selected&&!el.open)el.showModal();
  else if(!selected&&el.open)el.close();
 },[selected]);
 function close(){if(lock.current)return;setSelected(null);setDetail(null);setDecision(null);setError('');trigger.current?.focus();trigger.current=null;}
 function openReport(id:string,button:HTMLButtonElement){
  if(lock.current)return;trigger.current=button;setSelected(id);setDetail(null);setDecision(null);
  void run(async current=>{const d=await request({action:'detail',report_id:id,include_evidence:false}) as Detail;
   if(d.report?.id!==id||d.evidence!==null)throw Error('Detail laporan tidak valid.');if(current())setDetail(d);
  });
 }
 function showEvidence(){
  if(!detail||!detail.report.has_message_evidence||lock.current)return;
  const id=detail.report.id;
  void run(async current=>{const d=await request({action:'detail',report_id:id,include_evidence:true}) as Detail;
   if(d.report?.id!==id||!d.evidence||typeof d.evidence.body!=='string')throw Error('Bukti tidak tersedia.');if(current())setDetail(d);
  });
 }
 function review(){
  if(!detail||!decision||isClosed(detail.report)||lock.current)return;
  const id=detail.report.id,outcome=decision;
  void run(async current=>{
   const d=await request({action:'review',report_id:id,outcome});
   if(d.report_id!==id||d.status!==outcome)throw Error('Keputusan belum dapat dikonfirmasi. Muat ulang daftar sebelum mencoba lagi.');
   if(!current())return;
   setSelected(null);setDetail(null);setDecision(null);setQueue(null);setNotice('Keputusan berhasil disimpan.');
   const q=await request({action:'queue',status:filter||null,limit:30}) as Queue;
   if(!Array.isArray(q.reports)||!q.counts||typeof q.has_more!=='boolean')throw Error('Keputusan tersimpan, tetapi daftar gagal dimuat.');
   if(current())setQueue(q);
  });
 }
 return <section className="cabuci-module space-y-2">
  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-600">Laporan pengguna · WIB</p><button className={btn} disabled={busy} onClick={()=>void load(filter)}>Muat ulang</button></div>
  <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
   {([['total','Total laporan'],['open','Menunggu review'],['in_review','Dalam review'],['resolved','Diselesaikan'],['dismissed','Ditolak']] as const).map(([k,title])=><button key={k} className={card+' text-left '+((k==='total'?!filter:filter===k)?' ring-1 ring-sky-700':'')} aria-pressed={k==='total'?!filter:filter===k} disabled={busy} onClick={()=>{const s=k==='total'?'':k;setFilter(s);void load(s);}}><p className="text-xs text-slate-500">{title}</p><strong className="text-lg tabular-nums">{queue?num(queue.counts[k]):'—'}</strong></button>)}
  </div>
  {error&&<p className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800" role="alert">{error}</p>}
  {notice&&<p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-800" role="status">{notice}</p>}
  <section className={card} aria-busy={busy}>
   <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><h2 className="font-bold">Laporan pengguna</h2><label className="flex items-center gap-2">Status<select className="rounded-md border border-slate-300 bg-white" value={filter} disabled={busy} onChange={e=>{const s=e.target.value as Status|'';setFilter(s);void load(s);}}><option value="">Semua status</option>{(Object.keys(labels) as Status[]).map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label></div>
   {!queue?<p className="py-10 text-center text-slate-500" role="status">{busy?'Memuat laporan…':'Daftar laporan belum tersedia.'}</p>:queue.reports.length===0?<div className="py-12 text-center"><p className="font-semibold">Belum ada laporan</p><p className="mt-1 text-xs text-slate-500">{filter?'Tidak ada laporan dengan status ini.':'Laporan pengguna akan tampil di sini.'}</p></div>:<div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Waktu laporan</th><th>Alasan</th><th>Status</th><th>Bukti</th><th>Tindakan</th></tr></thead><tbody>{queue.reports.map(r=><tr key={r.id}><td>{wib(r.created_at)}</td><td>{reasons[r.reason_code]??'Lainnya'}</td><td><StatusLabel status={r.status}/></td><td>{r.has_message_evidence?'Pesan':'—'}</td><td><button className={btn} disabled={busy} onClick={e=>openReport(r.id,e.currentTarget)}>Lihat laporan</button></td></tr>)}</tbody></table></div>}
   {queue?.has_more&&queue.next_cursor&&<div className="mt-2 text-center"><button className={btn} disabled={busy} onClick={()=>void load(filter,queue.next_cursor)}>Muat lebih banyak</button></div>}
  </section>
  <dialog ref={drawer} aria-labelledby="cabuci-chat-review-title" className="cabuci-chat-review-dialog bg-white text-slate-900" onCancel={e=>{e.preventDefault();close();}}>
   <style>{`.cabuci-chat-review-dialog{position:fixed;inset:46px 0 0 auto;margin:0;width:min(540px,100vw);max-width:100vw;height:calc(100dvh - 46px);max-height:calc(100dvh - 46px);border:0;padding:12px;overflow:auto;box-shadow:-8px 0 28px #0003}.cabuci-chat-review-dialog::backdrop{background:#101b3066}@media print{.cabuci-chat-review-dialog{display:none!important}}`}</style>
   <div className="sticky top-0 bg-white border-b border-slate-200 pb-2 flex items-center justify-between gap-2"><h2 id="cabuci-chat-review-title" className="font-bold">Detail laporan</h2><button className={outline} disabled={busy} onClick={close}>Tutup</button></div>
   {!detail?<p role="status" className="py-8 text-center text-slate-500">Memuat detail…</p>:<div className="space-y-3 pt-3">
    <div className={card+' space-y-2'}><StatusLabel status={detail.report.status}/><p className="font-semibold">{reasons[detail.report.reason_code]??'Lainnya'}</p><p className="text-xs text-slate-600">Dilaporkan: {wib(detail.report.created_at)}</p><p className="text-xs text-slate-600">Pelapor: {detail.report.reporter_role?roles[detail.report.reporter_role]:'—'}</p>{detail.report.reviewed_at&&<p className="text-xs text-slate-600">Ditinjau: {wib(detail.report.reviewed_at)}</p>}</div>
    <div className={card+' space-y-2'}><h3 className="font-bold">Bukti laporan</h3>{!detail.report.has_message_evidence?<p className="text-slate-600">Tidak ada pesan spesifik yang dilaporkan.</p>:detail.evidence?<><div className="rounded-lg bg-slate-50 border border-slate-200 p-3"><p className="text-xs text-slate-500 mb-2">{roles[detail.evidence.sender_role]} · {wib(detail.evidence.created_at)}</p><p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{detail.evidence.body}</p></div><button className={btn} disabled={busy} onClick={()=>setDetail(prev=>prev?{...prev,evidence:null}:null)}>Sembunyikan bukti</button></>:<><p className="text-xs text-slate-600">Buka hanya jika diperlukan untuk meninjau laporan. Akses bukti dicatat.</p><button className={outline} disabled={busy} onClick={showEvidence}>Lihat pesan yang dilaporkan</button></>}</div>
    {!isClosed(detail.report)&&<div className={card+' space-y-2'}><h3 className="font-bold">Keputusan review</h3><p className="text-xs text-slate-600">Keputusan menutup laporan, bukan memblokir atau menangguhkan akun secara otomatis.</p>{decision?<><p className="font-semibold">{decision==='resolved'?'Tandai laporan sebagai selesai?':'Tolak laporan ini?'}</p><p className="text-xs text-slate-600">Keputusan tidak dapat diubah dari panel ini.</p><div className="flex gap-2 flex-wrap"><button className={primary} disabled={busy} onClick={review}>{busy?'Menyimpan…':'Konfirmasi'}</button><button className={outline} disabled={busy} onClick={()=>setDecision(null)}>Batal</button></div></>:<div className="flex gap-2 flex-wrap"><button className={primary} disabled={busy} onClick={()=>setDecision('resolved')}>Selesaikan laporan</button><button className={outline} disabled={busy} onClick={()=>setDecision('dismissed')}>Tolak laporan</button></div>}</div>}
   </div>}
  </dialog>
 </section>;
}
