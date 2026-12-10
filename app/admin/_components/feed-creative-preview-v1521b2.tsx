"use client";
import Image from 'next/image';
import {FeedCreative} from '../../lib/cabuci-feed-creative-v1521b2';
import type {Campaign} from '../../cabuci-advertising';
const css=`.cabuci-custom-promo-art { object-fit:contain; border-radius:8px; }
.cabuci-top-custom-art { display:block; width:100%; height:auto; aspect-ratio:666/150; object-fit:cover; }
/* V11 native promotional placements: styles isolated from the approved header and listing cards. */
.cabuci-feed-promo { position:relative; min-width:0; overflow:hidden; border-radius:14px; color:#fff; box-shadow:0 5px 10px #33415522; isolation:isolate; align-self:stretch; }
.cabuci-feed-strip,.cabuci-feed-feature { grid-column:1 / -1; }
.cabuci-theme-aqua { background:linear-gradient(120deg,#087c82,#10a9af 60%,#42d4c2); }
.cabuci-theme-sunset { background:linear-gradient(150deg,#a73b20,#db643b 58%,#ed9251); }
.cabuci-theme-violet { background:linear-gradient(120deg,#473ba4,#7051cf 62%,#9c73e7); }
.cabuci-theme-ocean { background:linear-gradient(155deg,#135488,#087fa6 62%,#20adc1); }
.cabuci-theme-rose { background:linear-gradient(155deg,#93355d,#c74b79 65%,#e589a6); }
.cabuci-feed-promo-button { position:relative; display:flex; flex-direction:column; justify-content:flex-end; align-items:flex-start; width:100%; height:100%; min-height:150px; padding:12px; border:0; color:inherit; background:transparent; text-align:left; overflow:hidden; cursor:pointer; }
.cabuci-feed-promo-button::before { content:""; pointer-events:none; position:absolute; width:125px; height:125px; border:1px solid #ffffff40; border-radius:50%; top:-42px; right:-39px; box-shadow:0 0 0 15px #ffffff0e,0 0 0 30px #ffffff09; z-index:-1; }
.cabuci-feed-promo-badge { position:relative; align-self:flex-start; z-index:1; font-size:8px; font-weight:700; letter-spacing:.07em; line-height:1.2; padding:4px 6px; background:#0003; border-radius:5px; }
.cabuci-feed-promo-art { flex-shrink:0; display:block; width:76px; height:76px; align-self:center; filter:drop-shadow(0 4px 5px #10253b30); pointer-events:none; }
.cabuci-feed-promo-copy { display:flex; flex-direction:column; align-items:flex-start; gap:4px; min-width:0; width:100%; position:relative; z-index:1; }
.cabuci-feed-promo-copy strong { font-size:clamp(13px,3.7vw,17px); line-height:1.13; font-weight:800; overflow-wrap:anywhere; }
.cabuci-feed-promo-copy > span:not(.cabuci-feed-promo-cta) { font-size:11px; line-height:1.3; color:#fff; overflow-wrap:anywhere; }
.cabuci-feed-promo-cta { display:inline-flex; align-items:center; gap:5px; max-width:100%; font-size:10px; font-weight:800; line-height:1.2; color:#172940; background:#fff; padding:6px 9px; border-radius:999px; margin-top:4px; }
.cabuci-feed-strip .cabuci-feed-promo-button,.cabuci-feed-feature .cabuci-feed-promo-button { justify-content:center; padding:12px 38% 12px 14px; gap:7px; min-height:112px; }
.cabuci-feed-strip .cabuci-feed-promo-art,.cabuci-feed-feature .cabuci-feed-promo-art { position:absolute; right:4%; top:50%; transform:translateY(-50%); width:29%; height:auto; max-height:100%; }
.cabuci-feed-strip .cabuci-feed-promo-copy strong,.cabuci-feed-feature .cabuci-feed-promo-copy strong { font-size:clamp(17px,4.5vw,23px); }
.cabuci-feed-feature .cabuci-feed-promo-button { min-height:154px; }
.cabuci-feed-feature .cabuci-feed-promo-copy { gap:6px; }
.cabuci-feed-tile .cabuci-feed-promo-button { justify-content:space-between; gap:4px; }
.cabuci-feed-tile .cabuci-feed-promo-art { width:88px; height:58px; }
.cabuci-feed-portrait .cabuci-feed-promo-button { min-height:185px; justify-content:space-between; gap:5px; }
.cabuci-feed-portrait .cabuci-feed-promo-art { width:80px; height:66px; }
.cabuci-feed-compact .cabuci-feed-promo-button { justify-content:space-between; gap:4px; }
.cabuci-feed-compact .cabuci-feed-promo-art { width:58px; height:56px; align-self:flex-end; }
.cabuci-feed-compact .cabuci-feed-promo-copy strong { font-size:clamp(13px,3.6vw,16px); }
@media(max-width:350px) { .cabuci-feed-promo-button { padding:9px; } .cabuci-feed-promo-copy > span:not(.cabuci-feed-promo-cta) { font-size:10px; } .cabuci-feed-promo-cta { padding:5px 7px; } }
`;
export default function FeedCreativePreview({draft,image,width}:{draft:Campaign;image:string;width:number}){
 const format=draft.format;const full=format==='strip'||format==='feature'||format==='top';
 return <div className="overflow-x-auto rounded-xl bg-slate-100 p-2"><style>{css}</style><div style={{width,display:'grid',gridTemplateColumns:`repeat(${width<768?2:width<1024?3:5},minmax(0,1fr))`,gap:8}}>{Array.from({length:width<768?2:width<1024?3:5},(_,i)=><div key={i} className="rounded-lg bg-white p-2 text-xs" style={{height:100}}><div className="bg-slate-200 rounded h-14"/>Produk contoh</div>)}<aside className={`cabuci-feed-promo cabuci-feed-${format==='top'?'strip':format} cabuci-theme-${draft.theme}`} style={full?{gridColumn:'1 / -1'}:undefined}><div className="cabuci-feed-promo-button">{format==='top'?<>{image?<Image unoptimized width={666} height={150} src={image} alt={draft.title} className="cabuci-top-custom-art"/>:<strong>{draft.title||'Top Banner'}</strong>}<span className="text-xs">{draft.description}</span></>:<FeedCreative promo={{format,title:draft.title||'Judul iklan',description:draft.description,cta:draft.cta}} imageNode={image?<Image unoptimized width={500} height={400} src={image} alt={draft.title} className="cabuci-feed-promo-art cabuci-custom-promo-art"/>:undefined}/>}</div></aside></div></div>;
}
