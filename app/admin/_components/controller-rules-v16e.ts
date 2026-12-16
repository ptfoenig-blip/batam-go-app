import {activeCampaign,validCampaign} from '../../cabuci-advertising';
import type {QueueBadge} from './moderation-badges-v151';
export type ControllerHealth={observed_at:string;capacity:{database_budget_pct:number;known_media_budget_pct:number;unknown_size_count:number};policy:{optimization_pct:number;high_pct:number;critical_pct:number};scheduled_jobs:{active:boolean;failures_7d:number;last_run_status:string|null;last_success_at:string|null}[];photo_integrity?:{missing_listing_photo_objects:number};inventory?:{missing_references:number};photo_cleaner?:{worker_enabled:boolean|null;expected_scheduler_active:boolean|null;last_dispatch_ok:boolean|null;last_failed:number|null}};
export type FeedStatus={total:number;eligible:number;scheduled:number;expired:number;expiring:number;disabled:number;archived:number};
export type AiStatus={mode:'off'|'test'|'shadow';key_ready:boolean;real_text_allowed:boolean;runs_today:number};
export type Priority={id:string;target:string;level:'critical'|'high'|'review'|'unknown';title:string;detail:string};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function feedStatus(v:unknown,now:number):FeedStatus|null{
 if(!obj(v)||!Array.isArray(v.campaigns)||!v.campaigns.every(validCampaign))return null;
 const out={total:v.campaigns.length,eligible:0,scheduled:0,expired:0,expiring:0,disabled:0,archived:0};
 for(const c of v.campaigns){
  const start=c.starts_at===null?null:Date.parse(c.starts_at),end=c.ends_at===null?null:Date.parse(c.ends_at);
  if((start!==null&&!Number.isFinite(start))||(end!==null&&!Number.isFinite(end))||(start!==null&&end!==null&&start>=end))return null;
  if(c.archived)out.archived++;else if(!c.enabled)out.disabled++;else if(end!==null&&end<=now)out.expired++;else if(start!==null&&start>now)out.scheduled++;else if(activeCampaign(c,now)){out.eligible++;if(end!==null&&end-now<=7*86400000)out.expiring++;}else return null;
 }return out;
}
export function aiStatus(v:unknown):AiStatus|null{
 if(!obj(v)||v.ok!==true||(v.mode!=='off'&&v.mode!=='test'&&v.mode!=='shadow')||typeof v.key_ready!=='boolean'||typeof v.real_text_allowed!=='boolean'||typeof v.runs_today!=='number'||!Number.isSafeInteger(v.runs_today)||v.runs_today<0)return null;
 return {mode:v.mode,key_ready:v.key_ready,real_text_allowed:v.real_text_allowed,runs_today:v.runs_today};
}
export function priorities(input:{health:{marketplace:ControllerHealth|null;advertising:ControllerHealth|null}|null;healthBusy:boolean;wanted:QueueBadge;chat:QueueBadge;feed:FeedStatus|null;ai:AiStatus|null;commercialBusy:boolean;allowed:(id:string)=>boolean}):Priority[]{
 const items:Priority[]=[];
 const add=(id:string,target:string,level:Priority['level'],title:string,detail:string)=>{if(input.allowed(target))items.push({id,target,level,title,detail});};
 for(const [key,title,queue] of [['wanted','Wanted',input.wanted],['chat','Chat',input.chat]] as const){
  if(queue==='unavailable')add(key,key+'-moderation','unknown',`Antrean ${title} belum tersedia`,'Buka modul untuk memeriksa data.');
  else if(queue==='30+'||typeof queue==='number'&&queue>0)add(key,key+'-moderation','review',`Moderasi ${title}: ${queue}`,'Tinjau antrean sebelum mengambil keputusan.');
 }
 if(!input.healthBusy)for(const [key,label,h] of [['market','Marketplace',input.health?.marketplace],['ads','Advertising',input.health?.advertising]] as const){
  if(!h){add(key+'-unavailable','system-health','unknown',`${label}: snapshot belum tersedia`,'Muat ulang kesehatan sistem.');continue;}
  for(const [kind,pct] of [['Database',h.capacity.database_budget_pct],['Media',h.capacity.known_media_budget_pct]] as const){
   const p=h.policy,level=pct>=p.critical_pct?'critical':pct>=p.high_pct?'high':pct>=p.optimization_pct?'review':null;
   if(level)add(key+kind,'system-health',level,`${label} ${kind}: ${pct.toFixed(1)}%`,'Periksa anggaran internal; jangan hapus data tanpa review.');
  }
  if(h.capacity.unknown_size_count>0)add(key+'-size','system-health','review',`${label}: ${h.capacity.unknown_size_count} ukuran media belum diketahui`,'Pemakaian media adalah batas bawah, bukan total pasti.');
  const missing=h.photo_integrity?.missing_listing_photo_objects??h.inventory?.missing_references;
  if(typeof missing==='number'&&missing>0)add(key+'-missing','system-health','high',`${label}: ${missing} referensi hilang`,'Periksa integritas sebelum perubahan data.');
  const failed=h.scheduled_jobs.filter(j=>j.active&&j.last_run_status==='failed').length;
  const history=h.scheduled_jobs.reduce((n,j)=>n+j.failures_7d,0);
  const waiting=h.scheduled_jobs.filter(j=>j.active&&!j.last_success_at).length;
  if(failed||history)add(key+'-jobs','system-health',failed?'high':'review',`${label}: ${history} kegagalan jadwal / 7 hari`,`${failed} jadwal aktif dengan eksekusi terakhir gagal. Periksa riwayat.`);
  if(waiting)add(key+'-waiting','system-health','review',`${label}: ${waiting} jadwal belum tercatat sukses`,'Tinjau bukti eksekusi.');
  const c=h.photo_cleaner;
  if(c&&(c.last_dispatch_ok===false||(c.last_failed??0)>0||c.worker_enabled===true&&c.expected_scheduler_active===false))add(key+'-cleaner','system-health','high','Pembersih foto perlu diperiksa','Periksa status worker dan jadwal; tidak menjalankan cleanup otomatis.');
 }
 if(!input.commercialBusy){
  if(!input.feed)add('feed-unknown','campaigns','unknown','Status campaign feed belum tersedia','Muat ulang ringkasan campaign.');
  else if(input.feed.expiring)add('feed-expiring','campaigns','review',`${input.feed.expiring} campaign feed berakhir dalam 7 hari`,'Periksa jadwal dan kontrak sebelum memperpanjang.');
  if(!input.ai)add('ai-unknown','wanted-moderation','unknown','Status AI belum tersedia','Periksa modul AI Wanted.');
  else if(input.ai.mode!=='off'&&(!input.ai.key_ready||input.ai.mode==='shadow'&&!input.ai.real_text_allowed))add('ai-check','wanted-moderation','review','Konfigurasi AI perlu ditinjau','Periksa izin dan konfigurasi melalui modul existing.');
 }
 const rank={critical:0,high:1,review:2,unknown:3};return items.sort((a,b)=>rank[a.level]-rank[b.level]);
}
