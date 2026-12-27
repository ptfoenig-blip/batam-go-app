"use client";
import {EmojiField} from "./cabuci-emoji";
// STEP16C2 — shared visual components. All business actions are injected by callers.
import {useEffect,useRef,useState} from "react";
import type {ReactNode,Ref} from "react";
import Image from "next/image";
import wave from "./cabuci-wave.gif";
import type {Category} from "./data";
import type {Layout} from "./lib/cabuci-layout-v1521b2";
import {layoutCss} from "./lib/cabuci-layout-v1521b2";
export type TabType = "home" | "favorites" | "radar" | "sell" | "chat" | "account";
const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
export const CATS: { id: Category; label: string; icon: string }[] = [
  { id: "properti", label: "Properti", icon: "/cabuci-brand-v133/category-1-8c54fc53bce1.webp" },
  { id: "otomotif", label: "Otomotif", icon: "/cabuci-brand-v133/category-2-f27a424d193d.webp" },
  { id: "elektronik", label: "Elektronik", icon: "/cabuci-brand-v133/category-3-2b0459a42312.webp" },
  { id: "perkakas", label: "Perkakas", icon: "/cabuci-brand-v133/category-4-d2697bc4ab48.webp" },
  { id: "lainnya", label: "Lainnya", icon: "/cabuci-brand-v133/category-5-ec1131fbe4cb.webp" },
  { id: "semua", label: "Semua", icon: "/cabuci-brand-v133/category-6-1ba8f9ae5751.webp" },
];
type IconName = "home" | "heart" | "plus" | "chat" | "user" | "search" | "bell" | "cart" | "close" | "pin" | "radar" | "wanted";
const TABS: { id: TabType; label: string; icon: IconName }[] = [
  { id: "home", label: "Beranda", icon: "home" },
  { id: "favorites", label: "Favorit", icon: "heart" },
  { id: "sell", label: "Pasang iklan", icon: "plus" },
  { id: "chat", label: "Pesan", icon: "chat" },
  { id: "account", label: "Profil", icon: "user" },
];
export function UIIcon({ name, filled = false }: { name: IconName; filled?: boolean }) {
  const paths: Record<IconName, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></>,
    heart: <path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8Z" fill={filled ? "currentColor" : "none"} />,
    plus: <path d="M12 3v18M3 12h18" />,
    chat: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    user: <><circle cx="12" cy="7" r="4" /><path d="M3 22v-2a7 7 0 0 1 7-7h4a7 7 0 0 1 7 7v2" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4M12 2V1" /></>,
    cart: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    radar: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="16" cy="8" r="1" fill="currentColor"/></>,
    wanted: <><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><circle cx="11" cy="11" r="4"/><path d="m14 14 3 3"/></>,
    pin: <><path d="M12 21s-6-5.4-6-11a6 6 0 1 1 12 0c0 5.6-6 11-6 11Z" /><circle cx="12" cy="10" r="2.2" /></>,
  };
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function compactRp(n: number) {
  const unit = n >= 1e9 ? [1e9, "M"] : n >= 1e6 ? [1e6, "JT"] : n >= 1e3 ? [1e3, "RB"] : [1, ""];
  const divisor = Number(unit[0]);
  // Use an exact abbreviated value when possible; keep full value for other prices.
  if (!Number.isInteger(n / (divisor / 100))) return fmtRp(n);
  return `Rp ${(n / divisor).toLocaleString("id-ID", { maximumFractionDigits: 2 })}${unit[1] ? ` ${unit[1]}` : ""}`;
}
const CABUCI_DEMO_THUMBS_V133: Record<string, string> = {
  "/cabuci-demo/10695713.jpg": "/cabuci-thumbs-v133/10695713-5d40ba7e457a.webp",
  "/cabuci-demo/11209826.jpg": "/cabuci-thumbs-v133/11209826-ecb968bc7d46.webp",
  "/cabuci-demo/11964873.jpg": "/cabuci-thumbs-v133/11964873-a08b6bed6d40.webp",
  "/cabuci-demo/12647551.jpg": "/cabuci-thumbs-v133/12647551-564db4e4c460.webp",
  "/cabuci-demo/12681057.jpg": "/cabuci-thumbs-v133/12681057-278431320ce9.webp",
  "/cabuci-demo/13043523.jpg": "/cabuci-thumbs-v133/13043523-b9f5bc1e79b5.webp",
  "/cabuci-demo/14714640.jpg": "/cabuci-thumbs-v133/14714640-1a6397e7804a.webp",
  "/cabuci-demo/14976127.jpg": "/cabuci-thumbs-v133/14976127-9268bb257416.webp",
  "/cabuci-demo/16822186.jpg": "/cabuci-thumbs-v133/16822186-53da509572e9.webp",
  "/cabuci-demo/18068735.jpg": "/cabuci-thumbs-v133/18068735-8c0747d9180f.webp",
  "/cabuci-demo/19857224.jpg": "/cabuci-thumbs-v133/19857224-27f7be1b9e5f.webp",
  "/cabuci-demo/19866408.jpg": "/cabuci-thumbs-v133/19866408-e0adb4908fea.webp",
  "/cabuci-demo/27200831.jpg": "/cabuci-thumbs-v133/27200831-7c054ef9d816.webp",
  "/cabuci-demo/27959375.jpg": "/cabuci-thumbs-v133/27959375-c207915f8312.webp",
  "/cabuci-demo/30666545.jpg": "/cabuci-thumbs-v133/30666545-d3f9cc7f9e35.webp",
  "/cabuci-demo/3350225.jpg": "/cabuci-thumbs-v133/3350225-8a21efa82875.webp",
  "/cabuci-demo/34188579.jpg": "/cabuci-thumbs-v133/34188579-ba2166eaf628.webp",
  "/cabuci-demo/35187098.jpg": "/cabuci-thumbs-v133/35187098-e8636f319425.webp",
  "/cabuci-demo/35818904.jpg": "/cabuci-thumbs-v133/35818904-24a40db09ba2.webp",
  "/cabuci-demo/37178402.jpg": "/cabuci-thumbs-v133/37178402-6977c64b1273.webp",
  "/cabuci-demo/4480452.jpg": "/cabuci-thumbs-v133/4480452-dfa94d9bfe34.webp",
  "/cabuci-demo/5033768.jpg": "/cabuci-thumbs-v133/5033768-194551dd9ea6.webp",
  "/cabuci-demo/5691537.jpg": "/cabuci-thumbs-v133/5691537-7a35faa58226.webp",
  "/cabuci-demo/5808449.jpg": "/cabuci-thumbs-v133/5808449-c12a71decd26.webp",
  "/cabuci-demo/6370366.jpg": "/cabuci-thumbs-v133/6370366-276d42f5f3f9.webp",
  "/cabuci-demo/6899397.jpg": "/cabuci-thumbs-v133/6899397-0562af1de9b5.webp",
  "/cabuci-demo/8134820.jpg": "/cabuci-thumbs-v133/8134820-356a11735798.webp",
  "/cabuci-demo/8487757.jpg": "/cabuci-thumbs-v133/8487757-ef33ca589c57.webp",
  "/cabuci-demo/8986173.jpg": "/cabuci-thumbs-v133/8986173-9db63976bd06.webp",
  "/cabuci-demo/9976121.jpg": "/cabuci-thumbs-v133/9976121-51fe1a997329.webp"
};
export function Photo({ src, alt, className, fast = false }: { src: string; alt: string; className?: string; fast?: boolean }) {
  // CABUCI_VIEWPORT_PHOTOS_V133: defer only listing-card images outside the nearby viewport.
  const deferCard = className === "cabuci-listing-photo" && !fast;
  const [nearViewport,setNearViewport] = useState(false);
  const photoPlaceholder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!deferCard || nearViewport) return;
    const node = photoPlaceholder.current;
    if (!node || !("IntersectionObserver" in window)) { setNearViewport(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); setNearViewport(true); }
    }, { rootMargin: "240px 0px", threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [deferCard, nearViewport, src]);
  const [broken, setBroken] = useState(false);
  const safe = /^(\/[^/]|https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(src);
  if (!src || !safe || broken) return <div className={`flex items-center justify-center bg-slate-200 text-2xl text-slate-500 ${className ?? ""}`} aria-label={alt}><span className="p-2 text-center text-xs">Foto belum tersedia</span></div>;
  if (deferCard && !nearViewport) return <div ref={photoPlaceholder} className={className} role="img" aria-label={alt} />;
  return <Image unoptimized src={src} alt={alt} width={500} height={400} loading={fast || deferCard ? "eager" : "lazy"} fetchPriority={fast ? "high" : undefined} className={className} onError={() => setBroken(true)} />;
}
export const CABUCI_CSS = `
.cabuci-shell { background:#edf0f6; color:#101114; }
.cabuci-app { width:100%; max-width:448px; background:#e9edf5; padding-bottom:calc(78px + env(safe-area-inset-bottom, 0px)); box-shadow:0 4px 26px #33415518; font-family:Arial, Helvetica, sans-serif; }
.cabuci-app *, .cabuci-app *::before, .cabuci-app *::after { box-sizing:border-box; }
.cabuci-header { display:flex; flex-direction:column; align-items:stretch; gap:8px; padding:10px 4.3% 14px; border-radius:0 0 38px 38px; background:linear-gradient(108deg,#05e5c3 0%,#009de9 51%,#8c50f6 100%); }
.cabuci-brand-row { display:flex; align-items:center; justify-content:flex-start; min-height:20px; }
.cabuci-search-row { display:flex; align-items:center; gap:clamp(10px,3vw,14px); }
.cabuci-profile-brand { display:flex; align-items:center; justify-content:center; padding:12px; border-radius:16px; background:linear-gradient(108deg,#05e5c3,#009de9,#8c50f6); }
.cabuci-profile-logo { display:block; width:180px; max-width:100%; height:auto; object-fit:contain; }
.cabuci-search { display:flex; flex:1; min-width:0; align-items:center; height:44px; border-radius:999px; background:#fff; padding:0 13px 0 18px; box-shadow:0 4px 9px #1b536a24; }
.cabuci-search input { width:100%; min-width:0; flex:1; border:0; outline:0; background:transparent; font-size:16px; font-weight:400; color:#222; }
.cabuci-search input::placeholder { color:#85878b; opacity:1; }
.cabuci-search input::-webkit-search-cancel-button { display:none; }
.cabuci-search button, .cabuci-header-action { display:grid; place-items:center; flex-shrink:0; border:0; background:transparent; padding:0; }
.cabuci-search button { color:#85878b; width:28px; height:30px; }
.cabuci-header-action { color:white; width:34px; height:40px; }
.cabuci-header-action svg { width:29px; height:29px; }
.cabuci-main { display:flex; flex-direction:column; gap:12px; padding:8px 3% 14px; }
.cabuci-promo { display:block; position:relative; overflow:hidden; width:100%; border:0; border-radius:15px; background:#27cfc5; padding:0; }
.cabuci-promo-art { display:block; width:100%; height:auto; aspect-ratio:666/150; object-fit:contain; }
.cabuci-promo-note { position:absolute; right:5px; bottom:3px; color:#fff; background:#111827c9; font-size:8px; line-height:1.2; padding:2px 4px; border-radius:4px; }
/* V14.2: single compact discovery surface; both actions remain direct links. */
.cabuci-discovery-v142 { position:relative; isolation:isolate; overflow:hidden; padding:10px 12px 8px; border-radius:18px; color:#fff; background:linear-gradient(112deg,#087f87 0%,#0757b8 56%,#6340c7 100%); box-shadow:0 4px 12px #28549c26; }
.cabuci-discovery-v142::before { content:""; position:absolute; z-index:-1; pointer-events:none; width:180px; height:180px; right:-74px; top:-89px; border-radius:50%; border:1px solid #ffffff38; box-shadow:0 0 0 15px #ffffff0e,0 0 0 35px #ffffff0b; }
.cabuci-discovery-v142 h2 { margin:0 0 5px; font-size:12px; font-weight:700; letter-spacing:.015em; line-height:1.3; color:#fff; }
.cabuci-discovery-modes { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:stretch; }
.cabuci-discovery-mode { display:flex; min-width:0; min-height:44px; align-items:center; gap:8px; padding:5px 5px 5px 0; background:transparent; color:#fff; border:0; text-align:left; cursor:pointer; }
.cabuci-discovery-mode + .cabuci-discovery-mode { border-left:1px solid #ffffff50; padding-left:12px; }
.cabuci-discovery-mode > svg { flex-shrink:0; width:26px; height:26px; stroke-width:1.7; }
.cabuci-discovery-mode > span { min-width:0; }
.cabuci-discovery-mode strong,.cabuci-discovery-mode small { display:block; line-height:1.25; }
.cabuci-discovery-mode strong { font-size:15px; font-weight:800; }
.cabuci-discovery-mode small { font-size:11px; margin-top:2px; color:#fff; }
.cabuci-discovery-mode:hover { background:#ffffff13; }
.cabuci-app .cabuci-discovery-mode:focus-visible { outline:2px solid #fff; outline-offset:-2px; border-radius:6px; }
@media(max-width:350px) { .cabuci-discovery-v142 { padding:9px 9px 7px; } .cabuci-discovery-mode { gap:6px; } .cabuci-discovery-mode + .cabuci-discovery-mode { padding-left:8px; } .cabuci-discovery-mode > svg { width:22px; height:22px; } .cabuci-discovery-mode strong { font-size:14px; } .cabuci-discovery-mode small { font-size:10px; } }
.cabuci-categories { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px 8px; padding:8px 7px 9px; background:#fff; border-radius:15px; box-shadow:0 6px 13px #33415525; }
.cabuci-category { display:flex; flex-direction:column; align-items:center; justify-content:center; min-width:0; padding:2px 0 4px; gap:3px; color:#111; background:white; border:1px solid transparent; border-radius:12px; font-size:14px; line-height:1.15; font-weight:500; }
.cabuci-category-active { border-color:#42c4e7; background:#effaff; }
.cabuci-category-art { display:block; width:74px; height:49px; object-fit:contain; mix-blend-mode:multiply; }
.cabuci-listings { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:11px; align-items:start; }
.cabuci-custom-promo-art { object-fit:contain; border-radius:8px; }
.cabuci-app .cabuci-commercial-slider { position:relative; pointer-events:auto; display:block; overflow:hidden; touch-action:pan-y; }
.cabuci-app .cabuci-commercial-slider-top { width:100%; aspect-ratio:666/150; }
.cabuci-app .cabuci-feed-strip .cabuci-commercial-slider,.cabuci-app .cabuci-feed-feature .cabuci-commercial-slider { position:absolute; aspect-ratio:5/4; }
.cabuci-commercial-slider .cabuci-slider-image { display:block; width:100%; height:100%; object-fit:contain; }
.cabuci-commercial-slider-top .cabuci-slider-image { object-fit:cover; }
.cabuci-slider-prev,.cabuci-slider-next { position:absolute; top:50%; transform:translateY(-50%); background:#0008; color:white; font-size:15px; line-height:20px; width:17px; text-align:center; border-radius:4px; z-index:2; }
.cabuci-slider-prev { left:1px; }.cabuci-slider-next { right:1px; }
.cabuci-slider-dots { position:absolute; left:50%; transform:translateX(-50%); bottom:3px; display:flex; gap:3px; background:#0006; padding:3px; border-radius:10px; }
.cabuci-slider-dots i { display:block; width:5px; height:5px; border-radius:50%; background:#ffffff70; }.cabuci-slider-dots i.active { background:white; }
.cabuci-slider-demo-label { position:absolute; right:2px; top:2px; z-index:2; font-size:9px; line-height:13px; padding:0 3px; border-radius:3px; background:#10243be6; color:white; pointer-events:none; }
.cabuci-slider-unavailable { display:grid; place-items:center; width:100%; height:100%; font-size:11px; }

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
.cabuci-listing { min-width:0; position:relative; overflow:hidden; padding:5px; border-radius:14px; background:#fff; box-shadow:0 5px 10px #33415522; }
.cabuci-listing-open { display:block; text-align:left; width:100%; border:0; padding:0; color:inherit; background:none; }
.cabuci-listing-media { position:relative; }
.cabuci-listing-photo { display:block; width:100%; height:auto; aspect-ratio:1.64; border-radius:11px; background:#e9edf5; object-fit:cover; }
.cabuci-listing-photo[aria-label] { display:grid; place-items:center; }
.cabuci-listing-copy { padding:4px 7px 3px; min-width:0; }
.cabuci-listing-copy h3 { font-size:14px; line-height:1.22; font-weight:500; margin:0 0 3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cabuci-listing-copy p { color:#101010; font-size:16px; line-height:1.16; font-weight:800; margin:0; overflow-wrap:anywhere; }
.cabuci-heart { position:absolute; top:9px; right:9px; display:grid; place-items:center; width:27px; height:27px; border:0; background:#fff; border-radius:50%; color:#191c21; box-shadow:0 1px 4px #00000012; }
.cabuci-heart svg { width:19px; height:19px; }
.cabuci-heart-active { color:#e84c66; }
.cabuci-section-title { font-size:19px; font-weight:700; }
.cabuci-demo-switch { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:12px; background:#fff; color:#475569; font-size:11px; }
.cabuci-location-pill { display:flex; align-items:center; justify-content:flex-start; gap:4px; color:#fff; padding:0; flex-shrink:0; min-width:0; }
.cabuci-location-pill svg { width:16px; height:16px; flex-shrink:0; }
.cabuci-location-pill select { appearance:none; -webkit-appearance:none; border:0; background:transparent; color:#fff; font-size:14px; font-weight:700; line-height:1.1; max-width:118px; padding:0; margin:0; outline:0; }
.cabuci-location-pill select option { color:#111; }
.cabuci-location-pill em { font-style:normal; font-size:12px; margin-left:1px; }
.cabuci-demo-switch button { flex-shrink:0; background:#e0f2fe; color:#075985; border-radius:9px; padding:6px 9px; font-weight:600; }
.cabuci-demo-tag { display:inline-block; position:absolute; left:5px; bottom:5px; font-size:9px; font-weight:700; line-height:1.3; color:#78350f; background:#fef3c7; padding:2px 5px; border-radius:4px; }
.cabuci-listing-location { display:block; color:#64748b; font-size:10px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; margin-top:3px; }
.cabuci-catalog-note { font-size:10px; line-height:1.3; color:#556478; margin:0; }
.cabuci-nav { position:fixed; bottom:0; left:50%; transform:translateX(-50%); z-index:30; width:100%; max-width:448px; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); align-items:start; background:white; border-radius:18px 18px 0 0; padding:9px 3% calc(10px + env(safe-area-inset-bottom, 0px)); box-shadow:0 -3px 18px #47556915; }
.cabuci-nav-item { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; min-width:0; padding:0; border:0; color:#74777c; background:none; font-size:12px; line-height:1.2; font-weight:500; }
.cabuci-nav-active { color:#111; font-weight:700; }
.cabuci-nav-icon { display:grid; place-items:center; width:25px; height:25px; }
.cabuci-nav-icon svg { width:23px; height:23px; }
.cabuci-nav-sell { position:relative; height:38px; }
.cabuci-sell-circle { position:absolute; top:-26px; display:grid; place-items:center; width:64px; height:64px; border:5px solid white; border-radius:50%; color:#fff; background:linear-gradient(135deg,#05e5c3,#009de9 53%,#b155ef); box-shadow:0 6px 13px #5363a84a; }
.cabuci-sell-circle svg { width:31px; height:31px; stroke-width:1.8; }
.cabuci-app button:focus-visible, .cabuci-app input:focus-visible, .cabuci-app select:focus-visible { outline:2px solid #2563eb; outline-offset:2px; }
.cabuci-app button:disabled { opacity:.55; cursor:not-allowed; }
@media(max-width:350px) {
  .cabuci-header { padding:8px 4% 12px; border-radius:0 0 28px 28px; }
  .cabuci-search-row { gap:8px; }
  .cabuci-location-pill select { font-size:13px; max-width:102px; }
  .cabuci-header-action { width:30px; }
  .cabuci-header-action svg { width:27px; height:27px; }
  .cabuci-main { gap:9px; }
  .cabuci-category-art { width:62px; height:42px; }
  .cabuci-category, .cabuci-listing-copy h3 { font-size:13px; }
  .cabuci-listing-copy p { font-size:15px; }
  .cabuci-listings { gap:8px; }
  .cabuci-nav-item { font-size:11px; }
  .cabuci-sell-circle { width:58px; height:58px; }
}
/* V14.3: compact mixed-width organic rows, existing ad formats unchanged. */
.cabuci-listings.cabuci-listings-v143 { grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px; }
.cabuci-listings-v143 > .cabuci-listing { grid-column:span 3; padding:1px; border:1px solid #dce4ec; border-radius:10px; box-shadow:0 1px 3px #33415512; }
.cabuci-listings-v143 > .cabuci-listing-third-v143 { grid-column:span 2; }
.cabuci-listings-v143 > .cabuci-feed-promo { grid-column:1 / span 3; }
.cabuci-listings-v143 > .cabuci-feed-strip,.cabuci-listings-v143 > .cabuci-feed-feature { grid-column:1 / -1; }
.cabuci-listings-v143 .cabuci-listing-photo { border-radius:8px 8px 3px 3px; aspect-ratio:1.33; }
.cabuci-listings-v143 .cabuci-listing-copy { padding:5px 5px 4px; }
.cabuci-listings-v143 .cabuci-listing-copy h3 { font-size:13px; }
.cabuci-listings-v143 .cabuci-listing-copy p { font-size:15px; }
.cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy h3 { font-size:12px; }
.cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy p { font-size:13px; }
.cabuci-listings-v143 .cabuci-heart { top:4px; right:4px; width:30px; height:30px; }
.cabuci-listings-v143 .cabuci-heart svg { width:17px; height:17px; }
.cabuci-listings-v143 .cabuci-demo-tag { left:3px; bottom:3px; }
@media(max-width:350px) {
  .cabuci-listings.cabuci-listings-v143 { gap:5px; }
  .cabuci-listings-v143 > .cabuci-listing-third-v143 { grid-column:span 3; }
  .cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy h3 { font-size:13px; }
  .cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy p { font-size:15px; }
}
/* CABUCI V14.4: visual refinement only. Existing component handlers and grid spans unchanged. */
.cabuci-shell { background:#edf3fa; }
.cabuci-app { background:#edf3fa; }
.cabuci-header { position:relative; gap:7px; padding:9px 3% 12px; border-radius:0 0 20px 20px; background:radial-gradient(ellipse at 92% -35%,#19c4ff 0%,transparent 58%),linear-gradient(122deg,#073dba 0%,#075de0 54%,#087ddc 100%); }
.cabuci-brand-row { min-height:20px; }
.cabuci-location-pill { min-height:25px; }
.cabuci-location-pill select { max-width:175px; font-size:13px; }
.cabuci-search-row { gap:7px; }
.cabuci-search { height:44px; border-radius:12px; padding:0 10px 0 12px; box-shadow:none; }
.cabuci-search input { font-size:15px; }
.cabuci-header-action { width:40px; height:44px; border-radius:10px; }
.cabuci-header-action svg { width:25px; height:25px; }
.cabuci-main { gap:8px; padding:8px 2.2% 14px; }
.cabuci-categories { grid-template-columns:repeat(6,minmax(0,1fr)); gap:3px; padding:8px 5px; border-radius:13px; box-shadow:0 1px 3px #1e3a8a0d; border:1px solid #e1eaf4; }
.cabuci-category { min-height:69px; padding:4px 0; gap:5px; border-radius:9px; font-size:10.5px; font-weight:600; color:#23364e; }
.cabuci-category-art { width:100%; max-width:49px; height:35px; }
.cabuci-category-active { color:#0758d0; border-color:#93c5fd; background:#eff6ff; }
.cabuci-promo { border-radius:13px; background:#064cc9; }
.cabuci-local-banner-v144 { position:relative; isolation:isolate; overflow:hidden; display:flex; align-items:center; min-height:128px; width:100%; text-align:left; color:white; background:radial-gradient(circle at 83% 17%,#14b9f6 0%,transparent 54%),linear-gradient(115deg,#073ab2,#0765dc 66%,#0b9eea); }
.cabuci-local-banner-copy-v144 { display:flex; flex-direction:column; align-items:flex-start; width:61%; padding:12px 0 12px 13px; gap:4px; z-index:1; }
.cabuci-local-banner-copy-v144 small { color:#d5f5ff; font-size:9px; letter-spacing:.13em; font-weight:700; }
.cabuci-local-banner-copy-v144 strong { font-size:clamp(19px,5.4vw,24px); line-height:1.06; font-weight:800; letter-spacing:-.035em; }
.cabuci-local-banner-copy-v144 > span:not(.cabuci-local-banner-cta-v144) { font-size:11px; line-height:1.25; color:#e8f8ff; }
.cabuci-local-banner-cta-v144 { display:inline-flex; align-items:center; gap:6px; padding:4px 8px; margin-top:3px; border-radius:999px; color:#0645b7; background:#fff; font-weight:700; font-size:10px; }
.cabuci-local-banner-art-v144 { position:absolute; right:0; bottom:0; width:43%; height:100%; object-fit:contain; pointer-events:none; }
.cabuci-discovery-v142 { background:linear-gradient(115deg,#fff 0%,#f0f8ff 100%); border:1px solid #d7e7f8; color:#174175; border-radius:13px; padding:8px 10px; box-shadow:0 1px 3px #1e3a8a0d; }
.cabuci-discovery-v142::before { border-color:#dbeafe; box-shadow:0 0 0 15px #dbeafe50,0 0 0 35px #dbeafe35; }
.cabuci-discovery-v142 h2 { color:#14366a; font-size:11px; margin-bottom:2px; }
.cabuci-discovery-mode { color:#0758d0; min-height:45px; padding:4px 3px; }
.cabuci-discovery-mode + .cabuci-discovery-mode { border-left:1px solid #ccdef5; padding-left:10px; color:#087bb0; }
.cabuci-discovery-mode > svg { width:26px; height:26px; }
.cabuci-discovery-mode strong { font-size:14px; }
.cabuci-discovery-mode small { color:#435b78; font-size:11px; }
.cabuci-discovery-mode:hover { background:#dbeafe70; }
.cabuci-app .cabuci-discovery-mode:focus-visible { outline:2px solid #0758d0; }
.cabuci-feed-title-v144 { margin:3px 2px 0; font-size:17px; font-weight:800; line-height:1.3; color:#14366a; letter-spacing:-.02em; }
.cabuci-listings.cabuci-listings-v143 { gap:5px; }
.cabuci-listings-v143 > .cabuci-listing { padding:1px; border:1px solid #dce6f1; border-radius:9px; box-shadow:none; }
.cabuci-listings-v143 .cabuci-listing-photo { aspect-ratio:1.15; border-radius:7px 7px 3px 3px; }
.cabuci-listings-v143 .cabuci-listing-copy { padding:5px 5px 5px; }
.cabuci-listings-v143 .cabuci-listing-copy h3 { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; white-space:normal; overflow-wrap:anywhere; font-size:13px; font-weight:600; line-height:1.25; min-height:2.5em; }
.cabuci-listings-v143 .cabuci-listing-copy p { color:#0753c4; font-size:15px; }
.cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy h3 { font-size:12px; }
.cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy p { font-size:13px; }
.cabuci-listings-v143 .cabuci-heart { width:34px; height:34px; top:3px; right:3px; }
.cabuci-nav { border-radius:15px 15px 0 0; border-top:1px solid #e1eaf4; box-shadow:0 -2px 10px #1e3a8a12; }
.cabuci-nav-item { color:#50617a; min-height:44px; }
.cabuci-nav-active { color:#0758d0; }
.cabuci-sell-circle { border-width:4px; background:linear-gradient(135deg,#19c9ff,#075de0 65%,#0844bc); box-shadow:0 3px 10px #075de042; }
@media(max-width:379px) {
  .cabuci-categories { grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; padding:6px; }
  .cabuci-category { min-height:57px; font-size:12px; }
  .cabuci-category-art { max-width:55px; height:34px; }
  .cabuci-header-action { width:34px; }
  .cabuci-local-banner-v144 { min-height:118px; }
  .cabuci-discovery-mode small { font-size:10px; }
}
@media(max-width:350px) {
  .cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy h3 { font-size:13px; }
  .cabuci-listings-v143 .cabuci-listing-third-v143 .cabuci-listing-copy p { font-size:15px; }
}

/* CABUCI V14.6 — adaptive layout only. No rules below 768px. */
@media (min-width:768px) {
  .cabuci-shell { --cabuci-layout-width:960px; --cabuci-grid-columns:3; }
  .cabuci-app { max-width:var(--cabuci-layout-width); min-width:0; }
  .cabuci-header { padding:12px 20px 15px; gap:8px; }
  .cabuci-search-row { gap:12px; }
  .cabuci-main { gap:12px; padding:12px 16px 24px; min-width:0; }
  .cabuci-main[data-cabuci-tab]:not([data-cabuci-tab="home"]):not([data-cabuci-tab="favorites"]) { width:100%; max-width:840px; align-self:center; }
  .cabuci-categories { grid-template-columns:repeat(6,minmax(0,1fr)); gap:8px; padding:10px; }
  .cabuci-category { min-height:82px; font-size:13px; }
  .cabuci-category-art { max-width:62px; height:44px; }
  .cabuci-local-banner-v144 { min-height:155px; }
  .cabuci-local-banner-copy-v144 { padding:20px 0 20px 24px; gap:6px; }
  .cabuci-local-banner-copy-v144 strong { font-size:30px; }
  .cabuci-local-banner-copy-v144 > span:not(.cabuci-local-banner-cta-v144) { font-size:14px; }
  .cabuci-local-banner-copy-v144 small { font-size:11px; }
  .cabuci-local-banner-cta-v144 { font-size:12px; padding:7px 12px; }
  .cabuci-top-custom-art { max-height:240px; object-fit:contain; }
  .cabuci-discovery-v142 { padding:12px 16px; }
  .cabuci-discovery-v142 h2 { font-size:12px; }
  .cabuci-discovery-mode { gap:12px; min-height:48px; }
  .cabuci-discovery-mode strong { font-size:16px; }
  .cabuci-discovery-mode small { font-size:12px; }
  .cabuci-feed-title-v144 { font-size:21px; }
  .cabuci-app .cabuci-listings { grid-template-columns:repeat(var(--cabuci-grid-columns),minmax(0,1fr)); gap:10px; }
  .cabuci-app .cabuci-listings > .cabuci-listing { grid-column:auto / span 1; min-width:0; border:1px solid #dce6f1; border-radius:11px; padding:2px; box-shadow:0 1px 3px #1e3a8a0b; }
  .cabuci-app .cabuci-listings > .cabuci-feed-promo { grid-column:auto / span 1; min-width:0; }
  .cabuci-app .cabuci-listings > .cabuci-feed-strip,.cabuci-app .cabuci-listings > .cabuci-feed-feature { grid-column:1 / -1; }
  .cabuci-app .cabuci-listings .cabuci-listing-photo { aspect-ratio:1.24; border-radius:8px 8px 3px 3px; }
  .cabuci-app .cabuci-listings .cabuci-listing-copy { padding:8px; }
  .cabuci-app .cabuci-listings .cabuci-listing-copy h3 { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; white-space:normal; overflow-wrap:anywhere; font-size:14px; line-height:1.3; min-height:2.6em; font-weight:600; }
  .cabuci-app .cabuci-listings .cabuci-listing-copy p { font-size:16px; color:#0753c4; }
  .cabuci-app .cabuci-listing-location { font-size:11px; }
  .cabuci-nav { max-width:var(--cabuci-layout-width); padding-left:24px; padding-right:24px; }
  .cabuci-app [data-cabuci-popup="floating"] { right:max(16px,calc((100vw - var(--cabuci-layout-width))/2 + 16px)) !important; }
}
@media (min-width:900px) { .cabuci-shell { --cabuci-grid-columns:4; } }
@media (min-width:1024px) {
  .cabuci-shell { --cabuci-layout-width:1440px; --cabuci-grid-columns:4; --cabuci-side-width:184px; --cabuci-side-gap:16px; }
  .cabuci-app { padding-bottom:24px; box-shadow:none; }
  .cabuci-header { position:sticky; top:0; z-index:30; flex-direction:row; align-items:center; padding:14px 20px; gap:20px; border-radius:0 0 16px 16px; }
  .cabuci-brand-row { flex:0 0 var(--cabuci-side-width); }
  .cabuci-search-row { flex:1; min-width:0; }
  .cabuci-search { max-width:840px; }
  .cabuci-location-pill select { max-width:150px; }
  .cabuci-main { width:calc(100% - var(--cabuci-side-width) - 2 * var(--cabuci-side-gap)); margin-left:calc(var(--cabuci-side-width) + 2 * var(--cabuci-side-gap)); padding:16px 16px 24px 0; }
  .cabuci-main[data-cabuci-tab]:not([data-cabuci-tab="home"]):not([data-cabuci-tab="favorites"]) { width:calc(100% - var(--cabuci-side-width) - 2 * var(--cabuci-side-gap)); align-self:flex-start; max-width:880px; }
  .cabuci-nav { position:fixed; top:88px; bottom:auto; left:max(var(--cabuci-side-gap),calc((100vw - var(--cabuci-layout-width))/2 + var(--cabuci-side-gap))); transform:none; width:var(--cabuci-side-width); max-width:none; display:flex; flex-direction:column; align-items:stretch; gap:5px; padding:12px; border:1px solid #dce6f1; border-radius:14px; box-shadow:0 4px 16px #1e3a8a0d; max-height:calc(100dvh - 104px); overflow-y:auto; }
  .cabuci-nav-item { flex-direction:row; justify-content:flex-start; gap:10px; min-height:48px; padding:9px; font-size:14px; border-radius:9px; text-align:left; }
  .cabuci-nav-item:hover { background:#f0f6ff; }
  .cabuci-nav-active { background:#e8f2ff; color:#0758d0; }
  .cabuci-nav-sell { height:auto; min-height:48px; background:#075de0; color:#fff; margin:4px 0; font-weight:700; }
  .cabuci-nav-sell:hover,.cabuci-nav-sell.cabuci-nav-active { background:#0844bc; color:#fff; }
  .cabuci-nav-sell::after { content:"Pasang iklan"; }
  .cabuci-nav-sell .cabuci-sell-circle { position:static; width:25px; height:25px; border:0; background:none; box-shadow:none; }
  .cabuci-nav-sell .cabuci-sell-circle svg { width:23px; height:23px; }
  .cabuci-local-banner-v144 { min-height:170px; }
  .cabuci-app [data-cabuci-popup="floating"] { bottom:24px !important; }
  .cabuci-app dialog[data-cabuci-popup="opening"] > div:first-of-type { bottom:12px !important; }
  .cabuci-app dialog[data-cabuci-popup="opening"] > div:first-of-type > div { width:min(85vw,340px,max(100px,calc((100dvh - 105px) * .8))) !important; }
}
@media (min-width:1280px) { .cabuci-shell { --cabuci-grid-columns:5; --cabuci-side-width:200px; } }
@media (min-width:1600px) { .cabuci-shell { --cabuci-grid-columns:6; } }

`;

export const CABUCI_MOBILE_CSS = CABUCI_CSS.replace(/@media\s*\(min-width:\s*(?:768|900|1024|1280|1600)px\)/g, "@media not all");



export function HomeHeader({selectedDistrict,districts,searchQuery,onDistrict,onSearch,onSearchAction,onFavorites,notification}:{selectedDistrict:string;districts:readonly string[];searchQuery:string;onDistrict:(v:string)=>void;onSearch:(v:string)=>void;onSearchAction:()=>void;onFavorites:()=>void;notification:ReactNode}) {return <header className="cabuci-header">
          <div className="cabuci-brand-row">
            <label className="cabuci-location-pill" aria-label="Pilih lokasi pencarian">
              <UIIcon name="pin" />
              <select value={selectedDistrict} onChange={(e) => { onDistrict(e.target.value); }}>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <em>▾</em>
            </label>
          </div>
          <div className="cabuci-search-row">
          <div className="cabuci-search">
            <EmojiField label="Cari iklan"><input aria-label="Cari iklan" type="search" maxLength={120} value={searchQuery} onChange={(e) => { onSearch(e.target.value); }} placeholder="Cari barang atau jasa" /></EmojiField>
            <button type="button" aria-label={searchQuery ? "Hapus pencarian" : "Cari"} onClick={() => { onSearchAction(); }}><UIIcon name={searchQuery ? "close" : "search"} /></button>
          </div>
          {notification}
          <button type="button" className="cabuci-header-action" aria-label="Iklan tersimpan" onClick={onFavorites}><UIIcon name="heart" /></button>
          </div>
        </header>;}
export function HomeCategories({selectedCategory,onCategory}:{selectedCategory:Category;onCategory:(v:Category)=>void}) {return <section className="cabuci-categories" aria-label="Kategori iklan">{CATS.map((c) =>
              <button type="button" key={c.id} aria-pressed={selectedCategory === c.id} onClick={() => onCategory(c.id)} className={`cabuci-category ${selectedCategory === c.id && c.id !== "semua" ? "cabuci-category-active" : ""}`}>
                <Photo src={c.icon} alt="" className="cabuci-category-art" /><span>{c.label}</span>
              </button>)}
            </section>;}
export function HomeLocalBanner({buttonRef,onOpen}:{buttonRef?:Ref<HTMLButtonElement>;onOpen:()=>void}) {return <button ref={buttonRef} type="button" className="cabuci-promo" onClick={onOpen} aria-label="Jelajahi iklan lokal CABUCI">
                <span className="cabuci-local-banner-v144">
                  <span className="cabuci-local-banner-copy-v144"><small>JUAL BELI LOKAL</small><strong>Temukan di Batam.</strong><span>Barang incaran, lebih dekat.</span><span className="cabuci-local-banner-cta-v144">Jelajahi iklan <span aria-hidden="true">›</span></span></span>
                  <svg className="cabuci-local-banner-art-v144" viewBox="0 0 172 128" fill="none" aria-hidden="true" focusable="false">
                    <circle cx="121" cy="29" r="21" fill="#90e6ff" opacity=".65"/><path d="M0 91 27 62l22 16 36-38 30 36 27-25 30 37v40H0Z" fill="#1bb8df" opacity=".36"/>
                    <path d="M0 104q28-14 55-7t60-4 57 5v30H0Z" fill="#0c74ce"/><path d="M0 111q27-8 48-1t47-1 77-4M0 119q32-7 58 0t55-1 59-2" stroke="#8eeaff" strokeOpacity=".65" strokeWidth="2"/>
                    <path d="M1 96 171 76" stroke="#002e7c" strokeWidth="8" strokeLinecap="round"/><path d="M1 93 171 73" stroke="#e2f9ff" strokeWidth="3" strokeLinecap="round"/>
                    <path d="M45 94V29h9v65m76-10V9h9v75" stroke="#e6f8ff" strokeWidth="4" strokeLinejoin="round"/>
                    <path d="M49 31 4 92m45-61 25 52m-25-52 46 50m39-70L78 83m56-72-34 69m34-69 37 62M49 51 22 90m112-57-19 45" stroke="#b1efff" strokeWidth="1.5"/>
                    <path d="M31 99h38m46-9h37" stroke="#053c8a" strokeWidth="4" strokeLinecap="round"/>
                  </svg>
                </span>
              </button>;}
export function HomeDiscovery({disabled,onOpen}:{disabled:boolean;onOpen:(v:"radar"|"wanted")=>void}) {return <section className="cabuci-discovery-v142" aria-label="Temukan lebih cepat">
              <h2>Temukan lebih cepat</h2>
              <div className="cabuci-discovery-modes" role="group" aria-label="Radar dan Wanted">
                <button type="button" onClick={()=>onOpen("radar")} disabled={disabled} className="cabuci-discovery-mode"><UIIcon name="radar"/><span><strong>Radar</strong><small>Pantau incaran</small></span></button>
                <button type="button" onClick={()=>onOpen("wanted")} disabled={disabled} className="cabuci-discovery-mode"><UIIcon name="wanted"/><span><strong>Wanted</strong><small>Barang dicari</small></span></button>
              </div>
            </section>;}
export type VisualListing={id:string;title:string;image:string;price:number;district:string};
export function HomeListingCard({likeControl,ad,compact,favorite,demo,test,fast,onOpen,onFavorite}:{likeControl?:import("react").ReactNode;ad:VisualListing;compact:boolean;favorite:boolean;demo:boolean;test:boolean;fast:boolean;onOpen:()=>void;onFavorite:()=>void}) {return <article className={`cabuci-listing${compact ? " cabuci-listing-third-v143" : ""}`}>
              <button type="button" className="cabuci-listing-open" onClick={onOpen}>
                <div className="cabuci-listing-media"><Photo key={ad.image} src={/* CABUCI_LIVE_THUMBS_V133 */ CABUCI_DEMO_THUMBS_V133[ad.image] ?? (ad.image.startsWith("/api/cabuci-marketplace-photo?") ? ad.image + "&size=thumb" : ad.image)} alt={ad.title} className="cabuci-listing-photo" fast={fast} />{demo ? <span className="cabuci-demo-tag" title={`Lokasi referensi: ${ad.district}`}>Contoh</span> : test ? <span className="cabuci-demo-tag">Referensi</span> : null}</div>
                <div className="cabuci-listing-copy"><h3 title={ad.title}>{ad.title}</h3><p title={fmtRp(ad.price)}>{compactRp(ad.price)}</p>{!demo && <span className="cabuci-listing-location">{ad.district}</span>}</div>
              </button>
              <button type="button" aria-label={`Favorit ${ad.title}`} aria-pressed={favorite} onClick={onFavorite} className={`cabuci-heart ${favorite ? "cabuci-heart-active" : ""}`}><UIIcon name="heart" filled={favorite} /></button>
            {likeControl}</article>;}
export function HomeNavigation({activeTab,disabled,onTab}:{activeTab:TabType;disabled:boolean;onTab:(v:TabType)=>void}) {return <nav aria-label="Navigasi utama" className="cabuci-nav">{TABS.map((t) => <button type="button" key={t.id} aria-label={t.label} aria-current={activeTab === t.id ? "page" : undefined} onClick={() => onTab(t.id)} disabled={disabled} className={`cabuci-nav-item ${t.id === "sell" ? "cabuci-nav-sell" : ""} ${activeTab === t.id ? "cabuci-nav-active" : ""}`}>
          <span className={t.id === "sell" ? "cabuci-sell-circle" : "cabuci-nav-icon"}><UIIcon name={t.icon} /></span>{t.id !== "sell" && <span>{t.label}</span>}
        </button>)}</nav>;}
const PREMIUM_HOME_CSS = `
.cabuci-app {background:#f4f6f9;font-family:var(--font-geist-sans),Arial,sans-serif;color:#17283e}
.cabuci-app .cabuci-header {background:linear-gradient(115deg,#0847b7,#0878e1);border-radius:0 0 18px 18px;gap:10px}
.cabuci-app .cabuci-search {background:#fff;border-radius:10px;box-shadow:0 2px 8px #062e6920}
.cabuci-app .cabuci-categories {background:#fff;border:0;border-radius:12px;box-shadow:0 2px 8px #17283e08}
.cabuci-app .cabuci-category {color:#26394f;line-height:1.25}
.cabuci-app .cabuci-category-active {background:#eaf3ff;color:#0758d0}
.cabuci-app .cabuci-listings-v143 > .cabuci-listing {background:#fff;border:1px solid #e5eaf0;border-radius:12px;box-shadow:0 2px 5px #17283e08;overflow:hidden}
.cabuci-app .cabuci-listings-v143 .cabuci-listing-copy {padding:8px 7px}
.cabuci-app .cabuci-listings-v143 .cabuci-listing-copy h3 {font-weight:500;color:#17283e;line-height:1.35}
.cabuci-app .cabuci-listings-v143 .cabuci-listing-copy p {font-weight:750;color:#0753c4;margin-top:3px}
.cabuci-app .cabuci-feed-promo {border-radius:12px;overflow:hidden}
.cabuci-app .cabuci-nav {background:#fff;border-radius:0;border-top:1px solid #e5eaf0;box-shadow:0 -3px 12px #17283e0a}
.cabuci-app .cabuci-nav-active {color:#0758d0}
`;
export function HomeStyles({desktopView,config}:{desktopView:boolean;config:Layout|null}) {return <><style>{desktopView?CABUCI_CSS:CABUCI_MOBILE_CSS}</style>{config&&<style>{layoutCss(config)}</style>}<style>{PREMIUM_HOME_CSS}</style></>;}

export function HomePromoCard({promo,cardRef,onOpen,children}:{promo:{format:string;theme:string;title:string};cardRef?:Ref<HTMLElement>;onOpen:()=>void;children:ReactNode}){return <aside ref={cardRef} className={`cabuci-feed-promo cabuci-feed-${promo.format} cabuci-theme-${promo.theme}`} aria-label={`Iklan CABUCI: ${promo.title}`}><button type="button" onClick={onOpen} className="cabuci-feed-promo-button">{children}</button></aside>;}

// STEP16C4A — presentation only, no business requests.
const screenPanel="rounded-2xl bg-white p-4 shadow-sm space-y-3";
const screenPrimary="w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50";
const screenSecondary="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50";
export function GuestRadarCard({onLogin}:{onLogin:()=>void}){return <section className={screenPanel}><h2 className="font-extrabold">CABUCI Radar</h2><p className="text-sm">Masuk untuk menyimpan barang incaran di akun Anda.</p><button type="button" className={screenPrimary} onClick={onLogin}>Masuk</button></section>;}
export function ProfileBrand(){
 const [still,setStill]=useState(false);
 useEffect(()=>{
  const q=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setStill(q.matches);sync();q.addEventListener("change",sync);
  return()=>q.removeEventListener("change",sync);
 },[]);
 return still?<div className="cabuci-profile-brand"><Photo src="/cabuci-brand-v133/cabuci_logo-3acb0ccd7ac8.webp" alt="Logo CABUCI" className="cabuci-profile-logo"/></div>:
 <Image src={wave} unoptimized alt="CABUCI" className="block h-auto w-full rounded-2xl" onError={()=>setStill(true)}/>;
}
export function GuestProfileIntro({unavailable,onLogin}:{unavailable:boolean;onLogin:()=>void}){return <><p className="text-sm">{unavailable?"Layanan akun belum tersedia.":"Jelajahi CABUCI tanpa registrasi."}</p><button type="button" className={screenPrimary} onClick={onLogin}>Daftar</button></>;}
export function CatalogDetailBody({ad,relatedImages,demo,test,favorite,onFavorite}:{ad:VisualListing & {category:Category;description?:string};relatedImages:readonly string[];demo:boolean;test:boolean;favorite:boolean;onFavorite:()=>void}){return <><Photo key={ad.image} src={ad.image} alt={ad.title} className="h-52 w-full rounded-xl object-cover" />{demo&&relatedImages.length>0&&<div className="grid grid-cols-4 gap-2">{relatedImages.slice(0,3).map((src,i)=><Photo key={i} src={src} alt={`Foto ${i+1}`} className="h-16 w-full rounded-lg object-cover" />)}</div>}<h3 className="font-bold">{ad.title}</h3><p className="text-lg font-extrabold text-blue-700">{fmtRp(ad.price)}</p><p className="text-xs text-slate-500">{ad.district} · {CATS.find(c=>c.id===ad.category)?.label??ad.category}{demo?" · Contoh":""}</p>{demo?<><p className="whitespace-pre-wrap break-words text-sm">{ad.description}</p><p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Katalog referensi. Barang tidak ditawarkan untuk dijual. Chat tidak tersedia.</p></>:<p className="text-sm text-slate-600">{test?"Iklan pengujian. Barang ini tidak untuk dijual.":"Detail lengkap dan fitur kontak belum tersedia."}</p>}<button type="button" className={screenSecondary} onClick={onFavorite}>{favorite?"Hapus favorit":"Simpan favorit"}</button></>;}
