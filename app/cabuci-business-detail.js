import {previewDetail} from './cabuci-ad-preview';
const api='/api/cabuci-ads';
const prefix='#iklan-bisnis/';
let active;
let audience={district:'unknown',category:'unknown'};
export function setCabuciAudience(context){audience=context}
function element(parent,tag,text='',style=''){
 const node=document.createElement(tag);
 node.textContent=text;node.style.cssText=style;parent.append(node);return node;
}
function button(parent,text,click){
 const b=element(parent,'button',text,'background:#edf5ff;color:#114da2;border:none;font:inherit;font-weight:650;cursor:pointer;border-radius:12px;padding:12px 16px;min-height:44px');
 b.type='button';b.onclick=click;return b;
}
function hide(){
 if(!active)return;
 const old=active;active=null;old.abort.abort();clearTimeout(old.timer);
 old.dialog.close();old.dialog.remove();document.body.style.overflow=old.overflow;
 if(old.focus?.isConnected)old.focus.focus?.({preventScroll:true});
}
function back(){
 const own=active?.own;hide();
 if(own)history.back();
 else if(location.hash.startsWith(prefix))history.replaceState(history.state,'',location.pathname+location.search);
}
function render(group,id,own){
 hide();
 const d=element(document.body,'dialog','','margin:auto;width:min(100%,520px);max-width:100%;max-height:94dvh;padding:0;border:0;border-radius:20px;box-shadow:0 0 0 100vmax #0b1c3880;color:#10284a;background:white;overflow:auto;overscroll-behavior:contain;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere');
 const state={dialog:d,abort:new AbortController(),overflow:document.body.style.overflow,focus:document.activeElement,own,timer:0};
 active=state;document.body.style.overflow='hidden';
 d.setAttribute('aria-label','Detail iklan bisnis');d.oncancel=e=>{e.preventDefault();back()};
 const bar=element(d,'header','','display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:white;position:sticky;top:0;z-index:1;border-bottom:1px solid #e1eaf6');
 button(bar,'← Kembali',back);
 element(bar,'span','Iklan bisnis','font-size:13px;font-weight:700;color:#39638f');
 const body=element(d,'section','','padding:20px');
 body.setAttribute('aria-live','polite');
 if(typeof d.showModal==='function')d.showModal();
 else {d.setAttribute('open','');d.style.cssText+=';position:fixed;inset:0;z-index:2147483647'}
 const popup=group==='popup';
 const load=async()=>{
  body.replaceChildren();element(body,'p','Memuat detail iklan…');
  const request=async(url,opts={})=>{
   const t=setTimeout(()=>state.abort.abort(),12000);
   try{
    const r=await fetch(url,{...opts,signal:state.abort.signal,cache:'no-store',redirect:'error'});
    if(!r.ok)throw Error();return await r.json();
   }finally{clearTimeout(t)}
  };
  try{
   const data=await request(api+(popup?'?popup_config=1':''));
   if(active!==state)return;
   const rows=data.campaigns.filter(a=>a.id===id&&a.enabled===true&&a.archived===false&&(!a.starts_at||Date.parse(a.starts_at)<=Date.now())&&(!a.ends_at||Date.parse(a.ends_at)>Date.now()));
   body.replaceChildren();
   if(rows.length!==1){element(body,'p','Iklan ini sudah tidak tersedia.');return}
   const a=rows[0];
   if(location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app' &&
      new URLSearchParams(location.search).get('simulasi')==='iklan' &&
      previewDetail(body,bar,group,id,back)){
     d.style.maxHeight='100dvh';d.style.borderRadius=innerWidth<=480?'0':'20px';
     if(a.ends_at){
       const stop=()=>{if(active!==state)return;const ms=Date.parse(a.ends_at)-Date.now();
       if(ms<=0)back();else state.timer=setTimeout(stop,Math.min(ms,86400000))};stop()
     }
     return;
   }
   const catalog=[{"group":"popup","id":"471d2bcd-f47b-4bf0-81e4-87da1494f32f","format":"opening","version":"2026-12-08T03:38:59.404958+00:00","shop":"Pesisir Stay Batam","location":"Nongsa","price":"1680000/2 malam","description":"Nikmati pengalaman menginap di vila privat di kawasan Nongsa, Batam. Tersedia dua kamar tidur, ruang keluarga, dapur lengkap, WiFi gratis, AC, area parkir dan sarapan untuk empat orang. Cocok untuk liburan keluarga dan akhir pekan.","terms":"Paket berlaku untuk 2 malam dan maksimal 4 orang. Check-in pukul 14.00 WIB dan check-out pukul 11.00 WIB. Iklan simulasi CABUCI, tidak menerima pemesanan aktual."}];
   const adFormat=popup?a.placement:(a.format==='strip'?'landscape':a.format);
   const match=location.origin==="https://batam-go-app-git-mobile-batam-go.vercel.app"&&catalog.find(item=>item.group===group&&item.id===a.id&&item.version===a.updated_at&&item.format===adFormat);
   if(match?.listing){
     const dest=new URL('/',location.origin);
     dest.searchParams.set('listing',match.listing);
     location.replace(dest.href);return;
   }
   const gallery=element(body,'div','','display:grid;grid-auto-flow:column;grid-auto-columns:100%;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:14px');
   function media(src,video=false){
    const m=element(gallery,video?'video':'img','','width:100%;max-height:52dvh;object-fit:contain;scroll-snap-align:start;background:#f4f7fb');
    if(video){m.controls=true;m.playsInline=true;m.preload='metadata'}else{m.alt=a.title;m.loading='lazy'}
    m.onerror=()=>m.replaceWith(document.createTextNode('Media belum dapat ditampilkan.'));
    m.src=src;
   }
   element(body,'h1',a.title,'font-size:23px;font-weight:750;line-height:1.25;margin:16px 0 10px');
   if(a.description)element(body,'p',a.description,'white-space:pre-line;color:#33465e;margin:0 0 18px');
   if(match?.shop){
    element(body,'h2',match.price,'font-size:22px;color:#095dd3;font-weight:800;margin:14px 0');
    element(body,'strong',match.shop);
    element(body,'p',match.location,'color:#44617e;margin:4px 0 18px');
    element(body,'h3','Detail penawaran','font-weight:700');
    element(body,'p',match.description,'white-space:pre-wrap;margin:6px 0 18px');
    element(body,'h3','Ketentuan','font-weight:700');
    element(body,'p',match.terms,'white-space:pre-wrap;margin:6px 0 18px');
   }
   const action=element(body,'div','','display:flex;gap:8px;flex-wrap:wrap;margin-top:16px');
   const link=location.origin+location.pathname+prefix+group+'/'+encodeURIComponent(id);
   const field=element(body,'input','','width:100%;box-sizing:border-box;font:13px system-ui;padding:12px 0;color:#405a78;background:white;border:0');
   field.readOnly=true;field.value=link;field.setAttribute('aria-label','Tautan iklan CABUCI');field.onclick=()=>field.select();
   const copy=button(action,'Salin tautan',async()=>{try{await navigator.clipboard.writeText(link);copy.textContent='Tersalin'}catch{field.focus();field.select();copy.textContent='Salin teks terpilih'}});
   if(navigator.share)button(action,'Bagikan',()=>navigator.share({title:a.title,url:link}).catch(()=>{}));
   if(a.ends_at){
    const expire=()=>{if(active!==state)return;const ms=Date.parse(a.ends_at)-Date.now();
     if(ms<=0){state.abort.abort();body.replaceChildren();element(body,'p','Masa tayang iklan sudah berakhir.')}
     else state.timer=setTimeout(expire,Math.min(ms,86400000))};
    expire();
   }
   const {district,category}=audience;
   if(a.mm?.items?.length){
    a.mm.items.slice(0,8).forEach((it,n)=>media(api+'?'+new URLSearchParams({mm_id:id,placement:popup?a.placement:'commercial_feed',snapshot:a.mm.snapshot,category,district,slide:String(n)}),it.kind==='video'));
   }else if(popup){
    try{
     const item=await request(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'popup_delivery_media',id,version:a.updated_at,district,category})});
     if(active!==state)return;
     if(item.id!==id||item.version!==a.updated_at||!/^data:(image\/(jpeg|png|gif|webp)|video\/mp4);base64,/.test(item.media))throw Error();
     media(item.media,item.media.startsWith('data:video/'));
    }catch{if(active===state)element(gallery,'p','Media belum tersedia.')}
   }else if(a.slider?.enabled!==false&&a.slider?.count&&!a.slider.demo){
    for(let i=0;i<Math.min(4,a.slider.count);i++)media(api+'?'+new URLSearchParams({slider_image:id,slide:String(i),version:a.slider.version}));
   }else if(a.image_hash)media(api+'?image='+encodeURIComponent(id));
   else if(id==='top-original')for(let i=1;i<=3;i++)media('/cabuci-top-0'+i+'.jpg');
   if(gallery.childElementCount>1)gallery.after(Object.assign(document.createElement('small'),{textContent:'Geser untuk melihat media lainnya'}));
  }catch{
   if(active!==state)return;
   body.replaceChildren();element(body,'p','Detail iklan belum dapat dimuat.');
   button(body,'Coba lagi',()=>render(group,id,own));
  }
 };
 void load();
}
function sync(){
 const match=/^#iklan-bisnis\/(feed|popup)\/([^/]+)$/.exec(location.hash);
 if(!match){hide();return}
 try{const id=decodeURIComponent(match[2]);if(id&&id.length<=80)render(match[1],id,false)}catch{hide()}
}
export function openCabuciDetail(group,id){
 if(!id||active)return;
 history.pushState(null,'',prefix+group+'/'+encodeURIComponent(id));
 render(group,id,true);
}
if(typeof window!=='undefined'){
 window.addEventListener('hashchange',sync);
 if(location.hash.startsWith(prefix))setTimeout(()=>{if(!active)sync()},100);
}
