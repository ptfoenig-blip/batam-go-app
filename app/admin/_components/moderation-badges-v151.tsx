"use client";
import {useEffect,useState} from 'react';
import {adminRequest} from './admin-client';
export type QueueBadge=number|'30+'|'unavailable'|null;
export function wantedBadge(d:unknown):QueueBadge{
 const x=d as {ok?:boolean;items?:unknown[]}|null;
 if(x?.ok!==true||!Array.isArray(x.items)||x.items.length>30)return 'unavailable';
 return x.items.length===30?'30+':x.items.length;
}
export function chatBadge(d:unknown):QueueBadge{
 const x=d as {ok?:boolean;counts?:{open?:number;in_review?:number}}|null;
 const a=x?.counts?.open,b=x?.counts?.in_review;
 if(x?.ok!==true||typeof a!=='number'||typeof b!=='number'||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<0||!Number.isSafeInteger(a+b))return 'unavailable';
 return a+b;
}
export function useModerationBadges(wanted:boolean,chat:boolean,seat:number){
 const [counts,setCounts]=useState<{wanted:QueueBadge;chat:QueueBadge}>({wanted:null,chat:null});
 useEffect(()=>{
  let alive=true,running=false,again=false;
  setCounts({wanted:null,chat:null});
  if(!wanted&&!chat)return;
  const get=async(module:'wanted'|'chat',body:Record<string,unknown>,parse:(d:unknown)=>QueueBadge):Promise<QueueBadge>=>{
   try{return parse(await adminRequest('module',{module,body}));}catch{return 'unavailable';}
  };
  async function refresh(){
   if(!alive||document.visibilityState!=='visible')return;
   if(running){again=true;return;}running=true;
   try{
    const [w,c]=await Promise.all([wanted?get('wanted',{action:'queue',state:'pending'},wantedBadge):Promise.resolve(null),chat?get('chat',{action:'queue',limit:1},chatBadge):Promise.resolve(null)]);
    if(alive)setCounts({wanted:w,chat:c});
   }finally{running=false;if(again&&alive){again=false;void refresh();}}
  }
  const trigger=()=>{void refresh();};
  trigger();const timer=window.setInterval(trigger,60000);
  document.addEventListener('visibilitychange',trigger);window.addEventListener('cabuci-moderation-updated',trigger);
  return()=>{alive=false;window.clearInterval(timer);document.removeEventListener('visibilitychange',trigger);window.removeEventListener('cabuci-moderation-updated',trigger);};
 },[wanted,chat,seat]);
 return {wanted:wanted?counts.wanted:null,chat:chat?counts.chat:null};
}
export function ModerationBadge({value}:{value:QueueBadge}){
 if(value===null||value===0)return null;
 const error=value==='unavailable';
 const label=error?'Jumlah antrean belum tersedia':`${value} pekerjaan perlu ditinjau`;
 return <span className={'cabuci-mod-badge'+(error?' cabuci-mod-badge-error':'')} title={label} aria-label={label}>{error?'?':value}</span>;
}
