// CABUCI V15.2.1B2 — controlled home layout, no arbitrary CSS or HTML.
export const blocks=['categories','banner','discovery'] as const;
export type Block=typeof blocks[number];
export type Layout={order:Block[];mobile:number;tablet:number;desktop:number;gap:number;radius:number;header:string};
export const DEFAULT_LAYOUT:Layout={order:[...blocks],mobile:0,tablet:0,desktop:0,gap:0,radius:0,header:'default'};
export function validLayout(v:unknown):v is Layout{
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 const d=v as Layout;const keys=['order','mobile','tablet','desktop','gap','radius','header'];
 return Object.keys(d).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(d,k))&&Array.isArray(d.order)&&d.order.length===3&&blocks.every(k=>d.order.includes(k))&&[0,2,3].includes(d.mobile)&&[0,3,4].includes(d.tablet)&&[0,4,5,6].includes(d.desktop)&&[0,4,6,8,10,12].includes(d.gap)&&[0,6,10,14,18].includes(d.radius)&&['default','ocean','navy'].includes(d.header);
}
export function layoutCss(d:Layout):string{
 if(!validLayout(d))return '';
 const s='.cabuci-app .cabuci-main[data-cabuci-tab="home"] .cabuci-listings.cabuci-listings-v143';
 const grid=(n:number)=>`${s}{grid-template-columns:repeat(${n},minmax(0,1fr))}${s} > .cabuci-listing,${s} > .cabuci-feed-promo{grid-column:auto / span 1}${s} > .cabuci-feed-strip,${s} > .cabuci-feed-feature{grid-column:1 / -1}`;
 return (d.mobile?`@media(max-width:767px){${grid(d.mobile)}}`:'')+(d.tablet?`@media(min-width:768px) and (max-width:1023px){${grid(d.tablet)}}`:'')+(d.desktop?`@media(min-width:1024px){${grid(d.desktop)}}`:'')+(d.gap?`${s}{gap:${d.gap}px}`:'')+(d.radius?`${s} > .cabuci-listing,${s} > .cabuci-feed-promo{border-radius:${d.radius}px}${s} .cabuci-listing-photo{border-radius:${Math.max(3,d.radius-2)}px}`:'')+(d.header==='navy'?'.cabuci-layout-home .cabuci-header{background:linear-gradient(122deg,#102d65,#0753b2)}':d.header==='ocean'?'.cabuci-layout-home .cabuci-header{background:linear-gradient(122deg,#0754be,#078bbf)}':'');
}
