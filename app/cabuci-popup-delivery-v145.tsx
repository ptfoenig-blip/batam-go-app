'use client';
import {useEffect,useRef,useState} from 'react';
import type {AdContext,Campaign as LegacyCampaign} from './cabuci-advertising';
type Placement='opening'|'floating';
type Target=LegacyCampaign['target'];
type Policy={placement:Placement;enabled:boolean;rotation:'sequence'|'weighted'|'shuffle';session_idle_seconds:number;allow_first_launch:boolean;interval_mode:'session'|'active_browsing';min_interval_seconds:number;initial_browse_seconds:number;visible_seconds:number;max_per_session:number;max_per_day:number};
type Ad={id:string;placement:Placement;queue_position:number;title:string;cta:string;target:Target;priority:number;starts_at:string|null;ends_at:string|null;audience_district:string;audience_category:string;frequency_cap:number;media_kind:string;updated_at:string};
type Config={policies:Policy[];campaigns:Ad[]};
type Media={media:string;poster:string|null;kind:string;duration_ms:number;receipt:string|null};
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
 const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'popup_delivery_media',id:ad.id,version:ad.updated_at,...context,visitor:popupVisitor(),session}),cache:'no-store',signal});
 if(!r.ok)throw Error('Media');const d=await r.json();
 if(d.ok!==true||d.id!==ad.id||d.version!==ad.updated_at||!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(d.mime)||typeof d.media!=='string'||!d.media.startsWith('data:'+d.mime+';base64,')||d.media.length>1000100||!(d.poster===null||typeof d.poster==='string'&&d.poster.startsWith('data:image/jpeg;base64,')&&d.poster.length<54000)||d.kind!==ad.media_kind)throw Error('Media');
 const image=new Image();image.src=d.poster??d.media;if(d.kind!=='video'||d.poster)await image.decode();else throw Error('Poster');
 return {media:d.media,poster:d.poster,kind:d.kind,duration_ms:d.duration_ms,receipt:typeof d.receipt==='string'&&d.receipt.length<=1500?d.receipt:null};
}
const otherDialog=()=>!!document.querySelector('[role="dialog"]:not([data-cabuci-popup]),dialog[open]:not([data-cabuci-popup])');
const typing=()=>!!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
export default function CabuciPopupDelivery({eligible,context,onTarget}:{eligible:boolean;context:AdContext;onTarget:(target:Target)=>void}){
 const [show,setShow]=useState<Display|null>(null);const latest=useRef({eligible,context,onTarget});latest.current={eligible,context,onTarget};
 const current=useRef<Display|null>(null),lastAny=useRef(0),stop=useRef<(reason:'close'|'click'|'auto')=>void>(()=>{});
 const [posterOnly,setPosterOnly]=useState(false);const [suppressed,setSuppressed]=useState(false);const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(location.origin!==HOST)return;
  // A disabled or inaccessible local store fails closed, not into unlimited advertising.
  try{localStorage.setItem('cabuci_popup_probe','1');localStorage.removeItem('cabuci_popup_probe');}catch{return;}
  const controller=new AbortController();let stopped=false,running=false,config:Config|null=null,configAt=0,configAttempt=0,launchUntil=Date.now()+8000,lastActivity=Date.now(),lastTick=Date.now(),hiddenAt=document.hidden?Date.now():0;
  let pending:AbortController|null=null;const failed=new Set<string>();
  const allowed=()=>latest.current.eligible&&!document.hidden&&!otherDialog()&&!typing();
  // Persistence: hide temporarily during protected interactions, without dismissing the ad.
  const syncVisibility=()=>{if(current.current&&!stopped)setSuppressed(!allowed()||!config||Date.now()-configAt>45000||!active(current.current.ad,latest.current.context));};
  const close=(reason:'close'|'click'|'auto')=>{
   const d=current.current;if(!d)return;
   if(reason==='click'||reason==='close')popupTrack(d.media.receipt,reason==='click'?'click':'dismiss');
   if((reason==='close'||reason==='click')&&d.ad.placement==='floating'){
    const p=config?.policies.find(p=>p.placement==='floating');if(p)try{const s=read(p,Date.now());s.dismissed=true;write('floating',s);}catch{}
   }
   current.current=null;lastAny.current=Date.now();if(!stopped)setShow(null);
   if(reason==='click')latest.current.onTarget(d.ad.target);
  };
  stop.current=close;
  const activity=(e:Event)=>{lastActivity=Date.now();if(!current.current&&['pointerdown','keydown','wheel','touchstart'].includes(e.type))launchUntil=0;};
  const visibility=()=>{const now=Date.now();if(document.hidden){hiddenAt=now;pending?.abort();syncVisibility();launchUntil=0;}else{if(hiddenAt&&config?.policies.some(p=>now-hiddenAt>=p.session_idle_seconds*1000))launchUntil=now+8000;lastActivity=now;configAttempt=0;lastTick=now;hiddenAt=0;syncVisibility();void tick();}};
  const observe=new MutationObserver(syncVisibility);observe.observe(document.body,{childList:true,subtree:true});
  for(const e of ['pointerdown','keydown','wheel','touchstart','scroll'])window.addEventListener(e,activity,{passive:true,capture:true});document.addEventListener('visibilitychange',visibility);
  async function tick(){
   if(stopped||running||document.hidden)return;running=true;
   const now=Date.now(),elapsed=Math.min(2,Math.max(0,(now-lastTick)/1000));lastTick=now;
   try{
    if(now-configAttempt>=30000){configAttempt=now;const req=new AbortController();pending=req;const t=setTimeout(()=>req.abort(),4500);try{config=await getConfig(req.signal);configAt=Date.now();failed.clear();}catch{config=null;syncVisibility();}finally{clearTimeout(t);pending=null;}}
    if(stopped||document.hidden||!config||Date.now()-configAt>45000){syncVisibility();return;}
    const ctx=latest.current.context,states=new Map<Placement,Local>();
    for(const p of config.policies){const s=read(p,Date.now());if(Date.now()-lastActivity<60000){s.lastSeen=Date.now();if(p.placement==='floating'&&allowed()&&!current.current)s.browse+=elapsed;}write(p.placement,s);states.set(p.placement,s);}
    const d=current.current;if(d){
     // Stop only when the server withdraws the campaign, the creative changes, or its schedule expires.
     // A temporarily ineligible screen or audience context hides, but does not dismiss, the same creative.
     const live=config.campaigns.find(a=>a.id===d.ad.id&&a.updated_at===d.ad.updated_at);
     if(!live||!config.policies.some(p=>p.placement===d.ad.placement&&p.enabled)||(live.ends_at&&Date.parse(live.ends_at)<=Date.now())){close('auto');return;}
     setSuppressed(!allowed()||!active(live,ctx));return;
    }
    if(!allowed()||Date.now()-lastAny.current<5000)return;
    for(const placement of ['opening','floating'] as const){
     const p=config.policies.find(x=>x.placement===placement),s=states.get(placement);if(!p||!s||!p.enabled)continue;
     const now2=Date.now(),cooldown=now2-s.lastShown>=p.min_interval_seconds*1000;
     if(placement==='opening'&&(s.openingTried||now2>launchUntil))continue;
     if(placement==='floating'&&(s.dismissed||s.browse<p.initial_browse_seconds||(p.interval_mode==='active_browsing'&&s.sessionCount>0&&s.browse-s.browseAtLast<p.min_interval_seconds)))continue;
     if(s.first&&!p.allow_first_launch||s.dayCount>=p.max_per_day||s.sessionCount>=p.max_per_session||!cooldown)continue;
     const ad=choose(config.campaigns.filter(a=>a.placement===placement&&!failed.has(a.id+":"+a.updated_at)&&active(a,ctx)&&(!a.frequency_cap||(s.campaigns[a.id]??0)<a.frequency_cap)),p,s);
     if(placement==='opening'){s.openingTried=true;write(placement,s);}
     if(!ad)continue;
     const req=new AbortController();pending=req;const timeout=setTimeout(()=>req.abort(),4500);
     let media:Media;try{media=await getMedia(ad,ctx,req.signal,s.session);}catch{failed.add(ad.id+':'+ad.updated_at);continue;}finally{clearTimeout(timeout);pending=null;}
     if(stopped||!allowed()||current.current||latest.current.context.category!==ctx.category||latest.current.context.district!==ctx.district||!active(ad,ctx)||(placement==='opening'&&Date.now()>launchUntil))return;
     const fresh=read(p,Date.now());if(fresh.session!==s.session||fresh.dayCount>=p.max_per_day||fresh.sessionCount>=p.max_per_session||fresh.dismissed)return;
     fresh.lastSeen=Date.now();fresh.lastShown=Date.now();fresh.lastId=ad.id;fresh.lastPos=ad.queue_position;fresh.dayCount++;fresh.sessionCount++;fresh.campaigns[ad.id]=(fresh.campaigns[ad.id]??0)+1;fresh.browseAtLast=fresh.browse;write(placement,fresh);
     const display:Display={ad,media};
     setSuppressed(false);
     current.current=display;setPosterOnly(matchMedia('(prefers-reduced-motion: reduce)').matches&&!!media.poster);setShow(display);break;
    }
   }catch{close('auto');}finally{running=false;}
  }
  const timer=window.setInterval(()=>void tick(),1000);void tick();
  return()=>{stopped=true;controller.abort();pending?.abort();clearInterval(timer);observe.disconnect();document.removeEventListener('visibilitychange',visibility);for(const e of ['pointerdown','keydown','wheel','touchstart','scroll'])window.removeEventListener(e,activity,true);current.current=null;};
 },[]);
 // The current ad is retained while the marketplace is temporarily ineligible.
 useEffect(()=>{if(show?.ad.placement==='opening'&&eligible&&!suppressed){const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};}},[show,eligible,suppressed]);
 // Media duration is not a dismissal timer. Finite animations keep their last frame.
 // Best-effort viewability: at least half of the artwork onscreen, continuously for one second.
 useEffect(()=>{
  if(!show||!eligible||suppressed||!show.media.receipt)return;
  const node=document.querySelector<HTMLElement>('[data-cabuci-popup="'+show.ad.placement+'"] [data-popup-artwork]');if(!node)return;
  let ratio=0,visibleSince=0,recorded=false;
  const observer=new IntersectionObserver(entries=>{ratio=entries[0]?.intersectionRatio??0;if(ratio<.5)visibleSince=0;},{threshold:[0,.5,1]});observer.observe(node);
  const reset=()=>{if(document.hidden)visibleSince=0;};document.addEventListener('visibilitychange',reset);
  const timer=window.setInterval(()=>{
   if(recorded)return;
   const img=node.querySelector('img'),vid=node.querySelector('video');
   const ready=!!(img?.complete&&img.naturalWidth>0)||!!(vid&&(vid.readyState>=2||vid.poster));
   const visible=ratio>=.5&&!document.hidden&&current.current===show&&node.isConnected&&ready&&!otherDialog();
   if(!visible){visibleSince=0;return;}if(!visibleSince)visibleSince=performance.now();
   if(performance.now()-visibleSince>=1000){recorded=true;popupTrack(show.media.receipt,'impression');}
  },100);
  return()=>{clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',reset);};
 },[show,eligible,suppressed]);
 if(!show||!eligible||suppressed)return null;
 const {ad,media}=show,opening=ad.placement==='opening';
 const artwork=<>{media.kind==='video'&&!posterOnly?<video src={media.media} poster={media.poster??undefined} autoPlay muted playsInline preload="auto" onError={()=>setPosterOnly(true)} style={{width:'100%',height:'100%',objectFit:'contain',display:'block',pointerEvents:'none'}}/>:<img src={posterOnly&&media.poster?media.poster:media.media} alt={ad.title} onError={()=>{if(media.poster&&!posterOnly)setPosterOnly(true);else stop.current('auto');}} style={{width:'100%',height:'100%',objectFit:'contain',display:'block'}}/>}</>;
 const closeButton=<button type="button" aria-label="Tutup iklan" onClick={()=>stop.current('close')} style={{position:'absolute',right:-8,top:-10,width:44,height:44,borderRadius:'50%',background:'white',color:'#334155',border:'1px solid #dbe4ee',fontSize:27,lineHeight:1,zIndex:2,boxShadow:'0 2px 8px #0003'}}>×</button>;
 if(opening)return <dialog ref={dialog} data-cabuci-popup="opening" aria-label={'Iklan: '+ad.title} onCancel={e=>{e.preventDefault();stop.current('close');}} style={{position:'fixed',margin:'auto',inset:0,width:'min(85vw,340px)',border:0,padding:0,background:'transparent',overflow:'visible',maxHeight:'calc(100dvh - 80px)'}}><style>{'dialog[data-cabuci-popup]::backdrop{background:rgba(12,24,44,.58)}'}</style><div style={{position:'relative',background:'#fff',borderRadius:15,boxShadow:'0 10px 36px #0005'}}>{closeButton}<div style={{fontSize:10,color:'#64748b',padding:'5px 10px'}}>Iklan</div><button type="button" data-popup-artwork aria-label={ad.title} onClick={()=>stop.current('click')} style={{display:'block',width:'100%',aspectRatio:'4/5',maxHeight:'calc(100dvh - 170px)',overflow:'hidden',background:'#f8fafc'}}>{artwork}</button><button type="button" onClick={()=>stop.current('click')} style={{display:'block',width:'100%',padding:'12px',borderRadius:'0 0 15px 15px',background:'#0864d8',color:'#fff',fontWeight:700}}>{ad.cta} ›</button></div></dialog>;
 return <aside data-cabuci-popup="floating" aria-label={'Iklan: '+ad.title} style={{position:'fixed',zIndex:29,right:'max(12px, calc((100vw - 448px)/2 + 12px))',bottom:'calc(92px + env(safe-area-inset-bottom, 0px))',width:'clamp(76px,22vw,104px)',borderRadius:12,background:'#fff',boxShadow:'0 3px 12px #0f23433d'}}>{closeButton}<div style={{fontSize:9,color:'#64748b',padding:'3px 6px'}}>Iklan</div><button type="button" data-popup-artwork aria-label={ad.title} onClick={()=>stop.current('click')} style={{display:'block',width:'100%',aspectRatio:'1/1',overflow:'hidden',borderRadius:'0 0 12px 12px'}}>{artwork}</button></aside>;
}
