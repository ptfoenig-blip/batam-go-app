import type {ReactNode} from 'react';
type PromoFormat='strip'|'tile'|'feature'|'portrait'|'compact';
function PromoArtwork({ format }: { format: PromoFormat }) {
  // Original lightweight vector creative; not a recycled seller photo or externally hosted image.
  const art: Record<PromoFormat, ReactNode> = {
    strip: <><path d="M18 47 58 13l40 34v50H18z" fill="#e0fffb"/><path d="m8 48 50-42 50 42" stroke="#ffdf8d" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><path d="M48 97V64h20v33M29 55h13v14H29zM75 55h13v14H75z" fill="#187a86"/><path d="M13 98h91" stroke="#a9f8df" strokeWidth="5" strokeLinecap="round"/></>,
    tile: <><path d="m16 62 12-25q4-8 15-8h35q12 0 16 10l10 23 7 7v17H9V73z" fill="#fff4da"/><path d="m35 39-9 20h70l-8-20z" fill="#255277"/><path d="M17 70h20m46 0h20" stroke="#f2a737" strokeWidth="6" strokeLinecap="round"/><circle cx="29" cy="88" r="11" fill="#27354d"/><circle cx="91" cy="88" r="11" fill="#27354d"/><circle cx="29" cy="88" r="4" fill="#d8e3eb"/><circle cx="91" cy="88" r="4" fill="#d8e3eb"/></>,
    feature: <><path d="M12 48 60 25l48 23-48 24z" fill="#ffdc86"/><path d="M12 48v45l48 22V72z" fill="#f6a84a"/><path d="M108 48v45l-48 22V72z" fill="#ffe0a3"/><path d="m36 37 48 23" stroke="#fff3ce" strokeWidth="10"/><circle cx="94" cy="19" r="17" fill="#fff"/><path d="M94 11v16m-8-8h16" stroke="#7052d2" strokeWidth="4" strokeLinecap="round"/></>,
    portrait: <><circle cx="60" cy="60" r="48" fill="#c6f4ff" fillOpacity=".18" stroke="#a1f2ff" strokeWidth="2"/><circle cx="60" cy="60" r="33" fill="none" stroke="#a1f2ff" strokeWidth="2"/><circle cx="60" cy="60" r="17" fill="none" stroke="#a1f2ff" strokeWidth="2"/><path d="M60 12v48l37-31" fill="#adfff0" fillOpacity=".4" stroke="#d8fff5" strokeWidth="3"/><circle cx="79" cy="41" r="6" fill="#ffdc83"/><circle cx="42" cy="76" r="4" fill="#fff"/><circle cx="60" cy="60" r="5" fill="#fff"/></>,
    compact: <><rect x="27" y="12" width="66" height="96" rx="13" fill="#fff5f8"/><path d="M43 23h34M50 97h20" stroke="#d98bae" strokeWidth="4" strokeLinecap="round"/><path d="M60 82 39 62c-14-14 5-29 21-13 16-16 35-1 21 13z" fill="#e95083"/><path d="M101 13v18m-9-9h18M13 81v16m-8-8h16" stroke="#ffde9b" strokeWidth="4" strokeLinecap="round"/></>,
  };
  return <svg viewBox="0 0 120 120" className="cabuci-feed-promo-art" aria-hidden="true" focusable="false">{art[format]}</svg>;
}
const samples9=[{"id":"local-auto","version":"2026-12-01T06:50:05.843177+00:00","slug":"mobil","format":"tile","title":"Paket detailing mobil","price":"Rp 650.000","area":"Lubuk Baja"},{"id":"local-property","version":"2026-12-01T06:50:05.843149+00:00","slug":"apartemen","format":"landscape","title":"Sewa apartemen berperabot","price":"Rp 3.800.000","area":"Bengkong"},{"id":"4e48d66b-eb2d-4bff-a91b-ffa4757e4b37","version":"2026-12-11T10:06:26.882495+00:00","slug":"sepeda","format":"landscape","title":"Sewa sepeda keliling kota","price":"Rp 65.000","area":"Batam Kota"}] as {id:string;version:string;slug:string;format:string;title:string;price:string;area:string}[]
export function FeedCreative({promo,imageNode}:{promo:{id?:string;version9?:string;mm?:unknown;slider?:unknown;format:PromoFormat;title:string;description:string;cta:string};imageNode?:ReactNode}){
 if(promo.format==='tile'){
 const card=samples9.find(c=>c.id===promo.id&&c.version===promo.version9&&c.format==='tile');
 const items=(promo.mm as {items?:{kind:string}[]}|undefined)?.items;
 const kinds=items?.map(item=>item.kind)??[];
 const label=kinds.length&&kinds.every(k=>k==='animation')?'GIF':kinds.length&&kinds.every(k=>k==='video')?'VIDEO':null;
 return <span className="cb-tile-full" style={{position:'absolute',inset:0,display:'block',overflow:'hidden',borderRadius:14,background:'#18334c',color:'white',textAlign:'left'}}>
 <style>{".cabuci-feed-promo.cabuci-feed-tile .cabuci-feed-promo-button{min-height:258px;padding:0}.cabuci-app .cb-tile-full .cabuci-feed-promo-art{display:block!important;position:absolute!important;inset:0!important;transform:none!important;width:100%!important;height:100%!important;max-height:none!important;object-fit:cover!important}.cb-tile-full img,.cb-tile-full video{object-fit:cover!important}"}</style>
 {card&&!promo.mm&&!promo.slider&&!imageNode?<img loading="lazy" src={'/cabuci-r6/'+card.slug+'0.webp'} alt={promo.title} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:imageNode??<PromoArtwork format={promo.format}/>}
 <small style={{position:'absolute',top:8,left:8,background:'#0a2343c9',color:'white',fontSize:10,padding:'3px 6px',borderRadius:6,pointerEvents:'none'}}>Iklan Bisnis</small>
 {label&&<small style={{position:'absolute',top:8,right:8,background:'#0a2343c9',color:'white',fontSize:10,padding:'3px 6px',borderRadius:6,pointerEvents:'none'}}>{label}</small>}
 <span style={{position:'absolute',bottom:0,left:0,right:0,padding:'24px 10px 10px',background:'linear-gradient(transparent,rgba(0,0,0,.8))',pointerEvents:'none'}}><strong style={{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',fontSize:14,lineHeight:1.3}}>{promo.title}</strong></span>
 </span>;
 }
 if(promo.format==='strip'){
 const wide=true
 const card=samples9.find(c=>c.id===promo.id&&c.version===promo.version9&&c.format===(wide?'landscape':'tile'))
 return <span className="cb-market9" style={{display:'flex',position:'absolute',inset:0,flexDirection:wide?'row':'column',background:wide?'#eef6ff':'white',color:'#10294a',alignItems:wide?'center':'stretch',textAlign:'left',overflow:'hidden',borderRadius:14}}>
 <style>{".cabuci-feed-promo.cabuci-feed-strip .cabuci-feed-promo-button{min-height:140px;padding:0}.cabuci-feed-promo.cabuci-feed-tile .cabuci-feed-promo-button{min-height:258px;padding:0}.cabuci-app .cb-market9 .cabuci-feed-promo-art{display:block!important;position:relative!important;inset:auto!important;transform:none!important;width:100%!important;height:100%!important;object-fit:contain!important;max-height:none!important}.cb-market9 .cb-text9{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}"}</style>
 <span style={{position:'relative',overflow:'hidden',width:wide?'38%':'100%',height:wide?'100%':'54%',flexShrink:0,background:'#e3efff'}}>
 {card&&!promo.mm&&!promo.slider&&!imageNode?<img loading="lazy" src={'/cabuci-r6/'+card.slug+'0.webp'} alt={card.title} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:imageNode??<PromoArtwork format={promo.format}/>}
 <small style={{position:'absolute',top:7,left:7,color:'white',background:'#0a2343c9',fontSize:10,padding:'3px 6px',borderRadius:6,pointerEvents:'none'}}>Iklan</small></span>
 <span style={{padding:'9px 11px',minWidth:0,lineHeight:1.25,display:'grid',gap:5,fontSize:14}}>
 <strong className="cb-text9">{card?.title||promo.title}</strong>
 {card?<><b style={{color:'#075bd8',fontSize:16}}>{card.price}</b><small>{card.area} · Referensi</small></>:<><small className="cb-text9">{promo.description}</small><b style={{color:'#075bd8',fontSize:12,overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{promo.cta||'Lihat detail'} ›</b></>}
 </span></span>
 }
 return <>
      <span className="cabuci-feed-promo-badge">IKLAN CABUCI</span>
      {imageNode??<PromoArtwork format={promo.format}/>}
      <span className="cabuci-feed-promo-copy"><strong>{promo.title}</strong><span>{promo.description}</span><span className="cabuci-feed-promo-cta">{promo.cta} <span aria-hidden="true">›</span></span></span>
</>;}
