import links8 from './cabuci-links8.json';
function destination8(raw){
 if(typeof raw!=='string'||raw.length>1024||!/^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(raw)||/[\s\\\x00-\x1f\x7f<>"]|%0[ad]/i.test(raw))return null;
 try{
  const u=new URL(raw),h=u.hostname;
  if(u.protocol!=='https:'||u.username||u.password||u.port||h.length>253||!h.includes('.')||!h.split('.').every(p=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p))||!/[.][a-z]{2,63}$/.test(h)||/\.(?:localhost|local|lan|internal|invalid|test|example|home|arpa|onion)$/.test(h)||h==='batam-go-app-git-mobile-batam-go.vercel.app'||u.href.length>1024)return null;
  const hosts={'tiktok.com':'TikTok','youtube.com':'YouTube','youtu.be':'YouTube','facebook.com':'Facebook','fb.watch':'Facebook','fb.com':'Facebook','instagram.com':'Instagram','threads.net':'Threads','x.com':'X','linkedin.com':'LinkedIn'};
  const key=Object.keys(hosts).find(k=>h===k||h.endsWith('.'+k));
  return {url:u.href,host:h,label:key?hosts[key]:'website'};
 }catch{return null}
}
import {previewDetail} from './cabuci-ad-preview';
const listing11=[];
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
 const old=active;active=null;old.unlock11?.();old.stop10?.();old.abort.abort();clearTimeout(old.timer);
 old.dialog.querySelectorAll('video').forEach(v=>v.pause());old.dialog.close();old.dialog.remove();document.body.style.overflow=old.overflow;
 if(old.focus?.isConnected)old.focus.focus?.({preventScroll:true});
}
function back(){
 const own=active?.own;hide();
 if(own)history.back();
 else if(location.hash.startsWith(prefix))history.replaceState(history.state,'',location.pathname+location.search);
}
function render(group,id,own){
 const routeId=id;
 const top=/^top-original~(belanja|radar|favorit)$/.exec(id);
 if(group==='feed'&&top)id='top-original';
 hide();
 const d=element(document.body,'dialog','','margin:auto;width:min(100%,520px);max-width:100%;max-height:94dvh;padding:0;border:0;border-radius:20px;box-shadow:0 0 0 100vmax #0b1c3880;color:#10284a;background:white;overflow:auto;overscroll-behavior:contain;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere');
 const state={dialog:d,abort:new AbortController(),overflow:document.body.style.overflow,focus:document.activeElement,own,timer:0};
 active=state;document.body.style.overflow='hidden';
 d.classList.add('cabuci-detail10');d.style.overflowX='hidden';
 const css=document.createElement('style');css.textContent='.cabuci-detail10{scrollbar-width:none}.cabuci-detail10::-webkit-scrollbar{display:none}';d.append(css);
 d.setAttribute('aria-label','Detail iklan bisnis');d.oncancel=e=>{e.preventDefault();back()};
 const bar=element(d,'header','','display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:white;position:sticky;top:0;z-index:1;border-bottom:1px solid #e1eaf6');
 button(bar,'← Kembali',back);
 element(bar,'span','Iklan bisnis','font-size:13px;font-weight:700;color:#39638f');
 const body=element(d,'section','','padding:16px;overflow-wrap:anywhere');
   d.style.width='min(100%,460px)';
   if(innerWidth<=480){d.style.maxHeight='100dvh';d.style.height='100dvh';d.style.borderRadius='0'}
   bar.style.background='white';bar.style.boxShadow='0 1px 8px #15325d0d';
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
   if(!a.updated_at){element(body,"p","Iklan ini perlu diperbarui.");return}
   if(location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app' &&
      id==='top-original' && new URLSearchParams(location.search).get('simulasi')==='iklan' && !catalogR6.some(x=>x.id===id) &&
      previewDetail(body,bar,group,id,back)){
     d.style.maxHeight='100dvh';d.style.borderRadius=innerWidth<=480?'0':'20px';
     if(a.ends_at){
       const stop=()=>{if(active!==state)return;const ms=Date.parse(a.ends_at)-Date.now();
       if(ms<=0)back();else state.timer=setTimeout(stop,Math.min(ms,86400000))};stop()
     }
     return;
   }
   const catalog=[{"group":"popup","id":"471d2bcd-f47b-4bf0-81e4-87da1494f32f","format":"opening","version":"2026-12-08T03:38:59.404958+00:00","shop":"Pesisir Stay Batam","location":"Nongsa","price":"1680000/2 malam","description":"Nikmati pengalaman menginap di vila privat di kawasan Nongsa, Batam. Tersedia dua kamar tidur, ruang keluarga, dapur lengkap, WiFi gratis, AC, area parkir dan sarapan untuk empat orang. Cocok untuk liburan keluarga dan akhir pekan.","terms":"Paket berlaku untuk 2 malam dan maksimal 4 orang. Check-in pukul 14.00 WIB dan check-out pukul 11.00 WIB. Materi referensi CABUCI, tidak menerima pemesanan aktual."}];
   const adFormat=popup?a.placement:(a.format==='strip'?'landscape':a.format);
   const match=location.origin==="https://batam-go-app-git-mobile-batam-go.vercel.app"&&catalog.find(item=>item.group===group&&item.id===a.id&&item.version===a.updated_at&&item.format===adFormat);
   if(id!=='top-original'){
    await present11({a,group,request,body,bar,d,state,own,match,load});return
   }
   const campaignR6=location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app'&&catalogR6.find(x=>x.group===group&&x.id===a.id&&x.version===a.updated_at&&x.format===adFormat&&(!x.cta||x.slug===(top?.[1]||'belanja')));
   if(campaignR6&&!a.mm?.items?.length&&!(a.slider?.count&&!a.slider.demo&&a.slider.enabled!==false)){
     const c={...campaignR6};
     if(match?.shop)Object.assign(c,{shop:match.shop,area:match.location,desc:match.description,terms:match.terms});
     const link=location.origin+location.pathname+prefix+group+'/'+encodeURIComponent(routeId);
     showR6(body,bar,c,link,back,x=>x);
     if(a.ends_at){
       const stop=()=>{if(active!==state)return;const ms=Date.parse(a.ends_at)-Date.now();
       if(ms<=0)back();else state.timer=setTimeout(stop,Math.min(ms,86400000))};stop()
     }
     return;
   }
   const gallery=element(body,'div'),slides10=[];
   function media(src,video=false){slides10.push({src,video})}
   element(body,'h1',a.title,'font-size:23px;font-weight:750;line-height:1.25;margin:16px 0 10px');
   if(a.description)element(body,'p',a.description,'white-space:pre-line;color:#33465e;margin:0 0 18px');
   if(match?.shop){
    const amount=element(body,'h2',match.price,'font-size:25px;color:#075bd8;font-weight:800;margin:12px 0 0');body.querySelector('h1')?.before(amount);
    element(body,'strong',match.shop);
    element(body,'p',match.location,'color:#44617e;margin:4px 0 18px');
    element(body,'h3','Detail penawaran','font-weight:700');
    element(body,'p',match.description,'white-space:pre-wrap;margin:6px 0 18px');
    element(body,'h3','Ketentuan','font-weight:700');
    element(body,'p',match.terms,'white-space:pre-wrap;margin:6px 0 18px');
   }
   if(a.ends_at){
    const expire=()=>{if(active!==state)return;const ms=Date.parse(a.ends_at)-Date.now();
     if(ms<=0){state.stop10?.();state.abort.abort();body.replaceChildren();element(body,'p','Masa tayang iklan sudah berakhir.')}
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
   if(active===state)gallery10(gallery,slides10,a.title);
  }catch{
   if(active!==state)return;
   state.stop10?.();state.unlock11?.();
   body.replaceChildren();element(body,'p','Detail iklan belum dapat dimuat.');
   button(body,'Coba lagi',()=>render(group,routeId,own));
  }
 };
 void load();
}
const preview11='https://batam-go-app-git-mobile-batam-go.vercel.app';
function outside11(group,a,format){
 if(typeof location==='undefined'||location.origin!==preview11||a.id==='top-original')return null;
 const row=links8.find(x=>x.group===group&&x.id===a.id&&x.version===a.updated_at&&x.format===format);
 return row&&destination8(row.url)
}
function format11(a){return a.format==='strip'?'landscape':a.format}
function sample11(group,a,format){
 return location.origin===preview11&&catalogR6.find(x=>!x.cta&&x.id===a.id&&x.group===group&&x.version===a.updated_at&&x.format===format)
}
export function ready11(a){
 if(!['tile','strip','top'].includes(a.format)||a.id==='top-original')return true;
 const fmt=format11(a);
 return !!(a.image_hash||a.mm?.items?.length||(!a.slider?.demo&&a.slider?.count&&a.slider.enabled!==false)||outside11('feed',a,fmt)||sample11('feed',a,fmt)||
 (location.origin===preview11&&(flexCatalog7.some(c=>c.id===a.id&&c.version===a.updated_at&&c.until>Date.now()&&c.files?.length)||listing11.some(c=>c.id===a.id&&c.version===a.updated_at&&c.format===fmt))))
}
async function present11({a,group,request,body,bar,d,state,own,match,load}){
 const popup=group==='popup',fmt=popup?a.placement:format11(a);
 const target=outside11(group,a,fmt);
 const root=document.documentElement,was=root.style.overflow;
 root.style.overflow='hidden';state.unlock11=()=>{root.style.overflow=was};
 d.style.cssText+=';display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden!important;width:min(100%,520px);height:min(100dvh,850px);max-height:100dvh;background:#081b32;color:white';
 bar.style.cssText='display:flex;align-items:center;justify-content:space-between;flex:none;padding:max(6px,env(safe-area-inset-top)) 12px 6px;background:#081b32';
 bar.firstElementChild.style.cssText='padding:8px;background:none;border:none;color:white;cursor:pointer;font-weight:650;min-height:38px';
 bar.lastElementChild.style.color='#bfd9fc';
 body.style.cssText='display:flex;flex-direction:column;min-height:0;flex:1;overflow:hidden;padding:0 0 env(safe-area-inset-bottom);overflow-wrap:anywhere';
 body.removeAttribute('aria-live');
 const alive=()=>active===state&&(!a.ends_at||Date.parse(a.ends_at)>Date.now());
 function deadline(end){
  clearTimeout(state.timer);
  const run=()=>{if(active!==state)return;const left=end-Date.now();if(left<=0)back();else state.timer=setTimeout(run,Math.min(left,60000))};run()
 }
 if(a.ends_at)deadline(Date.parse(a.ends_at));
 if(target){
  const go=()=>{if(!alive())return;const link=element(body,'a','','display:none');link.href=target.url;link.rel='sponsored nofollow noreferrer noopener';link.referrerPolicy='no-referrer';
   history.replaceState(history.state,'',location.pathname+location.search);hide();document.body.append(link);link.click();link.remove()};
  if(own)go();else button(body,'Buka '+target.label+' ↗',go).style.margin='auto';
  return
 }
 let title=a.title,meta='',info=[a.description],simulation=false,listing='';
 const sample=sample11(group,a,fmt);
 const flex=location.origin===preview11&&fmt==='top'&&flexCatalog7.find(c=>c.id===a.id&&c.version===a.updated_at);
 let sources=[];
 const file=(src,video=false)=>({src,video});
 const attach=match?.listing||(flex?.listing?new URL(flex.listing,location.origin).searchParams.get('listing'):null);
 if(attach&&/^[0-9a-f-]{36}$/i.test(attach)){
  const r=await request('/api/cabuci-marketplace-detail?listing_id='+encodeURIComponent(attach));
  const l=r.listing;if(!l||l.id!==attach||!Array.isArray(l.photos))throw Error();
  title=l.title;meta=['Rp '+Number(l.price_idr).toLocaleString('id-ID'),l.district].join(' · ');info=[l.description];
  sources=l.photos.filter(x=>Number.isInteger(x.position)&&x.position>0&&x.position<=5).map(x=>file('/api/cabuci-marketplace-photo?listing_id='+attach+'&position='+x.position));
  listing='/?listing='+attach+'&via=business'
 }else if(flex){
  deadline(Math.min(flex.until,a.ends_at?Date.parse(a.ends_at):Infinity));
  title=flex.title;meta=[flex.cost,flex.place].filter(Boolean).join(' · ');
  const date=s=>s&&new Date(s+':00+07:00').toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
  info=[flex.cat,flex.kind==='event'?date(flex.start)+' – '+date(flex.end)+' WIB':'',flex.desc];
  sources=flex.files.map(x=>file(x,x.endsWith('.mp4')))
 }else{
  if(match?.shop){meta=[match.shop,match.location,match.price].filter(Boolean).join(' · ');info=[match.description,match.terms]}
  const {district,category}=audience;
  if(a.mm?.items?.length){
   sources=a.mm.items.slice(0,8).map((x,i)=>file(api+'?'+new URLSearchParams({mm_id:a.id,placement:popup?a.placement:'commercial_feed',snapshot:a.mm.snapshot,category,district,slide:String(i)}),x.kind==='video'))
  }else if(!popup&&a.slider?.count&&!a.slider.demo&&a.slider.enabled!==false){
   sources=Array.from({length:Math.min(4,a.slider.count)},(_,i)=>file(api+'?'+new URLSearchParams({slider_image:a.id,slide:String(i),version:a.slider.version})))
  }else if(sample){
   simulation=true;title=sample.title;meta=[match?.shop||sample.shop,match?.location||sample.area].filter(Boolean).join(' · ');
   info=[sample.price+' / '+sample.unit,match?.description||sample.desc,...sample.spec.map(x=>x.replace('|',' · ')),match?.terms||sample.terms,'Materi referensi CABUCI. Tidak menerima pemesanan atau pembayaran.'];
   sources=sample.slug==='motor'?[file('/cabuci-r6/motor.mp4',true)]:[0,1,2].map(i=>file('/cabuci-r6/'+sample.slug+i+'.webp'))
  }else if(popup){
   const item=await request(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'popup_delivery_media',id:a.id,version:a.updated_at,district,category})});
   if(item.id!==a.id||item.version!==a.updated_at||!/^data:(image\/(jpeg|png|gif|webp)|video\/mp4);base64,/.test(item.media))throw Error();
   sources=[file(item.media,item.media.startsWith('data:video/'))]
  }else if(a.image_hash)sources=[file(api+'?image='+encodeURIComponent(a.id)+'&v='+encodeURIComponent(a.updated_at))]
 }
 if(!alive())return;
 bar.lastElementChild.textContent=simulation?'Referensi iklan':'Iklan bisnis';
 const slides=sources.filter((x,i)=>x.video===sources[0].video&&sources.findIndex(y=>y.src===x.src)===i);
 let timer,stopped=matchMedia('(prefers-reduced-motion: reduce)').matches,idx=0,media,disposed=false;
 const failed=new Set();
 const ctl=(el,txt,fn)=>{const b=button(el,txt,fn);b.style.cssText='font:600 13px system-ui;background:#183756;color:#fff;border:0;border-radius:20px;min-height:38px;padding:7px 13px;cursor:pointer';return b};
 function unavailable(){
  dispose();body.replaceChildren();const msg=element(body,'div','','padding:24px;text-align:center;margin:auto');
  element(msg,'p','Materi iklan belum tersedia.','margin-bottom:14px');ctl(msg,'Coba lagi',()=>{state.unlock11();load()})
 }
 function dispose(){disposed=true;clearTimeout(timer);media?.pause?.();document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',resize)}
 state.stop10=dispose;
 if(!slides.length){unavailable();return}
 const screen=element(body,'div','','display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden');
 const stage=element(screen,'div','','position:relative;flex:1;min-height:0;overflow:hidden;background:#03101f;touch-action:pan-y');
 const controls=element(screen,'div','','display:flex;justify-content:center;gap:6px;align-items:center;padding:6px;flex:none');
 const caption=element(screen,'div','','display:flex;align-items:center;gap:10px;padding:8px 14px 14px;min-height:0;flex:none');
 const label=element(caption,'div','','min-width:0;flex:1');
 const short='white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
 if(meta)element(label,'div',meta,short+'font-size:12px;color:#98d9ff');
 element(label,'h1',title,short+'font-size:17px;font-weight:750;margin:0');
 const text=[title,meta,...info].filter(Boolean).join('\n\n');
 const panel=element(body,'div','','display:none;min-height:0;flex:1;flex-direction:column;padding:12px 18px;background:white;color:#102949;overflow:hidden');
 const page=element(panel,'div','','flex:1;min-height:0;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;font:16px/1.5 system-ui');
 const nav=element(panel,'div','','display:flex;justify-content:space-between;align-items:center;padding-top:8px;gap:5px');
 let pages=[],number=0;
 function draw(){page.textContent=pages[number];prev.disabled=!number;next.disabled=number>=pages.length-1;counter.textContent=(number+1)+' / '+pages.length}
 function fit11(){
  if(!media||disposed||screen.style.display==='none')return;
  const w=media.naturalWidth||media.videoWidth,h=media.naturalHeight||media.videoHeight;
  if(!w||!h)return;
  const wanted=Math.ceil(stage.clientWidth*h/w+bar.offsetHeight+caption.offsetHeight+controls.offsetHeight+parseFloat(getComputedStyle(body).paddingBottom)+2);
  d.style.height='min(100dvh,'+Math.min(850,Math.max(330,wanted))+'px)';
  d.style.borderRadius=d.offsetHeight<innerHeight-10?'18px':'0'
 }
 function resize(){
  if(panel.style.display==='none'){fit11();return}
  let rest=Array.from(text);pages=[];
  while(rest.length){
   let l=1,r=rest.length;
   while(l<r){const n=Math.ceil((l+r)/2);page.textContent=rest.slice(0,n).join('');if(page.scrollHeight<=page.clientHeight)l=n;else r=n-1}
   if(l<rest.length){const space=rest.slice(0,l).lastIndexOf(' ');if(space>l*.65)l=space+1}
   pages.push(rest.splice(0,l).join('').trim())
  }
  number=Math.min(number,Math.max(0,pages.length-1));draw()
 }
 const prev=ctl(nav,'‹',()=>{number--;draw()}),counter=element(nav,'small',''),next=ctl(nav,'›',()=>{number++;draw()});
 prev.setAttribute('aria-label','Halaman sebelumnya');next.setAttribute('aria-label','Halaman berikutnya');
 ctl(nav,'Kembali',()=>{panel.style.display='none';screen.style.display='flex';fit11();sync()});
 if(listing)ctl(caption,'Produk',()=>location.assign(listing));
 ctl(caption,'Info',()=>{screen.style.display='none';panel.style.display='flex';sync();resize()});
 window.addEventListener('resize',resize);
 const video=slides[0].video,many=slides.length>1;
 let toggle,count,sound;
 function sync(){
  clearTimeout(timer);if(!media||disposed)return;
  const run=!stopped&&!document.hidden&&panel.style.display==='none'&&alive();
  if(toggle)toggle.textContent=stopped?(video?'Putar':'Lanjut'):'Jeda';
  if(video){if(run)media.play().catch(()=>{if(!disposed&&run&&media.paused){stopped=true;toggle.textContent='Putar'}});else media.pause()}
  else if(run&&many&&media.complete&&media.naturalWidth)timer=setTimeout(()=>show(idx+1),2000)
 }
 function show(n){
  if(disposed||!alive())return;
  clearTimeout(timer);media?.pause?.();
  if(failed.size>=slides.length){unavailable();return}
  idx=(n+slides.length)%slides.length;
  while(failed.has(idx))idx=(idx+1)%slides.length;
  if(count)count.textContent=(idx+1)+' / '+slides.length;
  stage.replaceChildren();
  const m=media=element(stage,video?'video':'img','','display:block;width:100%;height:100%;object-fit:contain');
  m.onerror=()=>{if(media===m&&!disposed){failed.add(idx);show(idx+1)}};
  if(video){
   m.onloadedmetadata=fit11;m.muted=true;m.playsInline=true;m.loop=!many;sound.textContent='Suara';
   m.onended=()=>show(idx+1);m.setAttribute('aria-label',title)
  }else{m.alt=title+' · '+(idx+1);m.draggable=false;m.onload=()=>{if(media===m){fit11();sync()}}}
  m.src=slides[idx].src;sync()
 }
 if(many){
  const left=ctl(controls,'‹',()=>show(idx-1));left.setAttribute('aria-label','Sebelumnya');count=element(controls,'small','');
  const right=ctl(controls,'›',()=>show(idx+1));right.setAttribute('aria-label','Berikutnya');
  let x,y;stage.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;clearTimeout(timer)};
  stage.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y))show(idx+(dx<0?1:-1));else sync()};stage.ontouchcancel=sync
 }
 if(video||many)toggle=ctl(controls,'Jeda',()=>{stopped=!stopped;sync()});else controls.remove();
 if(video)sound=ctl(controls,'Suara',()=>{media.muted=!media.muted;sound.textContent=media.muted?'Suara':'Bisukan'});
 document.addEventListener('visibilitychange',sync);show(0)
}
function sync(){
 const match=/^#iklan-bisnis\/(feed|popup)\/([^/]+)$/.exec(location.hash);
 if(!match){hide();return}
 try{const id=decodeURIComponent(match[2]);if(id&&id.length<=80)render(match[1],id,false)}catch{hide()}
}
export function openCabuciDetail(group,id){
 if(!id||active)return;
 if(group==='feed'&&id==='top-original'&&location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app'){
   const pos=Number(document.querySelector('[data-house-slide]')?.dataset.houseSlide||0);
   id+='~'+(['belanja','radar','favorit'][pos]||'belanja');
 }
 history.pushState(null,'',prefix+group+'/'+encodeURIComponent(id));
 render(group,id,true);
}
if(typeof window!=='undefined'){
 window.addEventListener('hashchange',sync);
 if(location.hash.startsWith(prefix))setTimeout(()=>{if(!active)sync()},100);
}

const catalogR6=[{"id":"471d2bcd-f47b-4bf0-81e4-87da1494f32f","group":"popup","title":"Akhir pekan di vila privat","price":"Rp 1.680.000","unit":"2 malam","area":"Nongsa","shop":"Pesisir Stay Batam","desc":"Dua kamar tidur dengan ruang keluarga dan dapur pribadi. Cocok untuk keluarga yang ingin beristirahat di Batam. Pilih tanggal masuk saat menghubungi pengelola.","spec":["Kapasitas|4 tamu","Check-in|14.00 WIB","Check-out|11.00 WIB"],"terms":"Harga termasuk sarapan. Jadwal dapat diubah satu kali hingga tiga hari sebelum kedatangan.","slug":"vila","format":"opening","version":"2026-12-08T03:38:59.404958+00:00"},{"id":"98566fb7-2cc2-409b-82e3-fcdcfb566498","group":"popup","title":"Paket servis motor harian","price":"Rp 149.000","unit":"motor","area":"Batu Aji","shop":"Pitstop Motor","desc":"Mesin terasa kasar atau tarikan mulai berat? Teknisi memeriksa rem, lampu, ban dan kelistrikan, lalu menjelaskan hasilnya sebelum mengganti komponen.","spec":["Durasi|45–60 menit","Jam layanan|09.00–17.00","Oli|Hingga 0,8 L"],"terms":"Untuk motor 110–150 cc. Suku cadang tambahan harus disetujui terlebih dahulu.","slug":"motor","format":"floating","version":"2026-12-08T05:19:00.699488+00:00"},{"id":"local-auto","group":"feed","title":"Paket detailing mobil","price":"Rp 650.000","unit":"mobil","area":"Lubuk Baja","shop":"Kilau Auto Studio","desc":"Paket meliputi cuci eksterior, poles satu tahap, wax pelindung, vakum kabin dan pembersihan dasbor. Mobil diperiksa bersama pemilik sebelum pengerjaan.","spec":["Durasi|4–5 jam","Kendaraan|Sedan & hatchback","Pengerjaan|Di studio"],"terms":"Harga untuk mobil ukuran kecil dan sedang. Perbaikan cat dan penyok terpisah.","slug":"mobil","format":"tile","version":"2026-12-01T06:50:05.843177+00:00"},{"id":"local-property","group":"feed","title":"Sewa apartemen berperabot","price":"Rp 3.800.000","unit":"bulan","area":"Bengkong","shop":"Sisi Kota Residence","desc":"Apartemen dengan ruang tamu, kamar tidur dan dapur ringkas. AC, lemari dan meja makan tersedia. Cocok untuk satu atau dua penghuni.","spec":["Luas|42 m²","Minimal sewa|3 bulan","Kamar tidur|1"],"terms":"Di luar biaya air dan listrik. Deposit satu bulan sewa.","slug":"apartemen","format":"landscape","version":"2026-12-01T06:50:05.843149+00:00"},{"id":"4e48d66b-eb2d-4bff-a91b-ffa4757e4b37","group":"feed","title":"Sewa sepeda keliling kota","price":"Rp 65.000","unit":"4 jam","area":"Batam Kota","shop":"Kayuh Batam","desc":"Sepeda kota untuk perjalanan santai. Termasuk helm dan kunci pengaman. Ambil dan kembalikan di titik yang sama.","spec":["Ambil mulai|07.00 WIB","Pengembalian|18.00 WIB","Tipe|Sepeda kota"],"terms":"Perpanjangan sesuai ketersediaan. Satu paket untuk satu pengguna.","slug":"sepeda","format":"landscape","version":"2026-12-11T10:06:26.882495+00:00"},{"id":"top-original","group":"feed","format":"top","slug":"belanja","title":"Belanja di Batam","desc":"Cari barang dengan kata kunci, lalu pilih kategori dan wilayah. Ketuk foto untuk memeriksa kondisi, harga, dan lokasi sebelum menghubungi penjual.","cta":"Jelajahi iklan","slide":0,"version":"2026-12-01T06:50:05.842115+00:00"},{"id":"top-original","group":"feed","format":"top","slug":"radar","title":"Radar CABUCI","desc":"Buka Radar dan masukkan barang incaran, misalnya “motor”. Pilih wilayah pencarian, lalu simpan. Ketuk pencarian yang tersimpan untuk melihat iklan yang sesuai.","cta":"Buka Radar","slide":1,"version":"2026-12-01T06:50:05.842115+00:00"},{"id":"top-original","group":"feed","format":"top","slug":"favorit","title":"Simpan favorit","desc":"Ketuk ikon hati pada iklan yang ingin Anda lihat lagi. Buka Favorit untuk membandingkan pilihan. Ketuk hati sekali lagi untuk menghapusnya dari koleksi. Favorit terpisah dari jumlah Suka.","cta":"Buka Favorit","slide":2,"version":"2026-12-01T06:50:05.842115+00:00"}];
function gallery10(stage,source,title){
 const slides=source.filter((s,i)=>source.findIndex(x=>s.src===x.src)===i);
 if(!slides.length)return;
 const owner=active, many=slides.length>1, motion=matchMedia('(prefers-reduced-motion: reduce)');
 const strip=element(stage.parentNode,'div','','display:flex;align-items:center;gap:6px;padding:10px 0;max-width:100%;flex-wrap:wrap');
 stage.after(strip);
 stage.style.cssText='position:relative;background:#0b2039;overflow:hidden;border-radius:14px;touch-action:pan-y;display:grid;place-items:center;max-width:100%;min-width:0';
 if(!many)strip.remove();
 let pos=0,timer,paused=motion.matches,visible=true,start,ready=false;
 const media=slides.map(({src,video},i)=>{
  const m=element(stage,video?'video':'img','','width:100%;height:auto;max-height:48dvh;object-fit:contain;display:none;'+(many?'aspect-ratio:1;':''));
  if(video){m.playsInline=true;m.controls=true;m.preload='metadata';m.muted=many;
   m.onloadeddata=()=>{if(pos===i){ready=true;arm()}};
   m.onpointerdown=()=>{if(many)pause(true)}
  }else{m.alt=title+' · Gambar '+(i+1);m.draggable=false;m.onload=()=>{if(pos===i){ready=true;arm()}}}
  m.onerror=()=>{m.dataset.failed='1';if(pos===i){ready=true;note.style.display='block';arm()}};
  m.src=src;return m
 });
 const note=element(stage,'span','Media belum tersedia','display:none;color:white;position:absolute;padding:10px');
 const thumbs=many?slides.map(({src,video},i)=>{
  const b=button(strip,video?'▶':'',()=>show(i,true));
  b.style.cssText='cursor:pointer;background:#10294a;color:white;padding:0;width:46px;height:46px;overflow:hidden;border-radius:10px;border:2px solid #dae6f1';
  b.setAttribute('aria-label',video?'Putar video '+(i+1):'Gambar '+(i+1));
  if(!video){const img=element(b,'img','','width:100%;height:100%;object-fit:cover');img.alt='';img.onerror=()=>{b.textContent=String(i+1)};img.src=src}
  return b
 }):[];
 const toggle=button(strip,'Jeda',()=>pause(!paused));
 toggle.style.cssText+=';padding:7px 10px;margin-left:auto;font-size:12px';
 function pause(on){paused=on;toggle.textContent=on?'Lanjut':'Jeda';arm()}
 function arm(){
  clearTimeout(timer);
  if(!many||paused||!visible||document.hidden||active!==owner||!stage.isConnected)return;
  timer=setTimeout(()=>{if(active===owner&&stage.isConnected&&!document.hidden)show(pos+1,false)},ready?2000:10000)
 }
 function show(i,manual){
  pos=(i+slides.length)%slides.length;
  media.forEach((m,j)=>{if(j!==pos)m.pause?.();m.style.display=j===pos?'block':'none'});
  thumbs.forEach((b,j)=>{b.style.borderColor=pos===j?'#0863ec':'#dae6f1';b.setAttribute('aria-pressed',String(j===pos))});
  const m=media[pos],v=slides[pos].video;
  note.style.display=m.dataset.failed?'block':'none';
  ready=!!m.dataset.failed||(v?m.readyState>=2:m.complete);
  if(v&&manual)paused=true;
  if(v&&visible&&!document.hidden&&(manual||(many&&!paused))) {m.muted=!manual;void m.play().catch(()=>{})}
  pause(paused)
 }
 if(many){
  stage.ontouchstart=e=>{start=e.touches[0];clearTimeout(timer)};
  stage.ontouchcancel=()=>{start=null;arm()};
  stage.ontouchend=e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;start=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))show(pos+(dx<0?1:-1),true);else arm()};
  stage.tabIndex=0;stage.onkeydown=e=>{if(e.target===stage&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(pos+(e.key==='ArrowRight'?1:-1),true)}}
 }
 const sync=()=>{if(!visible||document.hidden)media[pos].pause?.();else if(many&&!paused&&slides[pos].video)void media[pos].play().catch(()=>{});arm()};
 const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()});
 io.observe(stage);document.addEventListener('visibilitychange',sync);
 owner.stop10=()=>{clearTimeout(timer);io.disconnect();document.removeEventListener('visibilitychange',sync);media.forEach(m=>m.pause?.())};
 show(0,false)
}
function showR6(body,bar,c,link,back,asset){
 const guide=!!c.cta;
 const e=element;
 const pictures=guide?['/cabuci-top-0'+(c.slide+1)+'.jpg',...({radar:['motor0','motor2'],favorit:['apartemen0','sepeda0'],belanja:['sepeda0','mobil0']}[c.slug]).map(s=>'/cabuci-r6/'+s+'.webp')]:[0,1,2].map(i=>'/cabuci-r6/'+c.slug+i+'.webp');
 body.style.padding='0 0 20px';
 bar.lastElementChild.textContent=guide?'Panduan CABUCI':'Referensi iklan';
 const stage=e(body,'div','','position:relative;background:#081c37;display:grid;place-items:center;overflow:hidden');
 const pad=e(body,'div','','padding:0 18px');
 gallery10(stage,pictures.map(src=>({src:asset(src),video:false})),c.title);
 if(!guide){
  const price=e(pad,'div',c.price,'color:#075bd8;font-size:25px;font-weight:800;letter-spacing:-.6px');
  e(price,'span',' / '+c.unit,'color:#556579;font-size:14px;font-weight:500')
 }
 e(pad,'h1',c.title,'margin:4px 0 10px;font-size:22px;line-height:1.22;font-weight:750;color:#10233e');
 if(!guide){
  e(pad,'div',c.shop+'  ·  '+c.area+', Batam','font-size:14px;color:#475e79;font-weight:600');
  const specs=e(pad,'div','','display:flex;flex-wrap:wrap;gap:8px;margin:16px 0');
  for(const line of c.spec){const [key,val]=line.split('|');const box=e(specs,'div',key,'flex:1 1 80px;background:#f1f6fd;padding:10px;border-radius:12px;font-size:12px;color:#526882');e(box,'strong',val,'display:block;color:#153654;font-size:14px;margin-top:4px')}
 }
 const para='line-height:1.6;font-size:15px;color:#344a61;margin:6px 0 14px;white-space:pre-line';
 e(pad,'p',c.desc,para);
 if(guide){
  const b=button(pad,c.cta,()=>{back();window.dispatchEvent(new CustomEvent('cabuci-r6-guide',{detail:c.slug}))});
  b.style.cssText+=';background:#095dd8;color:white;width:100%';
 }else{
  const terms=e(pad,'details','','margin:14px 0');e(terms,'summary','Ketentuan','cursor:pointer;font-weight:700');e(terms,'p',c.terms,para);
  e(pad,'small','Materi referensi dengan gambar AI. Tidak menerima pemesanan atau pembayaran.','display:block;color:#70501f;background:#fff7e4;padding:10px;border-radius:10px;font-size:13px')
 }

}

const flexCatalog7=[];
