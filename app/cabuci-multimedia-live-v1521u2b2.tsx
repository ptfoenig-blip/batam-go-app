'use client';
import {useEffect,useRef,useState} from 'react';
import type {ReactNode,MouseEvent} from 'react';
import type {AdContext} from './cabuci-advertising';
export type MmLiveConfig={snapshot:string;autoplay:boolean;seconds:number;fit:'contain'|'cover';items:{kind:'image'|'animation'|'video';duration_ms:number}[]};
export function getMm(value:unknown):MmLiveConfig|null{
 const x=(value as {mm?:MmLiveConfig}|null)?.mm;
 if(!x||typeof x.snapshot!=='string'||!/^[a-f0-9-]{36}$/i.test(x.snapshot)||typeof x.autoplay!=='boolean'||!Number.isInteger(x.seconds)||x.seconds<2||x.seconds>15||!['contain','cover'].includes(x.fit)||!Array.isArray(x.items)||x.items.length<1||x.items.length>8||!x.items.every(m=>m&&['image','animation','video'].includes(m.kind)&&Number.isInteger(m.duration_ms)&&m.duration_ms>=0&&(m.kind!=='video'||m.duration_ms>0&&m.duration_ms<=15000)))return null;
 return x;
}
// At most one shared-renderer video plays at once. Legacy popup video is handled by the same play listener.
let playingVideo:HTMLVideoElement|null=null;
export default function LiveMultimedia({id,placement,config,context,alt,className='',fallback,active=true}:{id:string;placement:'commercial_feed'|'opening'|'floating';config:MmLiveConfig;context:AdContext;alt:string;className?:string;fallback?:ReactNode;active?:boolean}){
 const root=useRef<HTMLSpanElement>(null),video=useRef<HTMLVideoElement>(null),start=useRef<{x:number;y:number}|null>(null),suppress=useRef(0);
 const [index,setIndex]=useState(0),[visible,setVisible]=useState(false),[tab,setTab]=useState(false),[reduced,setReduced]=useState(true),[failure,setFailure]=useState(false),[asset,setAsset]=useState<{url:string;key:string}|null>(null),[ready,setReady]=useState(false);
 const count=config.items.length,pos=index%count,item=config.items[pos],key=`${config.snapshot}:${pos}:${context.category}:${context.district}`;
 const canLoad=active&&visible&&tab&&!failure;
 const moving=canLoad&&!reduced&&(count>1||config.autoplay);
 const urlBase=`/api/cabuci-ads?${new URLSearchParams({mm_id:id,placement,snapshot:config.snapshot,category:context.category,district:context.district})}`;
 const step=(d:number)=>{setReady(false);setIndex(i=>(i+d+count)%count);};
 useEffect(()=>{setIndex(0);setFailure(false);setReady(false);},[config.snapshot,context.category,context.district]);
 useEffect(()=>{const node=root.current;if(!node)return;if(!('IntersectionObserver'in window)){setVisible(true);return;}const obs=new IntersectionObserver(es=>setVisible(es.some(e=>e.isIntersecting&&e.intersectionRatio>=.5)),{threshold:[0,.5]});obs.observe(node);return()=>obs.disconnect();},[]);
 useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{setTab(!document.hidden);setReduced(m.matches);};sync();document.addEventListener('visibilitychange',sync);m.addEventListener('change',sync);return()=>{document.removeEventListener('visibilitychange',sync);m.removeEventListener('change',sync);};},[]);
 const pool=useRef(new Map<number,Promise<string>>());
 const kinds=config.items.map(x=>x.kind).join(',');
 useEffect(()=>{
  const cache=new Map<number,Promise<string>>();pool.current=cache;
  return()=>{for(const task of cache.values())void task.then(url=>URL.revokeObjectURL(url),()=>{});cache.clear()}
 },[canLoad,urlBase,kinds,reduced])
 useEffect(()=>{
  setReady(false);
  if(!canLoad||(reduced&&item.kind!=='image')){setAsset(null);return}
  const cache=pool.current;let valid=true;
  function get(n:number){
   const existing=cache.get(n);if(existing)return existing;
   const task=fetch(urlBase+'&slide='+n,{cache:'no-store',redirect:'error'}).then(async r=>{
    if(!r.ok)throw Error('Media');const b=await r.blob();
    if(!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(b.type)||b.size<1||b.size>500000||(kinds.split(',')[n]==='video')!==(b.type==='video/mp4'))throw Error('Media');
    return URL.createObjectURL(b)
   });
   cache.set(n,task);return task
  }
  void get(pos).then(url=>{if(!valid)return;setAsset({url,key});if(count>1&&!reduced)void get((pos+1)%count).catch(()=>{})},()=>{if(valid)setFailure(true)});
  return()=>{valid=false}
 },[canLoad,key,urlBase,pos,reduced,item.kind,kinds,count])
 // Recheck revocation even for a one-slide campaign. An unavailable new version falls back to legacy.
 useEffect(()=>{if(!canLoad)return;const abort=new AbortController();const poll=()=>{void fetch(urlBase+'&status=1',{cache:'no-store',signal:abort.signal}).then(r=>{if(!r.ok&&!abort.signal.aborted)setFailure(true);}).catch(()=>{if(!abort.signal.aborted)setFailure(true);});};const t=window.setInterval(poll,30000);return()=>{abort.abort();clearInterval(t);};},[canLoad,urlBase]);
 useEffect(()=>{if(!moving||!ready||count<2)return;const t=window.setTimeout(()=>{setReady(false);setIndex(i=>(i+1)%count);},2000);return()=>clearTimeout(t);},[moving,ready,count,item.kind,item.duration_ms,config.seconds,pos]);
 useEffect(()=>{const v=video.current;if(!v)return;if(!moving){v.pause();return;}void v.play().catch(()=>{});return()=>{v.pause();if(playingVideo===v)playingVideo=null;};},[moving,asset]);
 useEffect(()=>{const b=root.current?.closest('button');if(!b)return;const onKey=(e:KeyboardEvent)=>{if(count>1&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();setReady(false);setIndex(i=>(i+(e.key==='ArrowRight'?1:-1)+count)%count);}};b.addEventListener('keydown',onKey);return()=>b.removeEventListener('keydown',onKey);},[count]);
 const src=asset?.key===key&&canLoad?asset.url:'';
 const mediaStyle={width:'100%',height:'100%',display:'block',objectFit:config.fit} as const;
 const skip=(e:MouseEvent,d:number)=>{e.preventDefault();e.stopPropagation();step(d);};
 return <span ref={root} className={className+' cabuci-commercial-slider'+(className.includes('cabuci-top-custom-art')?' cabuci-commercial-slider-top':'')} style={className?undefined:{position:'relative',display:'block',overflow:'hidden',width:'100%',height:'100%',touchAction:'pan-y'}} onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const p=start.current;start.current=null;if(p&&count>1&&Math.abs(e.clientX-p.x)>30&&Math.abs(e.clientX-p.x)>Math.abs(e.clientY-p.y)){suppress.current=Date.now()+600;step(e.clientX<p.x?1:-1);}}} onClickCapture={e=>{if(Date.now()<suppress.current){e.preventDefault();e.stopPropagation();suppress.current=0;}}}>
 {src?(item.kind==='video'?<video data-cabuci-ad-video ref={video} key={src} src={src} muted playsInline preload="metadata" onLoadedData={()=>setReady(true)} onError={()=>setFailure(true)} onPlay={e=>{const v=e.currentTarget;if(playingVideo&&playingVideo!==v)playingVideo.pause();document.querySelectorAll<HTMLVideoElement>('video[data-cabuci-ad-video]').forEach(other=>{if(other!==v&&!other.paused)other.pause();});playingVideo=v;}} style={mediaStyle}/>:<img key={src} src={src} alt={alt} draggable={false} onLoad={()=>setReady(true)} onError={()=>setFailure(true)} style={mediaStyle}/>):(item.kind==='video'?null:fallback)??<span style={{display:'grid',placeItems:'center',minHeight:48,padding:8,fontSize:12}}>{alt}</span>}
 {canLoad&&!failure&&item.kind==='video'&&src&&!moving&&<span aria-hidden="true" style={{position:'absolute',top:'40%',left:'40%',background:'#0f172acc',color:'white',padding:8,borderRadius:20}} onClick={e=>{e.preventDefault();e.stopPropagation();const v=video.current;if(v&&!reduced){if(v.paused)void v.play().catch(()=>{});else v.pause();}}}>▶</span>}
 {canLoad&&!failure&&count>1&&<><span aria-hidden="true" className="cabuci-slider-prev" onClick={e=>skip(e,-1)}>‹</span><span aria-hidden="true" className="cabuci-slider-next" onClick={e=>skip(e,1)}>›</span><span aria-hidden="true" className="cabuci-slider-dots">{config.items.map((_,i)=><i key={i} className={i===pos?'active':''}/>)}</span></>}
 </span>;
}
