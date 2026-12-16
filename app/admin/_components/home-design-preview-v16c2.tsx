"use client";
// Preview runs only shared presentation components. No user hooks, API clients or campaign trackers.
import {HomeHeader,HomeCategories,HomeLocalBanner,HomeDiscovery,HomeListingCard,HomePromoCard,HomeNavigation,HomeStyles,UIIcon,GuestRadarCard,ProfileBrand,GuestProfileIntro,CatalogDetailBody} from "../../cabuci-home-visual-v16c2";
import {Fragment} from "react";
import {FeedCreative} from "../../lib/cabuci-feed-creative-v1521b2";
import type {Layout} from "../../lib/cabuci-layout-v1521b2";
export const previewScreens=[{id:'home',label:'Beranda'},{id:'category',label:'Kategori · Elektronik'},{id:'favorites',label:'Favorit'},{id:'detail',label:'Detail katalog'},{id:'radar',label:'Radar · Tamu'},{id:'profile',label:'Profil · Tamu'}] as const;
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
 const home=screen==='home'||screen==='category'||screen==='detail';
 const tab=screen==='profile'?'account':screen==='radar'?'radar':screen==='favorites'?'favorites':'home';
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
    {screen==='radar'&&<div className="space-y-3"><div className="grid grid-cols-2 gap-2" aria-label="Radar dan Wanted"><button type="button" aria-pressed="true" className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white">Radar</button><button type="button" aria-pressed="false" className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">Wanted</button></div><GuestRadarCard onLogin={noop}/></div>}
    {screen==='profile'&&<section className="rounded-2xl bg-white p-4 shadow-sm space-y-3"><ProfileBrand/><h2 className="font-extrabold">Mode Tamu</h2><GuestProfileIntro unavailable={false} onLogin={noop}/><label className="block text-xs">Lokasi pencarian<select className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value="Semua Batam" onChange={noop}><option>Semua Batam</option></select></label><button type="button" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">Lihat iklan di lokasi ini</button><p className="text-xs text-slate-500">Preview bagian profil tamu. Pengaturan suara, login dan layanan akun tidak aktif.</p></section>}
   </main>
   <HomeNavigation activeTab={tab} disabled={false} onTab={noop}/>
   {screen==='detail'&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation"><section role="dialog" aria-label="Detail iklan" className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl outline-none"><div className="flex items-center justify-between"><h2 className="font-extrabold">Detail iklan</h2><button type="button" aria-label="Tutup" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">✕</button></div><CatalogDetailBody ad={{...fixtures[0],category:'properti',description:'Konsep rumah modern dengan jendela besar dan halaman hijau. Contoh iklan jual rumah keluarga.'}} relatedImages={[]} demo={true} test={false} favorite={false} onFavorite={noop}/></section></div>}
  </div>
 </div>;
}
