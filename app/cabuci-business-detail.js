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
 const old=active;active=null;old.stop10?.();old.abort.abort();clearTimeout(old.timer);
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
   if(own && a.updated_at && id!=='top-original' && location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app'){
    const fmt=popup?a.placement:(a.format==='strip'?'landscape':a.format);
    const entry=links8.find(x=>x.group===group&&x.id===id&&x.version===a.updated_at&&x.format===fmt);
    const target=entry&&destination8(entry.url);
    if(target){
     const go=()=>{if(active!==state)return;if(a.ends_at&&Date.now()>=Date.parse(a.ends_at)){back();return}
      const el=element(body,'a','','display:none');el.rel='noopener noreferrer sponsored nofollow';el.referrerPolicy='no-referrer';el.href=target.url;
      history.replaceState(history.state,'',location.pathname+location.search);hide();document.body.append(el);el.click();el.remove()
     };
     go();return
    }
   }
   if(!a.updated_at){element(body,"p","Iklan ini perlu diperbarui.");return}
   if(location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app' &&
      new URLSearchParams(location.search).get('simulasi')==='iklan' && !catalogR6.some(x=>x.id===id) &&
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
     dest.searchParams.set('listing',match.listing);dest.searchParams.set('via','business');
     location.replace(dest.href);return;
   }
   const flex7=location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app'&&group==='feed'&&a.format==='top'&&flexCatalog7.find(c=>c.id===id&&c.version===a.updated_at);
   if(flex7){
    const info=flex7;
    if(Date.now()>=info.until){element(body,'p','Masa tayang sudah berakhir.');return}
    if(info.listing){location.replace(info.listing+"&via=business");return}
    const closeAt=()=>{if(active!==state)return;const left=info.until-Date.now();if(left<=0)back();else state.timer=setTimeout(closeAt,Math.min(60000,left))};closeAt();
    const holder=element(body,'div','','background:#0b1c34;border-radius:14px;overflow:hidden');
    gallery10(holder,info.files.map(src=>({src,video:src.endsWith('.mp4')})),info.title);
    element(body,'h1',info.title,'font-size:22px;font-weight:750;margin:14px 0 8px');
    if(info.kind==='event'){
     element(body,'strong',info.cat,'color:#1256be');
     const date=s=>new Date(s+':00+07:00').toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
     element(body,'p',date(info.start)+' – '+date(info.end)+' WIB','margin:8px 0');
     element(body,'p',info.place,'font-weight:600;margin-bottom:12px')
    }
    if(info.cost){const cost=element(body,'div',info.cost,'font-size:25px;color:#075bd8;font-weight:800;margin-top:12px');body.querySelector('h1')?.before(cost)}
    if(info.desc)element(body,'p',info.desc,'white-space:pre-line;margin:10px 0 16px');
    return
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
   body.replaceChildren();element(body,'p','Detail iklan belum dapat dimuat.');
   button(body,'Coba lagi',()=>render(group,routeId,own));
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
 bar.lastElementChild.textContent=guide?'Panduan CABUCI':'Iklan simulasi';
 const stage=e(body,'div','','position:relative;background:#081c37;display:grid;place-items:center;overflow:hidden');
 const pad=e(body,'div','','padding:0 18px');
 gallery10(stage,[...pictures.map(src=>({src:asset(src),video:false})),{src:asset('/cabuci-r6/'+c.slug+'.mp4'),video:true}],c.title);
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
  e(pad,'small','Simulasi dengan ilustrasi AI. Tidak menerima pemesanan atau pembayaran.','display:block;color:#70501f;background:#fff7e4;padding:10px;border-radius:10px;font-size:13px')
 }

}

const flexCatalog7=[];
