'use client';
import {useEffect,useRef,useState} from 'react';
import type {CommercialSliderConfig} from './cabuci-advertising';
const samples10=[{"id":"471d2bcd-f47b-4bf0-81e4-87da1494f32f","group":"popup","version":"2026-12-08T03:38:59.404958+00:00","slug":"vila"},{"id":"98566fb7-2cc2-409b-82e3-fcdcfb566498","group":"popup","version":"2026-12-08T05:19:00.699488+00:00","slug":"motor"},{"id":"local-auto","group":"feed","version":"2026-12-01T06:50:05.843177+00:00","slug":"mobil"},{"id":"local-property","group":"feed","version":"2026-12-01T06:50:05.843149+00:00","slug":"apartemen"},{"id":"4e48d66b-eb2d-4bff-a91b-ffa4757e4b37","group":"feed","version":"2026-12-11T10:06:26.882495+00:00","slug":"sepeda"}]
export function sample10(id:string,version?:string,group='feed'){
 return samples10.find(x=>x.id===id&&x.group===group&&x.version===version)?.slug
}
export default function CommercialSliderArt({id,config,sample,alt,className,fallback,top=false}:{id:string;sample?:string;config:CommercialSliderConfig;alt:string;className:string;fallback:string;top?:boolean}){
 const [index,setIndex]=useState(0),[visible,setVisible]=useState(false),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(true),[failed,setFailed]=useState(false);
 const root=useRef<HTMLSpanElement>(null),start=useRef<{x:number;y:number}|null>(null),suppress=useRef(0);
 const house=top&&config.demo&&!fallback&&config.count===3&&id==='top-original';
 const count=config.demo?(house||sample?3:1):config.count,pos=index%count;
 const step=(delta:number)=>setIndex(i=>(i+delta+count)%count);
 useEffect(()=>{const node=root.current;if(!node||!('IntersectionObserver' in window))return;const o=new IntersectionObserver(e=>setVisible(e.some(x=>x.isIntersecting&&x.intersectionRatio>=.5)),{threshold:[0,.5]});o.observe(node);return()=>o.disconnect();},[]);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(m.matches);sync();m.addEventListener('change',sync);return()=>m.removeEventListener('change',sync);},[]);
 useEffect(()=>{if(count<2||!visible||paused||reduced||failed)return;const t=window.setInterval(()=>{if(document.visibilityState==='visible')setIndex(i=>(i+1)%count);},2000);return()=>window.clearInterval(t);},[pos,count,visible,paused,reduced,failed]);
 useEffect(()=>{const b=root.current?.closest('button');if(!b)return;const key=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setIndex(i=>(i+(e.key==='ArrowRight'?1:-1)+count)%count);}};const focus=()=>setPaused(b.matches(':focus-visible')),blur=()=>setPaused(false);b.addEventListener('keydown',key);b.addEventListener('focus',focus);b.addEventListener('blur',blur);return()=>{b.removeEventListener('keydown',key);b.removeEventListener('focus',focus);b.removeEventListener('blur',blur);};},[count]);
 const src=house?`/cabuci-top-0${pos+1}.jpg`:config.demo?(sample?"/cabuci-r6/"+sample+pos+".webp":fallback):`/api/cabuci-ads?slider_image=${encodeURIComponent(id)}&slide=${pos}&version=${encodeURIComponent(config.version)}`;
 useEffect(()=>{if(!visible||count<2||failed||reduced)return;const next=(pos+1)%count;
 const img=new Image();img.src=house?'/cabuci-top-0'+(next+1)+'.jpg':sample&&config.demo?'/cabuci-r6/'+sample+next+'.webp':'/api/cabuci-ads?slider_image='+encodeURIComponent(id)+'&slide='+next+'&version='+encodeURIComponent(config.version)
 },[visible,count,failed,reduced,pos,house,sample,config.demo,id,config.version])
 return <span style={{overflow:'hidden',display:'block',position:'relative',...(className?'':{width:'100%',height:'100%',touchAction:'pan-y'})}} data-house-slide={house?pos:undefined} ref={root} className={className+' cabuci-commercial-slider'+(top?' cabuci-commercial-slider-top':'')} onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const p=start.current;start.current=null;if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){suppress.current=Date.now()+600;step(dx<0?1:-1);}}} onClickCapture={e=>{if(Date.now()<suppress.current){e.preventDefault();e.stopPropagation();suppress.current=0;}}}>
 {failed||!src?(fallback?<img src={fallback} alt={alt} className="cabuci-slider-image" loading="lazy"/>:<span className="cabuci-slider-unavailable">{alt}</span>):<img style={sample?{width:'100%',height:'100%',objectFit:'cover'}:undefined} key={config.demo?`${src}:${pos}`:src} src={src} alt={`${house?["Belanja di Batam","Radar CABUCI","Simpan favorit"][pos]:alt} — ${pos+1}/${count}`} className="cabuci-slider-image" loading="lazy" decoding="async" draggable={false} onError={()=>setFailed(true)}/>}
 {!failed&&count>1&&<><span aria-hidden="true" className="cabuci-slider-prev" onClick={e=>{e.preventDefault();e.stopPropagation();step(-1);}}>‹</span><span aria-hidden="true" className="cabuci-slider-next" onClick={e=>{e.preventDefault();e.stopPropagation();step(1);}}>›</span><span aria-hidden="true" className="cabuci-slider-dots">{Array.from({length:count},(_,i)=><i key={i} className={i===pos?'active':''}/>)}</span></>}
 </span>;
}
