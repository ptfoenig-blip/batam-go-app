"use client";
// Preview runs only shared presentation components. No user hooks, API clients or campaign trackers.
import {HomeHeader,HomeCategories,HomeLocalBanner,HomeDiscovery,HomeListingCard,HomePromoCard,HomeNavigation,HomeStyles,UIIcon,GuestRadarCard,ProfileBrand,GuestProfileIntro,CatalogDetailBody} from "../../cabuci-home-visual-v16c2";
import {Fragment} from "react";
import {RichChatSafety,RICH_CHAT_WALLPAPER,ChatMessageBubble,WantedHeading,RadarWantedTabs,WantedItemBody,PopupVisualFrame} from "../../cabuci-preview-shared-v16c4b";
import {FeedCreative} from "../../lib/cabuci-feed-creative-v1521b2";
import type {Layout} from "../../lib/cabuci-layout-v1521b2";
export const previewScreens=[{id:'home',label:'Beranda'},{id:'category',label:'Kategori · Elektronik'},{id:'favorites',label:'Favorit'},{id:'detail',label:'Detail katalog'},{id:'radar',label:'Radar · Tamu'},{id:'profile',label:'Profil · Tamu'},{id:'wanted',label:'Wanted · Simulasi'},{id:'chat',label:'Chat · Simulasi'},{id:'splash',label:'Splash · Konsep'},{id:'opening',label:'Opening Ads · Gambar'},{id:'floating',label:'Floating Ads · Gambar'},{id:'advertising',label:'Format iklan · Contoh'}] as const;
export type PreviewScreen=typeof previewScreens[number]['id'];
export type PreviewObject="header"|"categories"|"banner"|"discovery"|"cards"|"navigation";
const fixtures = [
  {
    "id": "preview-rumah-minimalis",
    "title": "Rumah minimalis dengan taman",
    "image": "/cabuci-demo/9976121.jpg",
    "price": 850000000,
    "district": "Batam"
  },
  {
    "id": "preview-sedan-hijau",
    "title": "Sedan modern warna hijau",
    "image": "/cabuci-demo/12681057.jpg",
    "price": 175000000,
    "district": "Batam"
  },
  {
    "id": "preview-smartphone",
    "title": "Smartphone dengan aksesori",
    "image": "/cabuci-demo/6370366.jpg",
    "price": 3250000,
    "district": "Batam"
  },
  {
    "id": "preview-bor-listrik",
    "title": "Bor listrik untuk DIY",
    "image": "/cabuci-demo/8487757.jpg",
    "price": 450000,
    "district": "Batam"
  },
  {
    "id": "preview-sofa",
    "title": "Sofa abu-abu",
    "image": "/cabuci-demo/19857224.jpg",
    "price": 2250000,
    "district": "Batam"
  },
  {
    "id": "preview-apartemen-balkon",
    "title": "Apartemen dengan balkon kaca",
    "image": "/cabuci-demo/35818904.jpg",
    "price": 485000000,
    "district": "Batam"
  },
  {
    "id": "preview-motor-sport",
    "title": "Motor sport hitam",
    "image": "/cabuci-demo/11964873.jpg",
    "price": 26500000,
    "district": "Batam"
  },
  {
    "id": "preview-laptop",
    "title": "Laptop untuk kerja",
    "image": "/cabuci-demo/27200831.jpg",
    "price": 6500000,
    "district": "Batam"
  }
];
const noop=()=>{};
const demoTile={format:'tile',theme:'ocean',title:'Jelajahi otomotif',description:'Contoh iklan tile',cta:'Lihat iklan'} as const;
const demoStrip={format:'strip',theme:'aqua',title:'Temukan properti',description:'Contoh iklan landscape',cta:'Jelajahi'} as const;
const selectors:Record<PreviewObject,string>={header:'.cabuci-header',categories:'.cabuci-categories',banner:'.cabuci-promo',discovery:'.cabuci-discovery-v142',cards:'.cabuci-listings',navigation:'.cabuci-nav'};
export function HomeDesignPreview({config,desktopView,screen,selected,onSelect}:{config:Layout;screen:PreviewScreen;desktopView:boolean;selected:PreviewObject|null;onSelect?:(o:PreviewObject)=>void}){
 const home=screen==='home'||screen==='category'||screen==='detail'||screen==='opening'||screen==='floating';
 const tab=screen==='profile'?'account':screen==='radar'||screen==='wanted'?'radar':screen==='favorites'?'favorites':screen==='chat'?'chat':'home';
 const rows=screen==='category'?fixtures.filter((_,i)=>i===2||i===7):screen==='favorites'?fixtures.slice(0,3):fixtures;
 return <div className={`cabuci-shell min-h-screen flex justify-center font-sans text-slate-900${home?' cabuci-layout-home':''}`} onClickCapture={e=>{e.preventDefault();e.stopPropagation();if(!onSelect)return;const el=e.target as Element;for(const [id,selector] of Object.entries(selectors))if(el.closest?.(selector)){onSelect(id as PreviewObject);break;}}}>
  <div className="cabuci-app min-h-screen flex flex-col relative">
   <HomeStyles desktopView={desktopView} config={home?config:null}/>
   {onSelect&&<style>{Object.values(selectors).map(x=>`${x}{cursor:pointer}`).join('')+(selected?`${selectors[selected]}{outline:3px solid #7c3aed!important;outline-offset:-3px;}`:'')}</style>}
   <HomeHeader selectedDistrict="Semua Batam" districts={["Semua Batam"]} searchQuery="" onDistrict={noop} onSearch={noop} onSearchAction={noop} onFavorites={noop} notification={<button type="button" className="cabuci-header-action relative" aria-label="Notifikasi"><UIIcon name="bell"/></button>}/>
   <main className="cabuci-main flex-1" data-cabuci-tab={tab}>
    {home&&<>
    {config.order.map(block=>block==='categories'?<HomeCategories key={block} selectedCategory={screen==='category'?'elektronik':'semua'} onCategory={noop}/>:block==='banner'?<HomeLocalBanner key={block} onOpen={noop}/>:<HomeDiscovery key={block} disabled={false} onOpen={noop}/>)}
    <h2 className="cabuci-feed-title-v144">Iklan di Batam</h2>
    <div className="cabuci-listings cabuci-listings-v143" aria-label="Iklan di Batam">{rows.map((ad,i)=><Fragment key={ad.id}>{screen!=='category'&&i===2&&<HomePromoCard promo={demoTile} onOpen={noop}><FeedCreative promo={demoTile}/></HomePromoCard>}{screen!=='category'&&i===5&&<HomePromoCard promo={demoStrip} onOpen={noop}><FeedCreative promo={demoStrip}/></HomePromoCard>}<HomeListingCard ad={ad} compact={i>=5} favorite={false} demo={true} test={false} fast={true} onOpen={noop} onFavorite={noop}/></Fragment>)}</div>
    <p className="cabuci-catalog-note">Iklan berlabel Contoh adalah ilustrasi, bukan barang yang dijual.</p>
    </>}
    {screen==='favorites'&&<><h2 className="cabuci-section-title">Favorit</h2><div className="cabuci-listings" aria-label="Iklan favorit">{rows.map(ad=><HomeListingCard key={ad.id} ad={ad} compact={false} favorite={true} demo={true} test={false} fast={true} onOpen={noop} onFavorite={noop}/>)}</div><p className="cabuci-catalog-note">Iklan berlabel Contoh adalah ilustrasi, bukan barang yang dijual.</p></>}
    {screen==='radar'&&<div className="space-y-3"><RadarWantedTabs tab="radar" setTab={noop}/><GuestRadarCard onLogin={noop}/></div>}
    {screen==='profile'&&<section className="rounded-2xl bg-white p-4 shadow-sm space-y-3"><ProfileBrand/><h2 className="font-extrabold">Mode Tamu</h2><GuestProfileIntro unavailable={false} onLogin={noop}/><label className="block text-xs">Lokasi pencarian<select className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value="Semua Batam" onChange={noop}><option>Semua Batam</option></select></label><button type="button" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">Lihat iklan di lokasi ini</button><p className="text-xs text-slate-500">Preview bagian profil tamu. Pengaturan suara, login dan layanan akun tidak aktif.</p></section>}
    {screen==='wanted'&&<div className="space-y-3"><RadarWantedTabs tab="wanted" setTab={noop}/><WantedHeading/><div className="flex gap-2"><button type="button" className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white">Barang dicari</button><button type="button" className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">Permintaan saya</button></div><section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold">Kategori<select disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option>Semua kategori</option></select></label><label className="text-xs font-bold">Lokasi<select disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option>Semua Batam</option></select></label></div><button type="button" className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white">+ Buat permintaan barang</button></section>{[{title:'Dicari laptop untuk kerja',category:'Elektronik',district:'Batam Kota',description:'Kondisi baik, lengkap dengan charger.',maxPrice:6500000},{title:'Dicari bor listrik',category:'Perkakas',district:'Sekupang',description:'Untuk pekerjaan ringan.',maxPrice:450000}].map(x=><section key={x.title} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"><WantedItemBody {...x} expiresAt="2027-01-15T00:00:00+07:00"/><button type="button" className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">Tawarkan barang</button></section>)}</div>}
    {screen==='advertising'&&<><h2 className="cabuci-section-title">Format iklan CABUCI</h2><div className="cabuci-listings cabuci-listings-v143">{([['tile','ocean','Tile'],['strip','aqua','Landscape'],['feature','ocean','Feature'],['portrait','aqua','Portrait'],['compact','ocean','Compact']] as const).map(([format,theme,title])=>{const promo={format,theme,title,description:'Contoh format iklan',cta:'Lihat iklan'};return <HomePromoCard key={format} promo={promo} onOpen={noop}><FeedCreative promo={promo}/></HomePromoCard>;})}</div><div className="mt-3"><HomeLocalBanner onOpen={noop}/></div></>}
   </main>
   <HomeNavigation activeTab={tab} disabled={false} onTab={noop}/>
   {screen==='chat'&&<div className="fixed inset-0 z-[60] flex justify-center overflow-hidden bg-slate-100"><section aria-label="Simulasi percakapan" className="flex h-full min-h-0 w-full max-w-md flex-col overflow-hidden bg-white shadow-sm"><div className="flex shrink-0 items-center gap-2 border-b border-cyan-100 bg-gradient-to-r from-cyan-50 via-white to-indigo-50 px-3 py-2"><button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl">←</button><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><UIIcon name="chat"/></div><div className="min-w-0 flex-1"><h2 className="font-extrabold">Penjual</h2><p className="text-xs text-slate-500">Pengguna CABUCI</p></div><button type="button" className="h-11 w-9 text-xl">⋮</button></div><div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-3 py-2"><img src={fixtures[7].image} alt="Laptop contoh" className="h-14 w-14 shrink-0 rounded-lg object-cover"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{fixtures[7].title}</p><p className="text-sm font-bold text-blue-700">Rp 6.500.000</p><p className="text-xs text-slate-500">Batam · elektronik</p></div></div><div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#edf5f7] p-3" style={{backgroundImage:RICH_CHAT_WALLPAPER}}><RichChatSafety/>{[{mine:true,body:'Halo, apakah barang masih tersedia?',time:'09.10'},{mine:false,body:'Masih tersedia. Silakan tanyakan kondisi barang.',time:'09.11'},{mine:true,body:'Bisa kirim foto detail barang?',time:'09.12'}].map(m=><ChatMessageBubble key={m.time} mine={m.mine}><p className="whitespace-pre-wrap break-words text-sm">{m.body}</p><p className={'mt-1 text-right text-[10px] '+(m.mine?'text-blue-100':'text-slate-500')}>{m.time}{m.mine?' ✓✓':''}</p></ChatMessageBubble>)}</div><div className="shrink-0 space-y-2 border-t border-slate-100 bg-white px-3 py-2"><div className="flex gap-1.5 overflow-x-auto">{['Nego harga','Minta foto','Tanya lokasi'].map(t=><button key={t} type="button" className="shrink-0 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold">{t}</button>)}</div><div className="flex items-center gap-2"><button type="button" aria-label="Lampiran" className="grid h-11 w-11 place-items-center rounded-full bg-slate-100"><UIIcon name="plus"/></button><input readOnly placeholder="Tulis pesan…" aria-label="Simulasi input pesan" className="min-w-0 flex-1 rounded-2xl border border-slate-200 px-3 py-3 text-sm"/><button type="button" disabled aria-label="Kirim tidak aktif" className="grid h-11 w-11 place-items-center rounded-full bg-blue-600 text-white">➤</button></div></div></section></div>}
   {screen==='splash'&&<div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white px-8 text-center"><img src="/cabuci-brand-v133/cabuci_logo-3acb0ccd7ac8.webp" alt="CABUCI" className="w-48 max-w-[70vw] object-contain"/><p className="mt-5 text-sm font-semibold text-slate-600">Jual beli lokal cerdas</p><p className="absolute bottom-8 text-xs text-slate-500">Konsep layar pembuka</p></div>}
   {screen==='opening'&&<div className="fixed inset-0 z-[60] flex items-center justify-center" style={{background:'rgba(12,24,44,.58)'}}><div style={{width:'min(85vw,340px,max(100px,calc((100dvh - 105px) * 0.8)))'}}><PopupVisualFrame opening={true} title="Contoh iklan pembuka" cta="Jelajahi" onClose={noop} onClick={noop}><img src={fixtures[0].image} alt="Contoh iklan pembuka" style={{width:'100%',height:'100%',objectFit:'contain',display:'block'}}/></PopupVisualFrame></div></div>}
   {screen==='floating'&&<aside aria-label="Contoh iklan mengambang" style={{position:'fixed',zIndex:29,right:'max(12px, calc((100vw - 448px)/2 + 12px))',bottom:'calc(92px + env(safe-area-inset-bottom, 0px))',width:'clamp(76px,22vw,104px)'}}><PopupVisualFrame opening={false} title="Contoh iklan mengambang" cta="Jelajahi" onClose={noop} onClick={noop}><img src={fixtures[2].image} alt="Contoh iklan mengambang" style={{width:'100%',height:'100%',objectFit:'contain',display:'block'}}/></PopupVisualFrame></aside>}
   {screen==='detail'&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation"><section role="dialog" aria-label="Detail iklan" className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl outline-none"><div className="flex items-center justify-between"><h2 className="font-extrabold">Detail iklan</h2><button type="button" aria-label="Tutup" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">✕</button></div><CatalogDetailBody ad={{...fixtures[0],category:'properti',description:'Konsep rumah modern dengan jendela besar dan halaman hijau. Contoh iklan jual rumah keluarga.'}} relatedImages={[]} demo={true} test={false} favorite={false} onFavorite={noop}/></section></div>}
  </div>
 </div>;
}
