'use client';
import {useEffect,useRef,useState} from 'react';
import type {CommercialSliderConfig} from './cabuci-advertising';
export default function CommercialSliderArt({id,config,alt,className,fallback,top=false}:{id:string;config:CommercialSliderConfig;alt:string;className:string;fallback:string;top?:boolean}){
 const [index,setIndex]=useState(0),[visible,setVisible]=useState(false),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(true),[failed,setFailed]=useState(false);
 const root=useRef<HTMLSpanElement>(null),start=useRef<{x:number;y:number}|null>(null),suppress=useRef(0);
 const count=config.count,pos=index%count;
 const step=(delta:number)=>setIndex(i=>(i+delta+count)%count);
 useEffect(()=>{const node=root.current;if(!node||!('IntersectionObserver' in window))return;const o=new IntersectionObserver(e=>setVisible(e.some(x=>x.isIntersecting&&x.intersectionRatio>=.5)),{threshold:[0,.5]});o.observe(node);return()=>o.disconnect();},[]);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(m.matches);sync();m.addEventListener('change',sync);return()=>m.removeEventListener('change',sync);},[]);
 useEffect(()=>{if(!config.autoplay||!visible||paused||reduced||failed)return;const t=window.setInterval(()=>{if(document.visibilityState==='visible')setIndex(i=>(i+1)%count);},config.seconds*1000);return()=>window.clearInterval(t);},[config.autoplay,config.seconds,count,visible,paused,reduced,failed]);
 useEffect(()=>{const b=root.current?.closest('button');if(!b)return;const key=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setIndex(i=>(i+(e.key==='ArrowRight'?1:-1)+count)%count);}};const focus=()=>setPaused(true),blur=()=>setPaused(false);b.addEventListener('keydown',key);b.addEventListener('focus',focus);b.addEventListener('blur',blur);return()=>{b.removeEventListener('keydown',key);b.removeEventListener('focus',focus);b.removeEventListener('blur',blur);};},[count]);
 const src=`/api/cabuci-ads?slider_image=${encodeURIComponent(id)}&slide=${pos}&version=${encodeURIComponent(config.version)}`;
 return <span ref={root} className={className+' cabuci-commercial-slider'+(top?' cabuci-commercial-slider-top':'')} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const p=start.current;start.current=null;if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){suppress.current=Date.now()+600;step(dx<0?1:-1);}}} onClickCapture={e=>{if(Date.now()<suppress.current){e.preventDefault();e.stopPropagation();suppress.current=0;}}}>
 {failed?(fallback?<img src={fallback} alt={alt} className="cabuci-slider-image" loading="lazy"/>:<span className="cabuci-slider-unavailable">{alt}</span>):<img key={src} src={src} alt={`${alt} — ${pos+1}/${count}`} className="cabuci-slider-image" loading="lazy" decoding="async" draggable={false} onError={()=>setFailed(true)}/>}
 {!failed&&<><span aria-hidden="true" className="cabuci-slider-prev" onClick={e=>{e.preventDefault();e.stopPropagation();step(-1);}}>‹</span><span aria-hidden="true" className="cabuci-slider-next" onClick={e=>{e.preventDefault();e.stopPropagation();step(1);}}>›</span><span aria-hidden="true" className="cabuci-slider-dots">{Array.from({length:count},(_,i)=><i key={i} className={i===pos?'active':''}/>)}</span></>}
 </span>;
}
