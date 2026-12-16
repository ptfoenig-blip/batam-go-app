"use client";
// Preview runs only shared presentation components. No user hooks, API clients or campaign trackers.
import {HomeHeader,HomeCategories,HomeLocalBanner,HomeDiscovery,HomeListingCard,HomePromoCard,HomeNavigation,HomeStyles,UIIcon} from "../../cabuci-home-visual-v16c2";
import {Fragment} from "react";
import {FeedCreative} from "../../lib/cabuci-feed-creative-v1521b2";
import type {Layout} from "../../lib/cabuci-layout-v1521b2";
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
export function HomeDesignPreview({config,desktopView,selected,onSelect}:{config:Layout;desktopView:boolean;selected:PreviewObject|null;onSelect?:(o:PreviewObject)=>void}){
 return <div className="cabuci-shell min-h-screen flex justify-center font-sans text-slate-900 cabuci-layout-home" onClickCapture={e=>{e.preventDefault();e.stopPropagation();if(!onSelect)return;const el=e.target as Element;for(const [id,selector] of Object.entries(selectors))if(el.closest?.(selector)){onSelect(id as PreviewObject);break;}}}>
  <div className="cabuci-app min-h-screen flex flex-col relative">
   <HomeStyles desktopView={desktopView} config={config}/>
   {onSelect&&<style>{Object.values(selectors).map(x=>`${x}{cursor:pointer}`).join('')+(selected?`${selectors[selected]}{outline:3px solid #7c3aed!important;outline-offset:-3px;}`:'')}</style>}
   <HomeHeader selectedDistrict="Semua Batam" districts={["Semua Batam"]} searchQuery="" onDistrict={noop} onSearch={noop} onSearchAction={noop} onFavorites={noop} notification={<button type="button" className="cabuci-header-action relative" aria-label="Notifikasi"><UIIcon name="bell"/></button>}/>
   <main className="cabuci-main flex-1" data-cabuci-tab="home">
    {config.order.map(block=>block==='categories'?<HomeCategories key={block} selectedCategory="semua" onCategory={noop}/>:block==='banner'?<HomeLocalBanner key={block} onOpen={noop}/>:<HomeDiscovery key={block} disabled={false} onOpen={noop}/>)}
    <h2 className="cabuci-feed-title-v144">Iklan di Batam</h2>
    <div className="cabuci-listings cabuci-listings-v143" aria-label="Iklan di Batam">{fixtures.map((ad,i)=><Fragment key={ad.id}>{i===2&&<HomePromoCard promo={demoTile} onOpen={noop}><FeedCreative promo={demoTile}/></HomePromoCard>}{i===5&&<HomePromoCard promo={demoStrip} onOpen={noop}><FeedCreative promo={demoStrip}/></HomePromoCard>}<HomeListingCard ad={ad} compact={i>=5} favorite={false} demo={true} test={false} fast={true} onOpen={noop} onFavorite={noop}/></Fragment>)}</div>
    <p className="cabuci-catalog-note">Iklan berlabel Contoh adalah ilustrasi, bukan barang yang dijual.</p>
   </main>
   <HomeNavigation activeTab="home" disabled={false} onTab={noop}/>
  </div>
 </div>;
}
