'use client';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import TickerStrip from './cabuci-ticker-strip-v1521';
import {eligible,validate,type Config,type Target} from './lib/cabuci-ticker-v1521';
export default function SmartTicker({category,district,eligible:allow,onTarget}:{category:string;district:string;eligible:boolean;onTarget:(t:Target)=>void}){
 const key=`${category}/${district}`, [data,setData]=useState<{key:string;config:Config}|null>(null),[now,setNow]=useState(Date.now());
 useEffect(()=>{if(!allow){setData(null);return;}let live=true;let ctrl:AbortController|null=null;async function refresh(){if(document.hidden||ctrl)return;ctrl=new AbortController();try{const q=new URLSearchParams({ticker:'1',category,district});const r=await fetch('/api/cabuci-ads?'+q,{cache:'no-store',signal:ctrl.signal});if(!r.ok)throw Error();const j=await r.json();const config=validate(j.config);if(live)setData({key,config});}catch{if(live)setData(null);}finally{ctrl=null;}}void refresh();const timer=setInterval(refresh,30000),clock=setInterval(()=>{if(!document.hidden)setNow(Date.now());},1000);const vis=()=>{if(!document.hidden){setNow(Date.now());void refresh();}};document.addEventListener('visibilitychange',vis);return()=>{live=false;ctrl?.abort();clearInterval(timer);clearInterval(clock);document.removeEventListener('visibilitychange',vis);};},[allow,key,category,district]);
 if(!allow||data?.key!==key)return null;const messages=eligible(data.config,category,district,now);if(!messages.length)return null;const slot=document.getElementById(`cabuci-ticker-${data.config.position}`);return slot?createPortal(<TickerStrip messages={messages} onTarget={onTarget}/>,slot):null;
}
