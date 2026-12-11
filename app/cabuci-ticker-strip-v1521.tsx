'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {styleBackground,type Message,type Target} from './lib/cabuci-ticker-v1521';
const fonts={system:'system-ui,sans-serif',rounded:'"Trebuchet MS",system-ui,sans-serif',serif:'Georgia,serif',mono:'ui-monospace,monospace'};
export default function TickerStrip({messages,onTarget}:{messages:Message[];onTarget?:(target:Target)=>void}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[visible,setVisible]=useState(false),[hidden,setHidden]=useState(false),[reduced,setReduced]=useState(false),[duration,setDuration]=useState(15),[distance,setDistance]=useState({width:320,text:320});
 const root=useRef<HTMLDivElement>(null),copy=useRef<HTMLSpanElement>(null);const m=messages[index%Math.max(1,messages.length)],id=m?.id;
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(q.matches),vis=()=>setHidden(document.hidden);sync();vis();q.addEventListener('change',sync);document.addEventListener('visibilitychange',vis);return()=>{q.removeEventListener('change',sync);document.removeEventListener('visibilitychange',vis);};},[]);
 useEffect(()=>{const el=root.current;if(!el)return;const o=new IntersectionObserver(e=>setVisible(e[0]?.isIntersecting??false));o.observe(el);return()=>o.disconnect();},[id]);
 useEffect(()=>{const el=root.current,t=copy.current;if(!el||!t||!m)return;const sync=()=>{const width=el.clientWidth,text=t.scrollWidth;setDistance({width,text});setDuration(Math.max(2,(width+text)/m.speed));};sync();const o=new ResizeObserver(sync);o.observe(el);o.observe(t);return()=>o.disconnect();},[id,m?.text,m?.size,m?.font,m?.weight,m?.italic,m?.speed,m?.kind]);
 useEffect(()=>{if(!reduced||paused||hidden||!visible||messages.length<2)return;const t=setTimeout(()=>setIndex(i=>(i+1)%messages.length),6000);return()=>clearTimeout(t);},[reduced,paused,hidden,visible,index,messages.length]);
 if(!m)return null;
 return <div className="relative flex items-center w-full overflow-hidden" style={{background:styleBackground(m),color:m.fg,minHeight:32,border:m.border?`1px solid ${m.borderColor}`:undefined,borderRadius:5,fontFamily:fonts[m.font],fontSize:m.size,fontWeight:m.weight,fontStyle:m.italic?'italic':'normal',textShadow:m.shadow?'0 1px 2px #0008':undefined}}>
 <style>{'@keyframes cabuciTickerLeft{from{transform:translateX(var(--ticker-w))}to{transform:translateX(calc(-1 * var(--ticker-text)))}}@keyframes cabuciTickerRight{from{transform:translateX(calc(-1 * var(--ticker-text)))}to{transform:translateX(var(--ticker-w))}}'}</style>
 <div ref={root} className="relative min-w-0 flex-1 overflow-hidden" style={{height:32}} >
 <span key={id} ref={copy} title={m.text} style={{display:'inline-flex',alignItems:'center',height:32,whiteSpace:'nowrap',paddingInline:8,animation:reduced?'none':`${m.direction==='left'?'cabuciTickerLeft':'cabuciTickerRight'} ${duration}s linear infinite`,animationPlayState:paused||hidden||!visible?'paused':'running',maxWidth:reduced?'100%':undefined,overflow:reduced?'hidden':undefined,textOverflow:reduced?'ellipsis':undefined,...({'--ticker-w':`${distance.width}px`,'--ticker-text':`${distance.text}px`} as CSSProperties)}} onAnimationIteration={()=>{if(!paused&&!hidden&&visible)setIndex(i=>(i+1)%messages.length);}}>{m.kind==='commercial'?'Iklan • ':m.kind==='emergency'?'Penting • ':''}{m.text}</span>{m.target!=='none'&&onTarget&&<button type="button" className="absolute inset-0 w-full" aria-label={"Buka tujuan: "+m.text} onClick={()=>onTarget(m.target)}/>}</div>
 {m.target!=='none'&&onTarget&&<button type="button" aria-label={"Buka tujuan: "+m.text} title="Buka tujuan pesan" className="shrink-0 px-2" onClick={()=>onTarget(m.target)}>›</button>}
 <button type="button" aria-label={paused?'Lanjutkan teks':'Jeda teks'} title={paused?'Lanjutkan':'Jeda'} className="shrink-0 px-2" onClick={()=>setPaused(v=>!v)}>{paused?'▶':'Ⅱ'}</button>
 </div>;
}
