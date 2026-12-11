'use client';
import {useEffect,useRef,useState} from 'react';
import type {Format} from './rules';
import {permitsSlider} from './rules';
export type Slide={id:string;src:string;alt:string;kind:'image'|'video'};
export function SmartSlider({format,slides,auto=false,seconds=5}:{format:Format;slides:readonly Slide[];auto?:boolean;seconds?:number}){
 const enabled=permitsSlider(format);const media=enabled?slides.slice(0,5):slides.slice(0,1);
 const [index,setIndex]=useState(0),[visible,setVisible]=useState(false),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(true);
 const root=useRef<HTMLDivElement>(null),touch=useRef<{x:number;y:number}|null>(null);
 const count=media.length;const pos=count?index%count:0;const item=media[pos];
 useEffect(()=>{const el=root.current;if(!el||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting)),{threshold:0.6});observer.observe(el);return()=>observer.disconnect();},[]);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(m.matches);update();m.addEventListener('change',update);return()=>m.removeEventListener('change',update);},[]);
 useEffect(()=>{if(!auto||!enabled||count<2||paused||!visible||reduced||item?.kind==='video')return;const timer=window.setInterval(()=>{if(document.visibilityState==='visible')setIndex(i=>(i+1)%count);},Math.max(3,Math.min(15,seconds))*1000);return()=>window.clearInterval(timer);},[auto,enabled,count,paused,visible,reduced,seconds,item?.kind]);
 const step=(n:number)=>{if(count>1){setPaused(true);setIndex(i=>(i+n+count)%count);}};
 return <div ref={root} className="relative overflow-hidden rounded-lg bg-slate-100 aspect-video" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false);}} onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};setPaused(true);}} onTouchEnd={e=>{const p=touch.current;touch.current=null;if(!p)return;const dx=e.changedTouches[0].clientX-p.x,dy=e.changedTouches[0].clientY-p.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))step(dx<0?1:-1);}}>
 {item&&(item.kind==='video'?<video key={item.id} src={item.src} muted playsInline controls preload="none" className="h-full w-full object-contain"/>:<img key={item.id} src={item.src} alt={item.alt} loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover"/>)}
 {!item&&<div className="grid h-full place-items-center text-xs text-slate-500">Tidak ada media</div>}
 {count>1&&<><button type="button" aria-label="Media sebelumnya" onClick={()=>step(-1)} className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white">‹</button><button type="button" aria-label="Media berikutnya" onClick={()=>step(1)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white">›</button><div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-black/50 p-1">{media.map((s,n)=><button key={s.id} type="button" aria-label={`Media ${n+1}`} aria-current={pos===n?'true':undefined} onClick={()=>{setPaused(true);setIndex(n);}} className={`h-3 w-3 rounded-full ${pos===n?'bg-white':'bg-white/50'}`}/>)}</div></>}
 </div>;
}
