'use client';
import {useEffect,useRef,useState} from 'react';
import type {AdContext,Campaign as LegacyCampaign} from './cabuci-advertising';
import LiveMultimedia,{getMm} from './cabuci-multimedia-live-v1521u2b2';
import type {MmLiveConfig} from './cabuci-multimedia-live-v1521u2b2';
type Placement='opening'|'floating';
type Target=LegacyCampaign['target'];
type Policy={placement:Placement;enabled:boolean;rotation:'sequence'|'weighted'|'shuffle';session_idle_seconds:number;allow_first_launch:boolean;interval_mode:'session'|'active_browsing';min_interval_seconds:number;initial_browse_seconds:number;visible_seconds:number;max_per_session:number;max_per_day:number};
type Ad={id:string;placement:Placement;queue_position:number;title:string;cta:string;target:Target;priority:number;starts_at:string|null;ends_at:string|null;audience_district:string;audience_category:string;frequency_cap:number;media_kind:string;updated_at:string};
type Config={policies:Policy[];campaigns:Ad[]};
type Media={media:string;poster:string|null;kind:string;duration_ms:number;receipt:string|null;mm?:MmLiveConfig;mmId?:string;mmPlacement?:Placement;mmContext?:AdContext};
type Display={ad:Ad;media:Media};
type Local={session:string;lastSeen:number;first:boolean;day:string;dayCount:number;sessionCount:number;campaigns:Record<string,number>;lastId:string;lastPos:number;lastShown:number;browse:number;browseAtLast:number;dismissed:boolean;openingTried:boolean};
const HOST='https://batam-go-app-git-staging-batam-go.vercel.app';
const ENDPOINT='/api/cabuci-ads';
const day=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
const id=()=>crypto.randomUUID();
const key=(p:Placement)=>'cabuci_popup_v145_'+p;
const targets=['semua','properti','otomotif','elektronik','perkakas','lainnya','sell','radar','favorites','spotlight'];
const active=(a:Ad,ctx:AdContext)=> (!a.starts_at||Date.parse(a.starts_at)<=Date.now())&&(!a.ends_at||Date.parse(a.ends_at)>Date.now())&&(a.audience_district==='all'||a.audience_district===ctx.district)&&(a.audience_category==='all'||a.audience_category===ctx.category);
function read(p:Policy,now:number):Local {
 let s:Local|null=null;try{s=JSON.parse(localStorage.getItem(key(p.placement))||'null');}catch{}
 const valid=s&&typeof s.session==='string'&&Number.isFinite(s.lastSeen)&&Number.isFinite(s.lastShown)&&typeof s.campaigns==='object'&&s.campaigns!==null&&Number.isFinite(s.browse)&&Number.isFinite(s.sessionCount)&&Number.isFinite(s.dayCount);
 if(!valid)s=null;
 if(!s)s={session:id(),lastSeen:now,first:true,day:day(),dayCount:0,sessionCount:0,campaigns:{},lastId:'',lastPos:0,lastShown:0,browse:0,browseAtLast:0,dismissed:false,openingTried:false};
 else if(now-s.lastSeen>=p.session_idle_seconds*1000||now<s.lastSeen)s={...s,session:id(),first:false,sessionCount:0,browse:0,browseAtLast:0,dismissed:false,openingTried:false};
 if(s.day!==day())s={...s,day:day(),dayCount:0,campaigns:{}};
 return s;
}
function write(p:Placement,s:Local){localStorage.setItem(key(p),JSON.stringify(s));}
function choose(ads:Ad[],p:Policy,s:Local){
 const sorted=[...ads].sort((a,b)=>a.queue_position-b.queue_position);
 if(!sorted.length)return undefined;
 if(p.rotation==='sequence')return sorted.find(a=>a.queue_position>s.lastPos)??sorted[0];
 const pool=sorted.length>1?sorted.filter(a=>a.id!==s.lastId):sorted;
 if(p.rotation==='shuffle')return pool[Math.floor(Math.random()*pool.length)];
 const total=pool.reduce((n,a)=>n+a.priority+1,0);let r=Math.random()*total;
 return pool.find(a=>(r-=a.priority+1)<0)??pool[pool.length-1];
}
function validConfig(d:Config){return Array.isArray(d?.policies)&&d.policies.length===2&&['opening','floating'].every(k=>d.policies.some(p=>p.placement===k&&typeof p.enabled==='boolean'&&Number.isFinite(p.session_idle_seconds)&&Number.isFinite(p.visible_seconds)))&&Array.isArray(d.campaigns)&&d.campaigns.length<=200&&d.campaigns.every(a=>typeof a.id==='string'&&typeof a.updated_at==='string'&&targets.includes(a.target)&&['opening','floating'].includes(a.placement));}
async function getConfig(signal:AbortSignal):Promise<Config>{const r=await fetch(ENDPOINT+'?popup_config=1',{cache:'no-store',signal});if(!r.ok)throw Error('Config');const d=await r.json();if(d.ok!==true||!validConfig(d))throw Error('Config');return d;}
function popupVisitor(){try{const k='cabuci_popup_visitor_v145';let v=localStorage.getItem(k);if(!v||! /^[a-f0-9-]{36}$/i.test(v)){v=id();localStorage.setItem(k,v);}return v;}catch{return null;}}
function popupTrack(receipt:string|null,kind:'impression'|'click'|'dismiss'){
 if(!receipt||navigator.doNotTrack==='1'||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true)return;
 void fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'popup_event',receipt,kind}),keepalive:true,cache:'no-store'}).catch(()=>{});
}
async function getMedia(ad:Ad,context:AdContext,signal:AbortSignal,session:string):Promise<Media>{
 const mm=getMm(ad);
 const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'popup_delivery_media',id:ad.id,version:ad.updated_at,...context,visitor:popupVisitor(),session,...(mm?{snapshot:mm.snapshot}:{})}),cache:'no-store',signal});
 if(!r.ok)throw Error('Media');const d=await r.json();
 if(mm){const published=getMm(d);if(d.ok!==true||d.id!==ad.id||d.version!==ad.updated_at||!published||published.snapshot!==mm.snapshot)throw Error('Media');return {media:'',poster:null,kind:'multimedia',duration_ms:0,receipt:typeof d.receipt==='string'&&d.receipt.length<=1500?d.receipt:null,mm:published,mmId:ad.id,mmPlacement:ad.placement,mmContext:context};}
 if(d.ok!==true||d.id!==ad.id||d.version!==ad.updated_at||!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(d.mime)||typeof d.media!=='string'||!d.media.startsWith('data:'+d.mime+';base64,')||d.media.length>1000100||!(d.poster===null||typeof d.poster==='string'&&d.poster.startsWith('data:image/jpeg;base64,')&&d.poster.length<54000)||d.kind!==ad.media_kind)throw Error('Media');
 const image=new Image();image.src=d.poster??d.media;if(d.kind!=='video'||d.poster)await image.decode();else throw Error('Poster');
 return {media:d.media,poster:d.poster,kind:d.kind,duration_ms:d.duration_ms,receipt:typeof d.receipt==='string'&&d.receipt.length<=1500?d.receipt:null};
}
const otherDialog=()=>!!document.querySelector('[role="dialog"]:not([data-cabuci-popup]),dialog[open]:not([data-cabuci-popup])');
const typing=()=>!!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
const PLACEMENTS=['opening','floating'] as const;
const START_DELAY=1000, OPEN_WINDOW=20000, CONFIG_TTL=45000;
type Displays=Record<Placement,Display|null>;
type Prepared={ad:Ad;media:Media;session:string;context:AdContext};
const empty=():Displays=>({opening:null,floating:null});
function due(p:Policy,s:Local,now:number,launch:number){
 if(!p.enabled||(s.first&&!p.allow_first_launch)||s.dayCount>=p.max_per_day||s.sessionCount>=p.max_per_session||now-s.lastShown<p.min_interval_seconds*1000)return false;
 if(p.placement==='opening')return s.sessionCount===0&&now-launch<=OPEN_WINDOW;
 if(s.dismissed)return false;
 // First floating display joins opening at startup. Subsequent displays obey Admin cadence.
 return s.sessionCount===0||(p.interval_mode==='active_browsing'&&s.browse-s.browseAtLast>=p.min_interval_seconds);
}
export function PopupCreative({display,onClose,onClick,onBroken,opening}:{display:{ad:Pick<Ad,'title'|'cta'>;media:Media};onClose:()=>void;onClick:()=>void;onBroken:()=>void;opening:boolean}){
 const {ad,media}=display;
 const [posterOnly,setPosterOnly]=useState(()=>!!media.poster&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const artworkRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const node=artworkRef.current;if(!node||!media.receipt)return;
  let ratio=0,since=0,recorded=false;
  const io=new IntersectionObserver(entries=>{ratio=entries[0]?.intersectionRatio??0;if(ratio<.5)since=0;},{threshold:[0,.5,1]});io.observe(node);
  const reset=()=>{if(document.hidden)since=0;};document.addEventListener('visibilitychange',reset);
  const timer=window.setInterval(()=>{
   if(recorded)return;
   const img=node.querySelector('img'),vid=node.querySelector('video');
   const ready=!!(img?.complete&&img.naturalWidth>0)||!!(vid&&(vid.readyState>=2||vid.poster));
   if(ratio<.5||document.hidden||!node.isConnected||!ready||otherDialog()){since=0;return;}
   if(!since)since=performance.now();
   if(performance.now()-since>=1000){recorded=true;popupTrack(media.receipt,'impression');}
  },100);
  return()=>{clearInterval(timer);io.disconnect();document.removeEventListener('visibilitychange',reset);};
 },[media.receipt]);
 const artwork=media.mm&&media.mmId&&media.mmPlacement&&media.mmContext?<LiveMultimedia key={media.mm.snapshot} id={media.mmId} placement={media.mmPlacement} config={media.mm} context={media.mmContext} alt={ad.title}/>:media.kind==='video'&&!posterOnly?<video data-cabuci-ad-video src={media.media} poster={media.poster??undefined} autoPlay muted playsInline preload="auto" onPlay={e=>{document.querySelectorAll<HTMLVideoElement>("video[data-cabuci-ad-video]").forEach(v=>{if(v!==e.currentTarget&&!v.paused)v.pause();});}} onError={()=>{if(media.poster)setPosterOnly(true);else onBroken();}} style={{width:'100%',height:'100%',objectFit:'contain',display:'block',pointerEvents:'none'}}/>:<img src={posterOnly&&media.poster?media.poster:media.media} alt={ad.title} onError={()=>{if(media.poster&&!posterOnly)setPosterOnly(true);else onBroken();}} style={{width:'100%',height:'100%',objectFit:'contain',display:'block'}}/>;
 return <div style={{position:'relative',background:'#fff',borderRadius:opening?15:12,boxShadow:opening?'0 10px 36px #0005':'0 3px 12px #0f23433d'}}>
  <button type="button" aria-label={opening?'Tutup iklan pembuka':'Tutup iklan mengambang'} onClick={onClose} style={{position:'absolute',right:-8,top:-10,width:44,height:44,borderRadius:'50%',background:'white',color:'#334155',border:'1px solid #dbe4ee',fontSize:27,lineHeight:1,zIndex:2,boxShadow:'0 2px 8px #0003'}}>×</button>
  <div style={{fontSize:opening?10:9,color:'#64748b',padding:opening?'5px 10px':'3px 6px'}}>Iklan</div>
  <button ref={artworkRef} type="button" data-popup-artwork aria-label={ad.title} onClick={onClick} style={{display:'block',width:'100%',aspectRatio:opening?'4/5':'1/1',overflow:'hidden',background:'#f8fafc',borderRadius:opening?0:'0 0 12px 12px'}}>{artwork}</button>
  {opening&&<button type="button" onClick={onClick} style={{display:'block',width:'100%',padding:'12px',borderRadius:'0 0 15px 15px',background:'#0864d8',color:'#fff',fontWeight:700}}>{ad.cta} ›</button>}
 </div>;
}
export default function CabuciPopupDelivery({eligible,context,onTarget}:{eligible:boolean;context:AdContext;onTarget:(target:Target)=>void}){
 const [shows,setShows]=useState<Displays>(empty),[visible,setVisible]=useState(false);
 const latest=useRef({eligible,context,onTarget});latest.current={eligible,context,onTarget};
 const current=useRef<Displays>(empty()),dialog=useRef<HTMLDialogElement>(null);
 const stop=useRef<(p:Placement,r:'close'|'click'|'auto'|'broken')=>void>(()=>{});
 useEffect(()=>{
  if(location.origin!==HOST)return;
  try{localStorage.setItem('cabuci_popup_probe','1');localStorage.removeItem('cabuci_popup_probe');}catch{return;}
  let stopped=false,config:Config|null=null,configAt=0,configAttempt=0,configReq:AbortController|null=null;
  let launch=Date.now(),lastActivity=launch,lastTick=launch,hiddenAt=document.hidden?launch:0;
  const pending=new Map<Placement,AbortController>(),prepared=new Map<Placement,Prepared>(),failed=new Map<string,number>();
  const allowed=()=>latest.current.eligible&&!document.hidden&&!otherDialog()&&!typing();
  const publish=()=>{if(!stopped)setShows({...current.current});};
  const sync=()=>{if(!stopped)setVisible(allowed()&&!!config&&Date.now()-configAt<=CONFIG_TTL);};
  const close=(p:Placement,reason:'close'|'click'|'auto'|'broken')=>{
   const d=current.current[p];if(!d)return;
   if(reason==='click'||reason==='close')popupTrack(d.media.receipt,reason==='click'?'click':'dismiss');
   if(p==='floating'&&(reason==='close'||reason==='click')){const policy=config?.policies.find(x=>x.placement===p);if(policy)try{const s=read(policy,Date.now());s.dismissed=true;write(p,s);}catch{}}
   if(reason==='broken')failed.set(d.ad.id+':'+d.ad.updated_at,Date.now()+30000);
   current.current[p]=null;publish();
   if(reason==='click')latest.current.onTarget(d.ad.target);
  };stop.current=close;
  const activity=()=>{lastActivity=Date.now();};
  const visibility=()=>{
   const now=Date.now();
   if(document.hidden){hiddenAt=now;configReq?.abort();for(const r of pending.values())r.abort();prepared.clear();}
   else{if(hiddenAt&&config?.policies.some(p=>now-hiddenAt>=p.session_idle_seconds*1000))launch=now;lastActivity=now;lastTick=now;configAttempt=0;hiddenAt=0;tick();}
   sync();
  };
  const observer=new MutationObserver(sync);observer.observe(document.body,{childList:true,subtree:true});
  for(const e of ['pointerdown','keydown','wheel','touchstart','scroll','focusin','focusout'])window.addEventListener(e,activity,{passive:true,capture:true});
  document.addEventListener('visibilitychange',visibility);
  function refresh(now:number){
   if(configReq||now-configAttempt<(config&&now-configAt<=CONFIG_TTL?30000:2000))return;
   configAttempt=now;const req=new AbortController();configReq=req;const t=setTimeout(()=>req.abort(),10000);
   void getConfig(req.signal).then(v=>{if(!stopped&&!req.signal.aborted){config=v;configAt=Date.now();}}).catch(()=>{}).finally(()=>{clearTimeout(t);if(configReq===req)configReq=null;if(!stopped&&!document.hidden)tick();});
  }
  function prepare(p:Policy,s:Local,ad:Ad,ctx:AdContext){
   const place=p.placement,req=new AbortController();pending.set(place,req);const t=setTimeout(()=>req.abort(),12000);
   void getMedia(ad,ctx,req.signal,s.session).then(media=>{
    if(!stopped&&!req.signal.aborted)prepared.set(place,{ad,media,session:s.session,context:ctx});
   }).catch(()=>{if(!stopped)failed.set(ad.id+':'+ad.updated_at,Date.now()+2500);}).finally(()=>{
    clearTimeout(t);if(pending.get(place)===req)pending.delete(place);if(!stopped&&!document.hidden)tick();
   });
  }
  function tick(){
   if(stopped||document.hidden)return;
   const now=Date.now(),elapsed=Math.min(1,Math.max(0,(now-lastTick)/1000));lastTick=now;
   try{
    refresh(now);sync();if(!config||now-configAt>CONFIG_TTL)return;
    const ctx=latest.current.context;
    for(const placement of PLACEMENTS){
     const p=config.policies.find(x=>x.placement===placement);if(!p)continue;
     const s=read(p,now);
     if(now-lastActivity<60000){s.lastSeen=now;if(placement==='floating'&&allowed()&&!current.current.floating&&!current.current.opening)s.browse+=elapsed;}
     write(placement,s);
     const d=current.current[placement];
     if(d){const live=config.campaigns.find(a=>a.id===d.ad.id&&a.updated_at===d.ad.updated_at);if(!p.enabled||!live||(live.ends_at&&Date.parse(live.ends_at)<=now))close(placement,'auto');else if(d.media.mm){const next=getMm(live);if(next&&next.snapshot!==d.media.mm.snapshot){current.current[placement]={ad:live,media:{...d.media,mm:next,mmContext:ctx}};publish();}}continue;}
     const candidates=config.campaigns.filter(a=>a.placement===placement&&active(a,ctx)&&(!a.frequency_cap||(s.campaigns[a.id]??0)<a.frequency_cap));
     const cached=prepared.get(placement);
     if(cached){
      const valid=cached.session===s.session&&cached.context.category===ctx.category&&cached.context.district===ctx.district&&candidates.some(a=>a.id===cached.ad.id&&a.updated_at===cached.ad.updated_at)&&due(p,s,now,launch);
      if(!valid){prepared.delete(placement);}
      else if(allowed()&&now-launch>=START_DELAY){
       const fresh=read(p,now);if(fresh.session!==s.session||!due(p,fresh,now,launch)||cached.ad.frequency_cap>0&&(fresh.campaigns[cached.ad.id]??0)>=cached.ad.frequency_cap){prepared.delete(placement);continue;}
       fresh.lastSeen=now;fresh.lastShown=now;fresh.lastId=cached.ad.id;fresh.lastPos=cached.ad.queue_position;fresh.dayCount++;fresh.sessionCount++;fresh.campaigns[cached.ad.id]=(fresh.campaigns[cached.ad.id]??0)+1;fresh.browseAtLast=fresh.browse;if(placement==='opening')fresh.openingTried=true;
       write(placement,fresh);prepared.delete(placement);current.current[placement]={ad:cached.ad,media:cached.media};publish();
      }
      continue;
     }
     if(pending.has(placement)||!due(p,s,now,launch))continue;
     // Both placements prefetch independently, even while the initial catalog is loading.
     // Publication is still gated by eligible, context, session and the one-second minimum.
     const ad=choose(candidates.filter(a=>(failed.get(a.id+':'+a.updated_at)??0)<=now),p,s);
     if(ad)prepare(p,s,ad,ctx);
    }
   }catch{sync();}
  }
  const timer=window.setInterval(tick,500);tick();
  return()=>{stopped=true;configReq?.abort();for(const r of pending.values())r.abort();clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',visibility);for(const e of ['pointerdown','keydown','wheel','touchstart','scroll','focusin','focusout'])window.removeEventListener(e,activity,true);current.current=empty();};
 },[]);
 const opening=eligible&&visible&&shows.opening&&active(shows.opening.ad,context)?shows.opening:null;
 const floating=eligible&&visible&&shows.floating&&active(shows.floating.ad,context)?shows.floating:null;
 useEffect(()=>{if(!opening)return;const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};},[opening]);
 const creative=(d:Display,p:Placement)=><PopupCreative key={d.ad.id+':'+d.ad.updated_at} display={d} opening={p==='opening'} onClose={()=>stop.current(p,'close')} onClick={()=>stop.current(p,'click')} onBroken={()=>stop.current(p,'broken')}/>;
 const floatingNode=floating?<aside data-cabuci-popup="floating" aria-label={'Iklan: '+floating.ad.title} style={{position:'fixed',zIndex:29,right:'max(12px, calc((100vw - 448px)/2 + 12px))',bottom:'calc(92px + env(safe-area-inset-bottom, 0px))',width:'clamp(76px,22vw,104px)'}}>{creative(floating,'floating')}</aside>:null;
 if(opening)return <dialog ref={dialog} data-cabuci-popup="opening" aria-label={'Iklan: '+opening.ad.title} onCancel={e=>{e.preventDefault();stop.current('opening','close');}} style={{position:'fixed',inset:0,margin:0,width:'100vw',height:'100dvh',maxWidth:'none',maxHeight:'none',border:0,padding:0,background:'transparent',overflow:'hidden'}}>
  <style>{'dialog[data-cabuci-popup]::backdrop{background:rgba(12,24,44,.58)}'}</style>
  <div style={{position:'absolute',top:12,left:0,right:0,bottom:floating?'calc(92px + env(safe-area-inset-bottom, 0px) + clamp(76px,22vw,104px) + 44px)':'12px',display:'flex',alignItems:'center',justifyContent:'center'}}>
   <div style={{width:floating?'min(85vw,340px,max(100px,calc((100dvh - 330px - env(safe-area-inset-bottom, 0px)) * 0.8)))':'min(85vw,340px,max(100px,calc((100dvh - 105px) * 0.8)))'}}>{creative(opening,'opening')}</div>
  </div>{floatingNode}
 </dialog>;
 return floatingNode;
}
