'use client'
import {useState,useEffect,useRef} from 'react'
import type {Ref} from 'react'
import type {Campaign} from './cabuci-advertising'
import {openCabuciDetail} from './cabuci-business-detail'
type Material={id:string;version:string;title:string;layout:string;until:number;files:string[];listing:string}
const catalog:Material[]=[]
export function useTopMaterial(c?:Campaign){
 const [now,setNow]=useState(0)
 useEffect(()=>{if(!catalog.length)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[])
 return now&&c?catalog.find(x=>x.id===c.id&&x.version===c.updated_at&&c.enabled&&!c.archived&&x.until>now):undefined
}
export function FlexTop({item,buttonRef,track}:{item:Material;buttonRef:Ref<HTMLButtonElement>;track:()=>void}){
 const [pos,setPos]=useState(0),[paused,pause]=useState(false),[visible,setVisible]=useState(false)
 const chosen11=Array.from(new Set(item.files.filter(src=>src.endsWith('.mp4')===item.files[0]?.endsWith('.mp4'))))
 item={...item,files:chosen11,layout:chosen11.length===1?'one':item.layout}
 const root=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=root.current;if(!el)return
 const observer=new IntersectionObserver(es=>setVisible(es[0].intersectionRatio>=.5),{threshold:.5});observer.observe(el);return()=>observer.disconnect()},[])
 useEffect(()=>{const list=root.current?.querySelectorAll('video');if(!list)return
 const sync=()=>list.forEach(v=>{if(!visible||document.hidden||paused||matchMedia('(prefers-reduced-motion: reduce)').matches)v.pause();else void v.play().catch(()=>{})})
 sync();document.addEventListener('visibilitychange',sync);return()=>document.removeEventListener('visibilitychange',sync)},[visible,paused,pos])
 useEffect(()=>{if(item.layout!=='slides'||item.files.length<2||paused||!visible||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const t=setInterval(()=>{if(!document.hidden)setPos(p=>(p+1)%item.files.length)},2000);return()=>clearInterval(t)},[item.layout,item.files.length,visible,paused,pos])
 const parts=item.layout==='split'?item.files:[item.files[pos%item.files.length]]
 return <div ref={root} style={{position:'relative',margin:'8px 0',overflow:'hidden',borderRadius:18,background:'#082d61'}}>
 <button ref={buttonRef} type="button" aria-label={item.title} style={{display:'flex',width:'100%',aspectRatio:'3.5',gap:2,alignItems:'stretch',cursor:'pointer'}} onClick={()=>{track();openCabuciDetail('feed',item.id)}}>
 {parts.map(src=>{const style={minWidth:0,width:'100%',height:'100%',flex:1,objectFit:'contain' as const};return src.endsWith('.mp4')?<video key={src} src={src} muted loop playsInline preload="metadata" style={style}/>:<img key={src} style={style} src={src} alt={item.title}/>})}
 </button>
 <div style={{display:'flex',alignItems:'center',padding:'4px 10px',fontSize:12,color:'white',gap:8}}>
 <button type="button" onClick={()=>{track();openCabuciDetail('feed',item.id)}} style={{minWidth:0,textAlign:'left',color:'white',padding:'8px 0',fontSize:13,fontWeight:650,flex:1,overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>Iklan · {item.title}</button><button type="button" onClick={()=>{track();openCabuciDetail('feed',item.id)}} style={{fontSize:13,color:'#10294a',background:'#ffdc68',padding:'7px 12px',borderRadius:10,fontWeight:750}}>Lihat ›</button>
 {item.layout==='slides'&&<button type="button" aria-label="Media berikutnya" style={{padding:6}} onClick={()=>setPos(p=>(p+1)%item.files.length)}>{pos+1}/{item.files.length} ›</button>}
 {(item.layout==='slides'||parts.some(x=>x.endsWith('.mp4')))&&<button type="button" style={{padding:6}} onClick={()=>pause(!paused)}>{paused?'Lanjut':'Jeda'}</button>}
 </div></div>
}
