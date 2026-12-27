"use client";
import {RegistrationFields,type RegistrationDraft,Identity,Avatar,SellerCard} from "./cabuci-identity";
import {EmojiField,cabuciEmoji} from "./cabuci-emoji";
import {CATS,UIIcon,Photo,HomeHeader,HomeCategories,HomeLocalBanner,HomeDiscovery,HomeListingCard,HomePromoCard,HomeNavigation,HomeStyles,GuestRadarCard,ProfileBrand,GuestProfileIntro,CatalogDetailBody} from "./cabuci-home-visual-v16c2";
import type {TabType} from "./cabuci-home-visual-v16c2";
import {RichChatSafety,RICH_CHAT_WALLPAPER,ChatMessageBubble} from "./cabuci-preview-shared-v16c4b";
import SmartTicker from './cabuci-smart-ticker-v1521';
import {CabuciPushSettings} from './cabuci-push-settings';
import {CabuciSoundSettings,cabuciNotify,useCabuciSoundUnlock} from './cabuci-sonic';
import {CabuciForeground,useCabuciOpenThread} from './cabuci-foreground-v138';
import CabuciPopupDelivery from "./cabuci-popup-delivery-v145";
import CommercialSliderArt,{sample10} from "./cabuci-commercial-slider-v1521d4b";
import LiveMultimedia,{getMm} from "./cabuci-multimedia-live-v1521u2b2";
import type {MmLiveConfig} from "./cabuci-multimedia-live-v1521u2b2";

import {FeedCreative} from "./lib/cabuci-feed-creative-v1521b2";
import {DEFAULT_LAYOUT,validLayout} from "./lib/cabuci-layout-v1521b2";
import { Fragment, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import {
  readQrisIntent,
  getOrCreateQrisIntent,
  requestQris,
  QrisClientError,
  type QrisIntent,
  type QrisOrder,
  type QrisAction
} from "./lib/cabuci-qris-client-j28r4";
import { CabuciRadar } from "./cabuci-radar-v139";
import { CabuciRadarWanted } from "./cabuci-wanted-v140";
import { createPortal } from "react-dom";
import Image from "next/image";
import dynamic from "next/dynamic";
const CommercialInquiry=dynamic(()=>import("./commercial-inquiry-v1521c1"),{ssr:false,loading:()=> <p role="status">Memuat…</p>});
import { BATAM_DISTRICTS } from "./data";
import type { AdItem, Category } from "./data";
import { activeCampaign, campaignImage, validCampaign, chooseCampaigns, validSlotPolicy, DEFAULT_SLOT_POLICY, adContext, matchesAudience, audienceWeight, DISTRICT_TARGETS, DISTRICT_LABELS } from "./cabuci-advertising";
import type { Campaign, SlotPolicy, AdContext } from "./cabuci-advertising";

type SmartSection = "radar" | "wanted";
type RadarItem = { id: string; keyword: string; district: string };
type ApiResult = Record<string, unknown>;

const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
// Graphic assets extracted from the supplied visual reference; no extra public files required.
// BEGIN CABUCI LOCAL DEMO ASSETS — photographs prepared before next build by cabuci-prepare-photos.mjs.
type DemoPhoto = { slug: string; title: string; category: Exclude<Category, "semua">; price: number; description: string; image: string; origin: string; photoId: number };
const DEMO_PHOTOS: DemoPhoto[] = [
  {
    "slug": "rumah-minimalis",
    "title": "Rumah minimalis dengan taman",
    "category": "properti",
    "price": 850000000,
    "description": "Konsep rumah modern dengan jendela besar dan halaman hijau. Contoh iklan jual rumah keluarga.",
    "image": "/cabuci-demo/9976121.jpg",
    "origin": "https://www.pexels.com/photo/9976121/",
    "photoId": 9976121
  },
  {
    "slug": "sedan-hijau",
    "title": "Sedan modern warna hijau",
    "category": "otomotif",
    "price": 175000000,
    "description": "Contoh sedan untuk mobilitas harian, dengan tampilan eksterior hijau mint.",
    "image": "/cabuci-demo/12681057.jpg",
    "origin": "https://www.pexels.com/photo/12681057/",
    "photoId": 12681057
  },
  {
    "slug": "smartphone",
    "title": "Smartphone dengan aksesori",
    "category": "elektronik",
    "price": 3250000,
    "description": "Contoh paket smartphone dan aksesori dalam kemasan. Spesifikasi dan kondisi belum diverifikasi.",
    "image": "/cabuci-demo/6370366.jpg",
    "origin": "https://www.pexels.com/photo/6370366/",
    "photoId": 6370366
  },
  {
    "slug": "bor-listrik",
    "title": "Bor listrik untuk DIY",
    "category": "perkakas",
    "price": 450000,
    "description": "Contoh bor untuk pekerjaan perbaikan dan instalasi ringan. Peralatan lain dalam foto tidak termasuk.",
    "image": "/cabuci-demo/8487757.jpg",
    "origin": "https://www.pexels.com/photo/8487757/",
    "photoId": 8487757
  },
  {
    "slug": "sofa",
    "title": "Sofa abu-abu",
    "category": "lainnya",
    "price": 2250000,
    "description": "Contoh sofa untuk ruang keluarga dengan desain minimalis.",
    "image": "/cabuci-demo/19857224.jpg",
    "origin": "https://www.pexels.com/photo/19857224/",
    "photoId": 19857224
  },
  {
    "slug": "apartemen-balkon",
    "title": "Apartemen dengan balkon kaca",
    "category": "properti",
    "price": 485000000,
    "description": "Contoh penawaran unit hunian vertikal dengan desain fasad minimalis dan balkon.",
    "image": "/cabuci-demo/35818904.jpg",
    "origin": "https://www.pexels.com/photo/35818904/",
    "photoId": 35818904
  },
  {
    "slug": "motor-sport",
    "title": "Motor sport hitam",
    "category": "otomotif",
    "price": 26500000,
    "description": "Contoh motor berdesain sport untuk pengendara yang menyukai tampilan agresif.",
    "image": "/cabuci-demo/11964873.jpg",
    "origin": "https://www.pexels.com/photo/11964873/",
    "photoId": 11964873
  },
  {
    "slug": "laptop",
    "title": "Laptop untuk kerja",
    "category": "elektronik",
    "price": 6500000,
    "description": "Contoh laptop untuk pekerjaan kantor, belajar, dan penggunaan sehari-hari.",
    "image": "/cabuci-demo/27200831.jpg",
    "origin": "https://www.pexels.com/photo/27200831/",
    "photoId": 27200831
  },
  {
    "slug": "gergaji",
    "title": "Gergaji circular",
    "category": "perkakas",
    "price": 875000,
    "description": "Contoh gergaji circular untuk pemotongan papan dan pekerjaan workshop.",
    "image": "/cabuci-demo/37178402.jpg",
    "origin": "https://www.pexels.com/photo/37178402/",
    "photoId": 37178402
  },
  {
    "slug": "meja-makan",
    "title": "Meja makan dan kursi",
    "category": "lainnya",
    "price": 1850000,
    "description": "Contoh set meja dan kursi untuk ruang makan bergaya klasik.",
    "image": "/cabuci-demo/14714640.jpg",
    "origin": "https://www.pexels.com/photo/14714640/",
    "photoId": 14714640
  },
  {
    "slug": "rumah-garasi",
    "title": "Rumah modern dengan garasi",
    "category": "properti",
    "price": 1275000000,
    "description": "Contoh rumah keluarga dengan akses garasi luas dan desain eksterior kontemporer.",
    "image": "/cabuci-demo/34188579.jpg",
    "origin": "https://www.pexels.com/photo/34188579/",
    "photoId": 34188579
  },
  {
    "slug": "motor-klasik",
    "title": "Motor bergaya klasik",
    "category": "otomotif",
    "price": 21500000,
    "description": "Contoh sepeda motor retro dengan detail bodi klasik.",
    "image": "/cabuci-demo/27959375.jpg",
    "origin": "https://www.pexels.com/photo/27959375/",
    "photoId": 27959375
  },
  {
    "slug": "kamera",
    "title": "Kamera digital warna silver",
    "category": "elektronik",
    "price": 4200000,
    "description": "Contoh kamera digital untuk fotografi dan dokumentasi aktivitas.",
    "image": "/cabuci-demo/18068735.jpg",
    "origin": "https://www.pexels.com/photo/18068735/",
    "photoId": 18068735
  },
  {
    "slug": "kunci-pas",
    "title": "Set kunci kombinasi",
    "category": "perkakas",
    "price": 285000,
    "description": "Contoh set kunci untuk pekerjaan mekanik dan pemeliharaan.",
    "image": "/cabuci-demo/4480452.jpg",
    "origin": "https://www.pexels.com/photo/4480452/",
    "photoId": 4480452
  },
  {
    "slug": "gitar",
    "title": "Gitar akustik",
    "category": "lainnya",
    "price": 875000,
    "description": "Contoh gitar akustik untuk latihan musik dan hobi.",
    "image": "/cabuci-demo/16822186.jpg",
    "origin": "https://www.pexels.com/photo/16822186/",
    "photoId": 16822186
  },
  {
    "slug": "apartemen-bata",
    "title": "Apartemen fasad bata",
    "category": "properti",
    "price": 560000000,
    "description": "Contoh unit apartemen bergaya urban dengan balkon dan fasad bata.",
    "image": "/cabuci-demo/35187098.jpg",
    "origin": "https://www.pexels.com/photo/35187098/",
    "photoId": 35187098
  },
  {
    "slug": "motor-adventure",
    "title": "Motor adventure touring",
    "category": "otomotif",
    "price": 65000000,
    "description": "Contoh sepeda motor adventure untuk kebutuhan perjalanan dan touring.",
    "image": "/cabuci-demo/12647551.jpg",
    "origin": "https://www.pexels.com/photo/12647551/",
    "photoId": 12647551
  },
  {
    "slug": "headphone",
    "title": "Headphone wireless hitam",
    "category": "elektronik",
    "price": 650000,
    "description": "Contoh perangkat audio nirkabel dengan desain over-ear.",
    "image": "/cabuci-demo/10695713.jpg",
    "origin": "https://www.pexels.com/photo/10695713/",
    "photoId": 10695713
  },
  {
    "slug": "gerinda",
    "title": "Gerinda tangan",
    "category": "perkakas",
    "price": 575000,
    "description": "Contoh gerinda untuk pekerjaan bengkel dan finishing material.",
    "image": "/cabuci-demo/8986173.jpg",
    "origin": "https://www.pexels.com/photo/8986173/",
    "photoId": 8986173
  },
  {
    "slug": "tas",
    "title": "Tas ransel kasual",
    "category": "lainnya",
    "price": 180000,
    "description": "Contoh ransel untuk aktivitas sehari-hari dan perjalanan singkat.",
    "image": "/cabuci-demo/14976127.jpg",
    "origin": "https://www.pexels.com/photo/14976127/",
    "photoId": 14976127
  },
  {
    "slug": "rumah-geometris",
    "title": "Rumah desain geometris",
    "category": "properti",
    "price": 975000000,
    "description": "Contoh hunian modern bergaris tegas, cocok untuk referensi rumah tinggal.",
    "image": "/cabuci-demo/8134820.jpg",
    "origin": "https://www.pexels.com/photo/8134820/",
    "photoId": 8134820
  },
  {
    "slug": "sepeda-kota",
    "title": "Sepeda kota merah",
    "category": "otomotif",
    "price": 1250000,
    "description": "Contoh sepeda untuk perjalanan pendek dan aktivitas rekreasi.",
    "image": "/cabuci-demo/3350225.jpg",
    "origin": "https://www.pexels.com/photo/3350225/",
    "photoId": 3350225
  },
  {
    "slug": "tablet",
    "title": "Tablet digital",
    "category": "elektronik",
    "price": 2850000,
    "description": "Contoh tablet untuk membaca, presentasi, dan hiburan.",
    "image": "/cabuci-demo/13043523.jpg",
    "origin": "https://www.pexels.com/photo/13043523/",
    "photoId": 13043523
  },
  {
    "slug": "palu",
    "title": "Palu bengkel",
    "category": "perkakas",
    "price": 85000,
    "description": "Contoh palu manual untuk pekerjaan perbaikan umum.",
    "image": "/cabuci-demo/5808449.jpg",
    "origin": "https://www.pexels.com/photo/5808449/",
    "photoId": 5808449
  },
  {
    "slug": "sepatu",
    "title": "Sepatu sneakers merah hitam",
    "category": "lainnya",
    "price": 350000,
    "description": "Contoh sepatu kasual dengan perpaduan merah dan hitam.",
    "image": "/cabuci-demo/11209826.jpg",
    "origin": "https://www.pexels.com/photo/11209826/",
    "photoId": 11209826
  },
  {
    "slug": "kondominium-putih",
    "title": "Kondominium modern",
    "category": "properti",
    "price": 690000000,
    "description": "Contoh hunian kondominium dengan fasad putih dan susunan jendela minimalis.",
    "image": "/cabuci-demo/5033768.jpg",
    "origin": "https://www.pexels.com/photo/5033768/",
    "photoId": 5033768
  },
  {
    "slug": "mobil-sport",
    "title": "Mobil sport premium",
    "category": "otomotif",
    "price": 345000000,
    "description": "Contoh penawaran mobil sport bergaya modern. Kendaraan lain dalam foto bukan bagian dari penawaran.",
    "image": "/cabuci-demo/30666545.jpg",
    "origin": "https://www.pexels.com/photo/30666545/",
    "photoId": 30666545
  },
  {
    "slug": "televisi",
    "title": "Televisi layar datar",
    "category": "elektronik",
    "price": 2750000,
    "description": "Contoh TV untuk ruang keluarga. Furnitur dalam foto bukan bagian dari penawaran.",
    "image": "/cabuci-demo/19866408.jpg",
    "origin": "https://www.pexels.com/photo/19866408/",
    "photoId": 19866408
  },
  {
    "slug": "alat-pertukangan",
    "title": "Set alat pertukangan kayu",
    "category": "perkakas",
    "price": 390000,
    "description": "Contoh perangkat pertukangan manual untuk pengerjaan dan perapihan kayu.",
    "image": "/cabuci-demo/5691537.jpg",
    "origin": "https://www.pexels.com/photo/5691537/",
    "photoId": 5691537
  },
  {
    "slug": "kursi-lounge",
    "title": "Kursi lounge kantor",
    "category": "lainnya",
    "price": 795000,
    "description": "Contoh kursi untuk ruang tunggu atau area santai kantor. Barang lain tidak termasuk.",
    "image": "/cabuci-demo/6899397.jpg",
    "origin": "https://www.pexels.com/photo/6899397/",
    "photoId": 6899397
  }
];
// END CABUCI LOCAL DEMO ASSETS
const ALL_DISTRICT = "Semua Batam";
// V12.7.2: official district filters plus legacy area labels. Preserve listing input
// options and demo locations until the listing API/data migration is audited.
const LISTING_DISTRICTS = Array.from(new Set<string>([ALL_DISTRICT, ...BATAM_DISTRICTS]));
const OFFICIAL_DISTRICTS = DISTRICT_TARGETS.map(d => DISTRICT_LABELS[d]);
// Listing locations must be actual districts, not the advertising/filter wildcard.
const SELLER_DISTRICT_TARGETS = DISTRICT_TARGETS.filter(d => d !== "all");
const DISTRICTS = Array.from(new Set<string>([...OFFICIAL_DISTRICTS, ...LISTING_DISTRICTS]));
const DEMO_DISTRICTS = LISTING_DISTRICTS.filter((d) => d !== ALL_DISTRICT && d.trim());
const districtText = (value: string) => value.trim().toLocaleLowerCase("id-ID").replace(/\s+/g, " ");
function canonicalDistrict(value: string): string {
  const name = districtText(value);
  if (name === "batam center" || name === "batam centre") return "Batam Kota";
  if (name === "nagoya") return "Lubuk Baja";
  if (name === "tiban") return "Sekupang";
  // Baloi alone is ambiguous: do not assign it to an administrative district.
  const context = adContext(value, "semua");
  return context.district === "unknown" ? value : DISTRICT_LABELS[context.district];
}
function isOfficialDistrict(value: string): boolean {
  return OFFICIAL_DISTRICTS.some(d => districtText(d) === districtText(value));
}
function matchesListingDistrict(listing: string, selected: string): boolean {
  if (selected === ALL_DISTRICT) return true;
  if (districtText(listing) === districtText(selected)) return true;
  return isOfficialDistrict(selected) && districtText(canonicalDistrict(listing)) === districtText(selected);
}
const DEMO_PREFIX = "cabuci-demo-v7:";
// Demo objects are assigned ONCE. Never clone a listing for another district.
const DEMO_ADS: AdItem[] = DEMO_PHOTOS.flatMap((photo, i): AdItem[] => {
  const district = DEMO_DISTRICTS[i % DEMO_DISTRICTS.length];
  if (!district) return [];
  return [{
    id: `${DEMO_PREFIX}${photo.slug}`,
    title: photo.title, price: photo.price, category: photo.category, district,
    distanceKm: 0, sellerName: "Katalog demo CABUCI", isVerified: false, whatsapp: "",
    views: 0, waClicks: 0,
    description: `${photo.description}

Harga dan wilayah merupakan referensi. Foto stok Pexels, bukan foto objek penjual atau bukti lokasi. Sumber: ${photo.origin}`,
    image: photo.image, images: [photo.image], moderationStatus: "approved", availability: "Available",
    objectChecked: false, ownershipDocsReviewed: false, isPriority: i === 0,
  }];
});
const isDemoListing = (ad: HybridItem): ad is AdItem => /^cabuci-demo(?:-v\d+)?:/i.test(ad.id);
const normalizeText = (value: string) => value.normalize("NFKC").toLocaleLowerCase("id-ID").replace(/[^\w\u00C0-\u024F]+/g, " ").trim();
function imageKey(src: string): string {
  const trimmed = src.trim();
  const data = /^data:image\/(?:jpeg|png|webp);base64,([\s\S]*)$/i.exec(trimmed);
  if (data) return `bytes:${data[1].replace(/\s/g, "").replace(/=+$/, "")}`;
  try {
    const url = new URL(trimmed, "https://cabuci.invalid");
    url.hash = "";
    // Common resize and signed URL parameters do not identify a different object.
    for (const key of ["w", "h", "width", "height", "q", "quality", "fit", "format", "token", "signature", "expires", "X-Amz-Signature", "X-Amz-Date", "X-Amz-Expires"]) url.searchParams.delete(key);
    url.searchParams.sort();
    return url.href;
  } catch { return trimmed; }
}
function uniqueImages(sources: string[]): string[] {
  const seen = new Set<string>();
  return sources.filter((src) => {
    if (!src.trim()) return false;
    const key = imageKey(src);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
function listingImages(ad: AdItem): string[] {
  return uniqueImages([ad.image, ...(ad.images ?? [])]);
}
function objectKey(ad: AdItem): string {
  // Cross-account / cross-district metadata supplied by the server, if available.
  const record = ad as unknown as Record<string, unknown>;
  for (const key of ["objectId", "objectFingerprint", "objectDna", "objectDNA", "objectHash"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return normalizeText(value);
  }
  return "";
}
function textKey(ad: Pick<AdItem, "title" | "description" | "category">): string {
  const title = normalizeText(ad.title), desc = normalizeText(ad.description);
  // Generic titles alone are not sufficient evidence of duplication.
  return title && desc ? `${ad.category}|${title}|${desc}` : "";
}
function dedupeListings(input: AdItem[]): AdItem[] {
  const ids = new Set<string>(), objects = new Set<string>(), texts = new Set<string>(), photos = new Set<string>();
  const output: AdItem[] = [];
  for (const ad of input) {
    const images = listingImages(ad), object = objectKey(ad), text = textKey(ad);
    const keys = images.map(imageKey);
    if (!images.length || ids.has(ad.id) || (object && objects.has(object)) || (text && texts.has(text)) || keys.some((key) => photos.has(key))) continue;
    ids.add(ad.id); if (object) objects.add(object); if (text) texts.add(text);
    keys.forEach((key) => photos.add(key));
    output.push({ ...ad, image: images[0], images });
  }
  return output;
}
function filterDemoAds(query: string, district: string, category: Category, favoritesOnly: boolean, favorites: string[]) {
  const words = query.trim().toLocaleLowerCase("id-ID").split(/\s+/).filter(Boolean);
  return dedupeListings(DEMO_ADS).filter((ad) => matchesListingDistrict(ad.district, district) &&
    (category === "semua" || ad.category === category) && (!favoritesOnly || favorites.includes(ad.id)) &&
    words.every((word) => `${ad.title} ${ad.category} ${ad.district} ${ad.description}`.toLocaleLowerCase("id-ID").includes(word)));
}

type MarketplaceItem = { likes:number;liked:boolean;own:boolean;
  id: string; title: string; price: number; category: Exclude<Category, "semua">;
  district: string; image: string; publishedAt: string;
};
function RegularLike({ad,login,refresh}:{ad:MarketplaceItem;login:()=>void;refresh:()=>void}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function vote(){
    if(busy || ad.own)return;
    setBusy(true);setError("");
    try{
      const r=await fetch("/api/cabuci-marketplace-feed",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:ad.id,liked:!ad.liked}),cache:"no-store"});
      if(r.status===401){login();return;}
      if(!r.ok || (await r.json()).liked!==!ad.liked) throw new Error();
      refresh();
    }catch{setError("Gagal menyimpan. Coba lagi.");}
    finally{setBusy(false);}
  }
  return <div style={{padding:"0 5px 4px"}}>
    <button type="button" aria-label={(ad.own?"Jumlah suka":ad.liked?"Batal suka":"Suka")+" · "+ad.title+" · "+ad.likes} aria-pressed={ad.liked} disabled={busy||ad.own} onClick={vote}
    style={{display:"flex",alignItems:"center",justifyContent:"center",gap:5,width:"100%",minHeight:36,fontWeight:700,fontSize:12,borderRadius:9,background:ad.liked?"#135ade":"#edf4ff",color:ad.liked?"white":"#17458e"}}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill={ad.liked?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M3 10h4v11H3zM7 10l5-8c3 0 3 3 2 7h6q2 0 1 4l-2 7q-.3 1-2 1H7z"/></svg>
    {busy?"…":ad.likes.toLocaleString("id-ID")+" suka"}</button>
    {error&&<small role="alert">{error}</small>}</div>
}

type HybridItem = AdItem | MarketplaceItem;
type MarketplaceCursor = { before_at: string; before_id: string };
type MarketplacePage = { items: MarketplaceItem[]; cursor: MarketplaceCursor | null };
type MarketplaceState = MarketplacePage & { key: string; loading: boolean; error: boolean };
const marketplaceUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function marketplaceDistrict(value: string) {
  const label = canonicalDistrict(value);
  return DISTRICT_TARGETS.find(d => districtText(DISTRICT_LABELS[d]) === districtText(label));
}
async function loadMarketplacePage(query: string, cursor: MarketplaceCursor | null, signal: AbortSignal): Promise<MarketplacePage> {
  const q = new URLSearchParams(query);
  if (cursor) { q.set("before_at", cursor.before_at); q.set("before_id", cursor.before_id); }
  const data = await api("/api/cabuci-marketplace-feed?" + q.toString(), undefined, signal);
  if (data.ok !== true || !Array.isArray(data.items) || data.items.length > 20 || typeof data.has_more !== "boolean") throw new Error("Feed unavailable");
  const items: MarketplaceItem[] = [];
  for (const row of data.items) {
    if (!isRecord(row)) throw new Error("Invalid listing");
    const category = CATS.find(c => c.id === row.category && c.id !== "semua")?.id;
    const district = DISTRICT_TARGETS.find(d => d === row.district);
    if (!marketplaceUuid(row.id) || typeof row.title !== "string" || row.title.length < 3 || row.title.length > 160 ||
        typeof row.price_idr !== "number" || !Number.isSafeInteger(row.price_idr) || row.price_idr < 1 || row.price_idr > 999999999999999 ||
        !category || category === "semua" || !district || typeof row.published_at !== "string" || !Number.isFinite(Date.parse(row.published_at))) throw new Error("Invalid listing");
    const image = "/api/cabuci-marketplace-photo?listing_id=" + row.id + "&position=1";
    if (row.image_url !== image) throw new Error("Invalid photo URL");
    if(typeof row.likes!=="number"||typeof row.liked!=="boolean"||typeof row.own!=="boolean") throw new Error("Invalid likes");
    items.push({likes:row.likes,liked:row.liked,own:row.own,id: row.id, title: row.title, price: row.price_idr, category, district: DISTRICT_LABELS[district], image, publishedAt: row.published_at});
  }
  let next: MarketplaceCursor | null = null;
  if (data.has_more) {
    const c = data.next_cursor;
    if (!isRecord(c) || !marketplaceUuid(c.before_id) || typeof c.before_at !== "string" || !Number.isFinite(Date.parse(c.before_at)) || items.length !== 20) throw new Error("Invalid cursor");
    next = {before_at: c.before_at, before_id: c.before_id};
    if (cursor && next.before_at === cursor.before_at && next.before_id === cursor.before_id) throw new Error("Repeated cursor");
  }
  return {items: Array.from(new Map(items.map(item => [item.id, item])).values()), cursor: next};
}
function useMarketplaceFeed(query: string | null, viewer:string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<MarketplaceState>({key:"",items:[],cursor:null,loading:false,error:false});
  const request = useRef<AbortController | null>(null);
  const key = query === null ? "" : viewer + ":" + String(attempt) + ":" + query;
  useEffect(() => {
    if (query === null) { setState({key:"",items:[],cursor:null,loading:false,error:false}); return; }
    const c = new AbortController(); request.current = c;
    setState({key,items:[],cursor:null,loading:true,error:false});
    const timer = window.setTimeout(() => {
      void loadMarketplacePage(query, null, c.signal).then(page => {
        if (!c.signal.aborted && request.current === c) setState({key,...page,loading:false,error:false});
      }).catch(() => {
        if (!c.signal.aborted && request.current === c) setState({key,items:[],cursor:null,loading:false,error:true});
      }).finally(() => { if (request.current === c) request.current = null; });
    }, 250);
    return () => { window.clearTimeout(timer); c.abort(); request.current?.abort(); request.current = null; };
  }, [key, query]);
  const view: MarketplaceState = state.key === key ? state : {key,items:[],cursor:null,loading:query !== null,error:false};
  async function more() {
    if (query === null || state.key !== key || !state.cursor || state.loading || request.current) return;
    const c = new AbortController(); request.current = c;
    setState(prev => ({...prev,loading:true,error:false}));
    try {
      const page = await loadMarketplacePage(query, state.cursor, c.signal);
      if (!c.signal.aborted && request.current === c) setState(prev => {
        if (prev.key !== key) return prev;
        const ids = new Set(prev.items.map(item => item.id));
        return {key,items:[...prev.items,...page.items.filter(item => {if(ids.has(item.id))return false;ids.add(item.id);return true;})],cursor:page.cursor,loading:false,error:false};
      });
    } catch {
      if (!c.signal.aborted && request.current === c) setState(prev => prev.key === key ? {...prev,loading:false,error:true} : prev);
    } finally { if (request.current === c) request.current = null; }
  }
  return {...view,more,retry:() => setAttempt(n => n + 1)};
}

// Seed policy: preserve all assets; reduce only the visible example count.
function hybridSeedLimit(liveCount: number) {
  return Math.max(0, 30 - Math.max(0, liveCount - 10));
}
const STAGING_TEST_IDS = new Set([
  "23adb5ac-9a5d-4da0-8cf1-43a2d2ab19e9",
  "4c31d6a1-f61d-4a10-b74b-000a384eafe0"
]);

// V11 — independent CABUCI house campaigns, never duplicate product listings.
// Replace campaign copy/targets with approved sponsor creative only after commercial approval.
type PromoFormat = "strip" | "tile" | "feature" | "portrait" | "compact";
type PromoTarget = { tab: "home"; category: Category } | { tab: "sell" | "radar" | "favorites" | "spotlight" };
type FeedPromo = { version9?:string; mm?:MmLiveConfig|null; slider?: Campaign["slider"]; id: string; format: PromoFormat; theme: string; title: string; description: string; cta: string; target: PromoTarget; image: string; priority: number; placement: Campaign["placement"]; relevanceWeight:number; frequencyCap:number };
function asPromo(c: Campaign): FeedPromo {
  const target: PromoTarget = c.target === "sell" || c.target === "radar" || c.target === "favorites" || c.target === "spotlight" ? { tab: c.target } : { tab: "home", category: c.target };
  return { version9:c.updated_at, mm:getMm(c), slider:c.slider, id:c.id, format:c.format === "top" ? "strip" : c.format, theme:c.theme, title:c.title, description:c.description, cta:c.cta, target, image:campaignImage(c), priority:c.priority, placement:c.placement, relevanceWeight:audienceWeight(c), frequencyCap:c.frequency_cap??0 };
}
type FeedEntry = { kind: "listing"; ad: HybridItem } | { kind: "promo"; promo: FeedPromo };
function feedRandom(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function buildHomeFeed(listings: readonly HybridItem[], enabled: boolean, seed: number, source: readonly FeedPromo[], policy: Readonly<SlotPolicy> = DEFAULT_SLOT_POLICY): FeedEntry[] {
  if (!enabled || listings.length < 6) return listings.map((ad) => ({ kind: "listing", ad }));
  const random = feedRandom(seed);
  const selected = chooseCampaigns(source, Math.min(5, Math.floor(listings.length / 6)), feedRandom(seed ^ 0x6ac813), policy);
  const count = selected.length;
  const campaigns = selected.map((promo,i)=>({promo, anchor: promo.placement === "early" ? .22 : promo.placement === "middle" ? .50 : promo.placement === "late" ? .78 : (i+1)/(count+1)})).sort((a,b)=>a.anchor-b.anchor);
  const output: FeedEntry[] = [];
  let cursor = 0, column = 0;
  const pushListing = () => {
    const ad = listings[cursor++];
    if (ad) { output.push({ kind: "listing", ad }); column = 1 - column; }
  };
  for (let i = 0; i < count; i++) {
    const {promo,anchor:preferred} = campaigns[i];
    const center = Math.floor(preferred * listings.length);
    const boundary = cursor + column;
    const cap = listings.length - 2 - (count - i - 1) * 4;
    const desired = Math.max(cursor + 2, center + Math.floor(random() * 3) - 1);
    const anchor = Math.min(boundary + 2 * Math.floor((cap - boundary) / 2), boundary + 2 * Math.ceil((desired - boundary) / 2));
    while (cursor < anchor) pushListing();
    if (column === 1) pushListing();
    if (cursor >= listings.length - 1) break;
    output.push({ kind: "promo", promo });
    // A half-width campaign shares a row with one organic listing. Full-width campaigns start on a clean row.
    if (promo.format !== "strip" && promo.format !== "feature") { column = 1; pushListing(); }
  }
  while (cursor < listings.length) pushListing();
  return output;
}
// V14.3: vary only organic row widths; preserve every feed entry and promo pairing.
function compactFeedWidths(entries: readonly FeedEntry[], seed: number): boolean[] {
  const triple = entries.map(() => false);
  const random = feedRandom(seed ^ 0x143ac7);
  let i = 0;
  while (i < entries.length) {
    const entry = entries[i];
    if (entry.kind === "promo") {
      // Existing half-width campaigns always share a row with the next organic item.
      const full = entry.promo.format === "strip" || entry.promo.format === "feature";
      i += !full && entries[i + 1]?.kind === "listing" ? 2 : 1;
      continue;
    }
    let end = i;
    while (end < entries.length && entries[end].kind === "listing") end++;
    while (i < end) {
      const remaining = end - i;
      // Never introduce a single-item row when a 2/3 partition is possible.
      const size = remaining === 3 ? 3 : remaining < 5 ? Math.min(2, remaining) : random() < .5 ? 2 : 3;
      if (size === 3) for (let j = 0; j < 3; j++) triple[i + j] = true;
      i += size;
    }
  }
  return triple;
}


// V12.5: best-effort anonymous, batched visibility/click events. No external SDK.
type AdMetric = {id:string;kind:"impression"|"click";district:AdContext["district"];category:AdContext["category"]};
// Local daily exposure cap. Keep only today's bounded counts, no extra visitor identifier.
const capKey="cabuci.ad.cap.v127";
let capMemory:{day:string;counts:Record<string,number>}={day:"",counts:{}};
function capDay(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10);}
function capStorageAllowed(){return navigator.doNotTrack!=="1"&&(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl!==true;}
function readCapCounts():Record<string,number>{
 const day=capDay();if(capMemory.day!==day)capMemory={day,counts:{}};
 try{if(capStorageAllowed()){const raw=localStorage.getItem(capKey);if(raw){const v=JSON.parse(raw);if(v.day===day&&v.counts&&typeof v.counts==="object")for(const [id,n] of Object.entries(v.counts).slice(0,100)){if(/^[a-zA-Z0-9-]{1,80}$/.test(id)&&typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=20)capMemory.counts[id]=Math.max(capMemory.counts[id]??0,n);}}}}catch{/* session-only fallback */}
 return {...capMemory.counts};
}
function countExposure(id:string,cap:number){if(!cap)return;readCapCounts();capMemory.counts[id]=Math.min(20,(capMemory.counts[id]??0)+1);try{if(capStorageAllowed())localStorage.setItem(capKey,JSON.stringify(capMemory));}catch{/* session only */}}

let metricQueue:AdMetric[]=[]; let metricTimer:number|undefined;
const metricSeen=new Map<string,number>();
function metricVisitor():string|null {
 try {
  if(navigator.doNotTrack==="1"||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true) return null;
  const key="cabuci.analytics.visitor.v1"; let id=localStorage.getItem(key);
  if(!id||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)){id=crypto.randomUUID();localStorage.setItem(key,id);}
  return id;
 } catch {return null;}
}
function flushMetrics(){
 if(metricTimer!==undefined){window.clearTimeout(metricTimer);metricTimer=undefined;}
 const visitor=metricVisitor(); const events=metricQueue.splice(0,12); if(!visitor){metricQueue=[];return;}
 if(events.length) void fetch("/api/cabuci-ads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"analytics_event",visitor,events}),keepalive:true,cache:"no-store"}).catch(()=>{});
 if(metricQueue.length) metricTimer=window.setTimeout(flushMetrics,100);
}
function trackAd(id:string,kind:AdMetric["kind"],context:AdContext){
 if(!id||!metricVisitor())return;
 const now=Date.now(),key=id+":"+kind,bucket=Math.floor(now/1800000);
 if(metricSeen.get(key)===bucket)return;
 metricSeen.set(key,bucket); if(metricSeen.size>250) for(const [k,b] of metricSeen) if(b!==bucket)metricSeen.delete(k);
 metricQueue.push({id,kind,...context});
 if(kind==="click"||metricQueue.length>=12)flushMetrics();else if(metricTimer===undefined)metricTimer=window.setTimeout(flushMetrics,1200);
}
function useAdVisibility<T extends HTMLElement>(id:string|undefined,enabled:boolean,context:AdContext,cap=0){
 const ref=useRef<T>(null);
 useEffect(()=>{
  const node=ref.current; if(!id||!enabled||!node||!("IntersectionObserver" in window) )return;
  let visible=false,done=false,timer:number|undefined;
  const stop=()=>{if(timer!==undefined)window.clearTimeout(timer);timer=undefined;};
  const sync=()=>{stop();if(!done&&visible&&document.visibilityState==="visible")timer=window.setTimeout(()=>{timer=undefined;if(visible&&document.visibilityState==="visible"&&node.isConnected){done=true;countExposure(id,cap);trackAd(id,"impression",context);}},1000);};
  const observer=new IntersectionObserver(entries=>{const e=entries[entries.length-1];if(!e)return;const next=e.isIntersecting&&e.intersectionRatio>=.5;if(next!==visible){visible=next;sync();}},{threshold:[0,.5,1]});
  const visibility=()=>{sync();if(document.visibilityState==="hidden")flushMetrics();};
  observer.observe(node); document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",flushMetrics);
  return()=>{stop();observer.disconnect();document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",flushMetrics);};
 },[id,enabled,context.district,context.category,cap]);
 return ref;
}
function FeedPromoCard({ promo, onActivate, context }: { promo: FeedPromo; onActivate: (target: PromoTarget) => void; context:AdContext }) {
  const visibilityRef=useAdVisibility<HTMLElement>(promo.id,true,context,promo.frequencyCap);
  // Only the known built-in feature campaigns are repurposed visually. Paid campaigns stay intact.
  if ((promo.format === "tile" || promo.format === "strip") && promo.priority === 0 && ["local-sell","local-favorites","local-radar"].includes(promo.id)) {
    const commercial = {...promo,title:"TREMCO Indonesia",description:"Industrial technology & solutions",cta:"Lihat TREMCO",mm:null,slider:undefined};
    return <HomePromoCard promo={commercial} cardRef={visibilityRef} onOpen={()=>{trackAd(promo.id,"click",context);window.open("https://www.tiktok.com/@tremco_indonesia","_blank","noopener,noreferrer");}}><FeedCreative promo={commercial} imageNode={<img src="/cabuci-commercial/tremco.svg" alt="TREMCO Indonesia — Industrial technology & solutions" className="cabuci-feed-promo-art cabuci-custom-promo-art"/>}/></HomePromoCard>;
  }

  return <HomePromoCard promo={promo} cardRef={visibilityRef} onOpen={()=>{trackAd(promo.id,"click",context);(["local-sell","local-favorites","local-radar"].includes(promo.id)?onActivate(promo.target):openCabuciDetail("feed",promo.id));}}>{<FeedCreative promo={promo} imageNode={promo.mm ? <LiveMultimedia key={promo.mm.snapshot} id={promo.id} placement="commercial_feed" config={promo.mm} context={context} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" fallback={promo.image?<img src={promo.image} alt={promo.title} className="cabuci-slider-image" loading="lazy"/>:undefined}/> : promo.slider&&(!promo.slider.demo||sample10(promo.id,promo.version9)) ? <CommercialSliderArt key={promo.slider.version} id={promo.id} sample={sample10(promo.id,promo.version9)} config={promo.slider} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" fallback={promo.image}/> : promo.image ? <Photo key={promo.image} src={promo.image} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" /> : undefined} />}</HomePromoCard>;
}

const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500";
const primary = "w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50";
const panel = "rounded-2xl bg-white p-4 shadow-sm space-y-3";
const emptyFav: string[] = [];
const emptyRadars: RadarItem[] = [];
const LOCAL_EVENT = "cabuci-local-update";

function subscribeLocal(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}
function useLocalData<T>(key: string, fallback: T, validate: (value: unknown) => value is T) {
  const raw = useSyncExternalStore(subscribeLocal, () => {
    try { return localStorage.getItem(key); } catch { return null; }
  }, () => null);
  const value = useMemo(() => {
    if (!raw) return fallback;
    try { const parsed: unknown = JSON.parse(raw); return validate(parsed) ? parsed : fallback; }
    catch { return fallback; }
  }, [raw, fallback, validate]);
  function save(next: T) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(LOCAL_EVENT));
    } catch { throw new Error("Penyimpanan lokal tidak tersedia atau penuh."); }
  }
  return [value, save] as const;
}
const isFavorites = (value: unknown): value is string[] => Array.isArray(value) && value.every((v: unknown) => typeof v === "string");
const isRecord = (value: unknown): value is ApiResult => typeof value === "object" && value !== null && !Array.isArray(value);
const isRadars = (value: unknown): value is RadarItem[] => Array.isArray(value) && value.every((v: unknown) => isRecord(v) && typeof v.id === "string" && typeof v.keyword === "string" && typeof v.district === "string");
const errorText = (error: unknown) => error instanceof Error ? error.message : "Terjadi kesalahan. Coba kembali.";
const uid = () => typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

async function api(path: string, body?: Record<string, unknown>, signal?: AbortSignal): Promise<ApiResult> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin", cache: "no-store", signal,
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok || !isRecord(data)) {
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : `Layanan ${path} belum tersedia atau gagal (HTTP ${response.status}).`);
  }
  return data;
}
async function imageData(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Gunakan JPG, PNG atau WebP maksimal 10 MB per foto.");
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Foto tidak dapat dibaca.");
    const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Pemrosesan foto tidak tersedia.");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.72);
    if (result.length > 650000) throw new Error("Foto masih terlalu besar. Pilih foto dengan resolusi lebih kecil.");
    return result;
  } finally { URL.revokeObjectURL(url); }
}
// Browser-only heuristic. The backend must also inspect ALL original photos globally.
async function photoFingerprint(src: string): Promise<string | null> {
  try {
    const img = new window.Image();
    if (/^https:\/\//i.test(src)) img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas"); canvas.width = 9; canvas.height = 8;
    const ctx = canvas.getContext("2d"); if (!ctx) return null;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 9, 8); ctx.drawImage(img, 0, 0, 9, 8);
    const pixels = ctx.getImageData(0, 0, 9, 8).data;
    const luminance = (i: number) => 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    let hash = "";
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) hash += luminance(y * 9 + x) > luminance(y * 9 + x + 1) ? "1" : "0";
    return hash;
  } catch { return null; }
}
function similarFingerprint(a: string, b: string): boolean {
  return a.length === 64 && b.length === 64 && Array.from(a).filter((bit, i) => bit !== b[i]).length <= 3;
}
async function assertUniqueUploads(incoming: string[], existing: string[]) {
  const seen = new Set(existing.map(imageKey));
  for (const src of incoming) {
    const key = imageKey(src);
    if (seen.has(key)) throw new Error("Foto kembar terdeteksi. Gunakan foto objek yang berbeda.");
    seen.add(key);
  }
  // Only decode local/embedded images; remote CORS and global matching are server responsibilities.
  const comparable = existing.filter((src) => /^(data:image\/|\/[^/])/.test(src));
  const hashes = (await Promise.all(comparable.map(photoFingerprint))).filter((v): v is string => v !== null);
  for (const src of incoming) {
    const fingerprint = await photoFingerprint(src);
    if (!fingerprint) throw new Error("Foto tidak dapat diperiksa. Pilih foto lain.");
    if (hashes.some((hash) => similarFingerprint(hash, fingerprint))) throw new Error("Foto sangat mirip dengan foto lain. Gunakan foto yang berbeda atau minta pemeriksaan admin.");
    hashes.push(fingerprint);
  }
}
// CABUCI V13.3: prebuilt public demo thumbnails; full and private photos unchanged.
function Modal({ title, onClose, children, success = false }: { title: string; onClose: () => void; children: ReactNode; success?: boolean }) {
  const dialog=useRef<HTMLElement>(null);const closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const el=dialog.current;el?.focus();
    const old=document.body.style.overflow;document.body.style.overflow="hidden";
    const handle=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeRef.current();return;}if(e.key!=="Tab"||!el)return;
      const items=Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')).filter(x=>x.getClientRects().length>0);
      if(!items.length){e.preventDefault();el.focus();return;}const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first.focus();}};
    document.addEventListener("keydown",handle,true);return()=>{document.removeEventListener("keydown",handle,true);document.body.style.overflow=old;if(previous?.isConnected)previous.focus();};},[]);
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation" onClick={onClose}>
    <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e)=>e.stopPropagation()} className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl outline-none">
      {!success&&<div className="flex items-center justify-between"><h2 className="font-extrabold">{title}</h2><button type="button" aria-label="Tutup" onClick={onClose} className={secondary}>✕</button></div>}
      {children}
    </section>
  </div>;
}

// V14.1: session-only verified foreground notifications. No server history or new data access.
type SmartNotice = {accountId:string;id:string;radar:boolean;at:number};
function CabuciNotificationBell({accountId,loading,onLogin,onMessages,onRadar,disabled}:{accountId:string|null;loading:boolean;onLogin:()=>void;onMessages:()=>void;onRadar:()=>void;disabled:boolean}) {
  const [open,setOpen]=useState(false);
  const [notices,setNotices]=useState<SmartNotice[]>([]);
  useEffect(()=>{
    if(!accountId)return;
    const receive=(event:Event)=>{
      const d=(event as CustomEvent<SmartNotice>).detail;
      if(!d||d.accountId!==accountId||!marketplaceUuid(d.id)||typeof d.radar!=="boolean"||!Number.isFinite(d.at))return;
      setNotices(old=>old.some(n=>n.id===d.id)?old:[d,...old].slice(0,30));
    };
    window.addEventListener("cabuci-verified-notice-v141",receive);
    return()=>window.removeEventListener("cabuci-verified-notice-v141",receive);
  },[accountId]);
  function go(action:()=>void){setOpen(false);action();}
  return <>
    <button type="button" className="cabuci-header-action relative" aria-label="Notifikasi" aria-haspopup="dialog" disabled={disabled} onClick={()=>setOpen(true)}><UIIcon name="bell"/>{notices.length>0&&<span aria-hidden="true" className="absolute right-0 top-0 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"/>}</button>
    {open&&<Modal title="Notifikasi" onClose={()=>setOpen(false)}>
      {loading?<p role="status" className="text-sm text-slate-500">Memuat akun…</p>:!accountId?<><p className="text-sm text-slate-600">Masuk untuk menerima pemberitahuan akun kamu.</p><button type="button" className={primary} onClick={()=>go(onLogin)}>Masuk</button></>:<>
        <p className="text-xs text-slate-500">Pemberitahuan yang diterima saat CABUCI terbuka di sesi ini.</p>
        {notices.length===0?<p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Belum ada pemberitahuan baru di sesi ini.</p>:notices.map(n=><button key={n.id} type="button" className="block w-full rounded-xl border border-slate-200 p-3 text-left" onClick={()=>{setNotices(old=>old.filter(x=>x.id!==n.id));go(n.radar?onRadar:onMessages);}}><span className="block text-sm font-bold">{n.radar?"Barang incaran ditemukan":"Pesan baru"}</span><span className="block text-xs text-slate-500">{new Date(n.at).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Jakarta"})} WIB</span></button>)}
      </>}
    </Modal>}
  </>;
}

// V13.1 — live detail and share; no seller contact details or checkout.
type LiveDetail = { id: string; title: string; description: string; price: number; district: string; category: string; photos: string[] };
function decodeLiveDetail(data: unknown, id: string): LiveDetail {
  if (!isRecord(data) || data.ok !== true || !isRecord(data.listing)) throw new Error("Invalid detail");
  const d = data.listing;
  const category = CATS.find(c => c.id === d.category && c.id !== "semua");
  const district = DISTRICT_TARGETS.find(v => v === d.district);
  if (d.id !== id || typeof d.title !== "string" || d.title.length < 3 || d.title.length > 160 ||
      typeof d.description !== "string" || d.description.length < 1 || d.description.length > 2000 ||
      typeof d.price_idr !== "number" || !Number.isSafeInteger(d.price_idr) || d.price_idr < 1 || d.price_idr > 999999999999999 ||
      !category || !district || !Array.isArray(d.photos) || d.photos.length < 1 || d.photos.length > 5) throw new Error("Invalid detail");
  const photos: string[] = []; let previous = 0;
  for (const photo of d.photos) {
    if (!isRecord(photo) || typeof photo.position !== "number" || !Number.isInteger(photo.position) || photo.position <= previous || photo.position > 5 || (!photos.length && photo.position !== 1)) throw new Error("Invalid photo");
    const path = "/api/cabuci-marketplace-photo?listing_id=" + id + "&position=" + photo.position;
    if (photo.image_url !== path) throw new Error("Invalid photo URL");
    photos.push(path); previous = photo.position;
  }
  return {id, title:d.title, description:d.description, price:d.price_idr, district:DISTRICT_LABELS[district], category:category.label, photos};
}
function LiveDetailModal({id, favorite, onFavorite, onClose, onChat}: {id:string; favorite:boolean; onFavorite:()=>void; onClose:()=>void; onChat:(detail:LiveDetail)=>void}) {
  const [attempt,setAttempt] = useState(0);
  const [detail,setDetail] = useState<LiveDetail|null>(null);
  const [status,setStatus] = useState<"loading"|"ready"|"missing"|"error">("loading");
  const [index,setIndex] = useState(0);
  const [link,setLink] = useState("");
  const [shareNote,setShareNote] = useState("");
  useEffect(() => {
    if (!marketplaceUuid(id)) {setStatus("missing");return;}
    const c = new AbortController(); let active = true;
    const timer = window.setTimeout(()=>c.abort(), 18000);
    setStatus("loading"); setDetail(null); setIndex(0); setLink(""); setShareNote("");
    void (async()=>{
      try {
        const response = await fetch("/api/cabuci-marketplace-detail?listing_id="+encodeURIComponent(id), {cache:"no-store",credentials:"same-origin",signal:c.signal});
        if (!active) return;
        if (response.status === 404) {setStatus("missing");return;}
        if (!response.ok) throw new Error("Unavailable");
        const d = decodeLiveDetail(await response.json(),id);
        if (!active) return;
        if (c.signal.aborted) throw new Error("Timeout");
        setDetail(d);setStatus("ready");
      } catch {if(active)setStatus("error");}
      finally {window.clearTimeout(timer);}
    })();
    return ()=>{active=false;window.clearTimeout(timer);c.abort();};
  },[id,attempt]);
  const viaBusiness8=typeof window!=="undefined" && new URLSearchParams(window.location.search).get("via")==="business";
  function shareUrl() {const url = new URL("/",window.location.origin);url.searchParams.set("listing",id);return url.href;}
  async function copyLink() {
    const url = shareUrl();setLink(url);
    try {await navigator.clipboard.writeText(url);setShareNote("Link disalin.");}
    catch {setShareNote("Pilih dan salin link di bawah.");}
  }
  async function shareListing() {
    if (!detail) return;
    if (typeof navigator.share !== "function") {await copyLink();return;}
    try {await navigator.share({title:(STAGING_TEST_IDS.has(id)?"Referensi · ":"")+detail.title,text:fmtRp(detail.price)+" · "+detail.district,url:shareUrl()});}
    catch (error) {if (!(error instanceof Error && error.name === "AbortError")) await copyLink();}
  }
  return <Modal title="Detail iklan" onClose={onClose}>
    {status === "loading" && <p role="status" className="py-10 text-center text-sm text-slate-500">Memuat detail barang…</p>}
    {status === "missing" && <><p role="status" className="py-6 text-center text-sm text-slate-600">Barang tidak tersedia.</p><button type="button" className={primary} onClick={onClose}>Kembali</button></>}
    {status === "error" && <><p role="alert" className="py-6 text-center text-sm text-slate-600">Detail belum dapat dimuat.</p><button type="button" className={primary} onClick={()=>setAttempt(n=>n+1)}>Coba lagi</button></>}
    {status === "ready" && detail && <>
      <div className="relative overflow-hidden rounded-2xl bg-slate-100">
        <Photo key={detail.photos[index]} src={detail.photos[index]} alt={detail.title+" — foto "+(index+1)} className="aspect-[4/3] w-full object-contain" />
        <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{index+1}/{detail.photos.length}</span>
      </div>
      {detail.photos.length>1 && <div className="grid grid-cols-5 gap-2">{detail.photos.map((src,i)=><button type="button" key={src} aria-label={`Lihat foto ${i+1}`} aria-pressed={i===index} onClick={()=>setIndex(i)} className={`overflow-hidden rounded-lg border-2 ${i===index?"border-blue-600":"border-transparent"}`}><Photo src={src} alt={`Foto ${i+1}`} className="aspect-square w-full object-cover"/></button>)}</div>}
      <div className="space-y-1"><p className="text-2xl font-extrabold text-blue-700">{fmtRp(detail.price)}</p><h3 className="break-words text-lg font-bold">{detail.title}</h3><p className="text-xs text-slate-500">{detail.district} · {detail.category}</p></div>
      <SellerCard key={id} listing={id}/>
      {STAGING_TEST_IDS.has(id) && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Katalog referensi. Barang tidak untuk dijual.</p>}
      <section className="space-y-2 border-t border-slate-200 pt-3"><h4 className="font-bold text-sm">Deskripsi barang</h4><p className="whitespace-pre-wrap break-words text-sm text-slate-700">{detail.description}</p></section>
      <div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} aria-pressed={favorite} onClick={onFavorite}>{favorite?"Hapus favorit":"Simpan favorit"}</button>{!viaBusiness8 && <button type="button" className={secondary} onClick={()=>void copyLink()}>Salin link</button>}</div>
      <button type="button" className={primary} onClick={()=>onChat(detail)}>Chat penjual</button>
      {!viaBusiness8 && <button type="button" className={secondary} onClick={()=>void shareListing()}>Bagikan iklan</button>}
      {shareNote && <p role="status" className="text-xs text-slate-600">{shareNote}</p>}
      {link && <input readOnly aria-label="Link iklan" value={link} onFocus={e=>e.currentTarget.select()} className={field}/>}
    </>}
  </Modal>;
}

type Account = { id: string; email: string; profile_registered: boolean };
type Result = { ok?: boolean; account?: Account; remote_logout_confirmed?: boolean };
function validAccount(a: unknown): a is Account {
  if (!a || typeof a !== "object") return false;
  const x = a as Partial<Account>;
  return typeof x.id === "string" && typeof x.email === "string" && typeof x.profile_registered === "boolean";
}
const QRIS_SESSION_EVENT = "cabuci-qris-session-change-v1";
const QRIS_SESSION_KEY = "cabuci:qris:session-change:v1";

function signalQrisSessionChange(){
  try{
    window.localStorage.setItem(
      QRIS_SESSION_KEY,
      String(Date.now())+":"+Math.random().toString(36).slice(2)
    );
  }catch{/* Storage may be unavailable. */}

  window.dispatchEvent(new Event(QRIS_SESSION_EVENT));
}

async function accountRequest(body: Record<string, string>, signal?: AbortSignal) {
  const changingSession =
    body.action==="verify_otp"||body.action==="logout";

  if(changingSession)signalQrisSessionChange();
  const r = await fetch("/api/cabuci-account-auth", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", cache: "no-store", body: JSON.stringify(body), signal });
  const data: Result = await r.json().catch(() => ({}));

  if(changingSession)signalQrisSessionChange();
  if(r.ok&&data.ok===true&&(body.action==="verify_otp"||body.action==="logout")){
    try{
      (window as Window & {CabuciAndroid?:{postMessage:(s:string)=>void}}).CabuciAndroid?.postMessage("persist-session");
    }catch{/* Older WebViews persist cookies independently. */}
  }
  return { status: r.status, ok: r.ok && data.ok === true, data };
}
function remaining(until: number) { return Math.max(0, Math.ceil((until - Date.now()) / 1000)); }
function formatTime(seconds: number) { return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`; }



// V13.1 STEP 05E.1: actual inbox metadata only. No fake messages or direct database access.
// CABUCI_SMART_INBOX_V136
type ChatInboxRow = { peer_avatar?:string|null; peer_name?:string|null; thread_id:string; listing_id:string; my_role:'buyer'|'seller'; updated_at:string; blocked:boolean; unread_count:number; title?:string|null; price_idr?:number|null; last_message?:string|null };
type ChatInboxCursor = { before_at:string; before_id:string };
const chatUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function validChatInboxRow(v:unknown):v is ChatInboxRow {
  if(!v||typeof v!=='object')return false;
  const x=v as Partial<ChatInboxRow>;
  return chatUuid(x.thread_id)&&chatUuid(x.listing_id)&&(x.my_role==='buyer'||x.my_role==='seller')&&typeof x.updated_at==='string'&&Number.isFinite(Date.parse(x.updated_at))&&typeof x.blocked==='boolean'&&typeof x.unread_count==='number'&&Number.isSafeInteger(x.unread_count)&&x.unread_count>=0;
}

// STEP 05E.3A — actual conversation UI, backed only by authorized chat RPCs.
const CHAT_POLICY_VERSION = 'CABUCI_CHAT_SAFETY_1';
const CHAT_PRIVACY_VERSION = 'CABUCI_CHAT_PRIVACY_1';
function ChatPrivacyText(){return <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700"><h3 className="text-sm font-bold text-slate-900">Privasi percakapan</h3><p>Pesan disimpan di server CABUCI untuk menyediakan riwayat percakapan. Pesan diperiksa untuk mencegah penyalahgunaan dan dapat ditinjau oleh petugas berwenang ketika dilaporkan.</p><p>Isi percakapan privat tidak digunakan untuk memilih iklan. CABUCI bukan layanan pembayaran.</p><p>Pilih Setuju & lanjutkan jika Anda menyetujui ketentuan chat ini. Persetujuan dicatat satu kali per akun untuk versi ini.</p></div>;}
// CABUCI_REPLY_V136
type ChatMessageRow = {message_no:number;is_mine:boolean;body:string;created_at:string;reply_to_no?:number|null;reply_preview?:string|null;photo_id?:string|null;voice_id?:string|null;voice_duration_ms?:number|null};
type ChatAck = {ack_id:string;expires_at:string};
// CABUCI_SMART_CHAT_V134: use only a server-created thread, bound to the authenticated account.
type ChatThreadRef = Pick<ChatInboxRow,'peer_avatar'|'peer_name'|'thread_id'|'listing_id'|'my_role'>;
type ChatListingContext = Pick<LiveDetail,'id'|'title'|'price'|'district'|'category'>;
type OpenedListingChat = {accountId:string;thread:ChatThreadRef;ack:ChatAck;listing:ChatListingContext};
function validChatMessage(v:unknown):v is ChatMessageRow {
  if(!v||typeof v!=='object')return false;
  const m=v as Partial<ChatMessageRow>;
  return typeof m.message_no==='number'&&Number.isSafeInteger(m.message_no)&&m.message_no>0&&typeof m.is_mine==='boolean'&&typeof m.body==='string'&&m.body.length<=4000&&typeof m.created_at==='string'&&Number.isFinite(Date.parse(m.created_at))&&(m.reply_to_no===undefined||m.reply_to_no===null||(typeof m.reply_to_no==='number'&&Number.isSafeInteger(m.reply_to_no)&&m.reply_to_no>0&&m.reply_to_no<m.message_no&&typeof m.reply_preview==='string'&&m.reply_preview.length<=160))&&(m.photo_id==null||chatUuid(m.photo_id))&&(m.voice_id==null||(chatUuid(m.voice_id)&&typeof m.voice_duration_ms==='number'&&Number.isSafeInteger(m.voice_duration_ms)&&m.voice_duration_ms>=1&&m.voice_duration_ms<=60000));
}
async function chatAction(body:Record<string,unknown>,signal:AbortSignal){
  if(window.location.origin!==ACCOUNT_ORIGIN)throw new Error('origin');
  const r=await fetch('/api/cabuci-chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal});
  const data=await r.json().catch(()=>null);
  return {status:r.status,ok:r.ok&&data?.ok===true,data};
}
function mergeChatMessages(old:ChatMessageRow[],incoming:ChatMessageRow[]){
  const byNo=new Map<number,ChatMessageRow>();for(const m of [...old,...incoming])byNo.set(m.message_no,m);
  return [...byNo.values()].sort((a,b)=>a.message_no-b.message_no);
}
// CABUCI_RICH_CHAT_V135 — local artwork and category-specific, user-selected text only.
// CABUCI_SPONSOR_LIVE_V135: clearly labeled card, independent of chat transport.
type RichChatSponsor = {id:string;title:string;description:string;cta:string;target:Category;image:string;presentation_id:string;expires_at:string;proof:string};
function RichChatSponsorSlot({threadId,ack,onTarget}:{threadId:string;ack:ChatAck;onTarget:(target:Category)=>void}){
 const [ad,setAd]=useState<RichChatSponsor|null>(null),[hidden,setHidden]=useState(false),[viewed,setViewed]=useState(false),[busy,setBusy]=useState(false);
 const card=useRef<HTMLElement>(null),live=useRef(false),clicked=useRef(false),eventAbort=useRef<AbortController|null>(null);
 const ackRef=useRef(ack);ackRef.current=ack;
 useEffect(()=>{live.current=true;return()=>{live.current=false;eventAbort.current?.abort();};},[]);
 useEffect(()=>{
  let stopped=false,started=false;const c=new AbortController();setAd(null);setViewed(false);clicked.current=false;setBusy(false);
  const load=async()=>{if(started||stopped||document.visibilityState!=='visible')return;started=true;
   try{const r=await chatAction({action:'sponsor_issue',thread_id:threadId,ack_id:ackRef.current.ack_id},c.signal);const x=r.data?.sponsor;
    if(!stopped&&r.ok&&x&&chatUuid(x.presentation_id)&&typeof x.proof==='string'&&/^[a-f0-9]{64}$/.test(x.proof)&&typeof x.expires_at==='string'&&Date.parse(x.expires_at)>Date.now()&&typeof x.title==='string'&&typeof x.description==='string'&&typeof x.cta==='string'&&['semua','properti','otomotif','elektronik','perkakas','lainnya'].includes(x.target)&&typeof x.image==='string'&&(!x.image||x.image.startsWith('/api/cabuci-ads?image=')))setAd(x as RichChatSponsor);
   }catch{/* ads never block chat */}
  };
  void load();document.addEventListener('visibilitychange',load);
  return()=>{stopped=true;c.abort();document.removeEventListener('visibilitychange',load);};
 },[threadId,ack.ack_id]);
 useEffect(()=>{
  if(!ad||hidden||!card.current)return;
  const el=card.current,c=new AbortController();let stopped=false,ratio=0,timer=0,attempted=false;
  const clear=()=>{window.clearTimeout(timer);timer=0;};
  const schedule=()=>{clear();if(stopped||attempted||ratio<0.5||document.visibilityState!=='visible')return;
   timer=window.setTimeout(async()=>{if(stopped||attempted||ratio<0.5||document.visibilityState!=='visible'||Date.parse(ad.expires_at)<=Date.now())return;attempted=true;
    try{const r=await chatAction({action:'sponsor_event',thread_id:threadId,ack_id:ackRef.current.ack_id,presentation_id:ad.presentation_id,proof:ad.proof,kind:'impression'},c.signal);if(!stopped){if(r.ok&&(r.data?.counted===true||r.data?.reason==='duplicate'))setViewed(true);else setAd(null);}}catch{if(!stopped)setAd(null);}
   },1050);
  };
  const expiry=window.setTimeout(()=>setAd(null),Math.max(0,Date.parse(ad.expires_at)-Date.now()));
  if(typeof IntersectionObserver==='undefined'){setAd(null);return()=>window.clearTimeout(expiry);}
  const observer=new IntersectionObserver(entries=>{ratio=entries[0]?.intersectionRatio??0;schedule();},{threshold:[0,0.5,1]});observer.observe(el);document.addEventListener('visibilitychange',schedule);
  return()=>{stopped=true;clear();window.clearTimeout(expiry);observer.disconnect();c.abort();document.removeEventListener('visibilitychange',schedule);};
 },[ad,hidden,threadId]);
 async function open(){if(!ad||!viewed||busy||clicked.current||Date.parse(ad.expires_at)<=Date.now())return;clicked.current=true;setBusy(true);const c=new AbortController();eventAbort.current=c;
  try{const r=await chatAction({action:'sponsor_event',thread_id:threadId,ack_id:ackRef.current.ack_id,presentation_id:ad.presentation_id,proof:ad.proof,kind:'click'},c.signal);
   if(live.current&&!c.signal.aborted&&r.ok&&(r.data?.counted===true||r.data?.reason==='duplicate'))onTarget(ad.target);else if(live.current)setAd(null);
  }catch{if(live.current)setAd(null);}finally{if(live.current)setBusy(false);clicked.current=false;}
 }
 if(!ad||hidden)return null;
 return <aside ref={card} className="rounded-2xl border border-violet-200 bg-white/95 p-3 shadow-sm" aria-label="Iklan sponsor"><div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-extrabold text-violet-700">Sponsor terkait · Iklan</span><button type="button" aria-label="Sembunyikan sponsor" className="h-8 w-8 rounded-full text-slate-600" onClick={()=>setHidden(true)}>×</button></div><div className="flex items-start gap-3">{ad.image&&<Photo key={ad.image} src={ad.image} alt={ad.title} className="h-16 w-16 shrink-0 rounded-lg object-cover"/>}<div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-slate-900">{ad.title}</p><p className="mt-1 break-words text-xs text-slate-600">{ad.description}</p></div></div><button type="button" disabled={!viewed||busy} className="mt-2 min-h-11 w-full rounded-lg bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 disabled:opacity-50" onClick={()=>void open()}>{ad.cta}</button></aside>;
}
function richChatQuestions(role:'buyer'|'seller',category?:string):string[]{
  if(role==='seller')return ['Barang masih tersedia.','Silakan tanyakan kondisi barang.','Harga masih bisa dibicarakan.'];
  const key=(category??'').toLowerCase();
  const special=key==='otomotif'?'Bagaimana riwayat perawatannya?':key==='properti'?'Bagaimana kondisi dan akses propertinya?':key==='elektronik'?'Apakah semua fungsi masih normal?':key==='perkakas'?'Apakah perkakas masih berfungsi baik?':'Bagaimana kondisi barang?';
  return ['Apakah barang masih tersedia?',special,'Apakah harga bisa nego?','Bisa kirim foto detail barang?'];
}
// CABUCI_CHAT_PHOTO_V137: explicit view, no public URLs, no eager media requests.
function CabuciPrivateChatPhoto({thread,ack,photo}:{thread:string;ack:string;photo:string}){
  const [src,setSrc]=useState('');const [error,setError]=useState(false);const [loading,setLoading]=useState(false);
  const ctl=useRef<AbortController|null>(null);const blob=useRef('');
  useEffect(()=>()=>{ctl.current?.abort();ctl.current=null;if(blob.current)URL.revokeObjectURL(blob.current);},[]);
  async function view(){if(ctl.current||src)return;const controller=new AbortController();ctl.current=controller;setLoading(true);setError(false);
    try{const r=await fetch('/api/cabuci-chat-photo',{method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'x-cabuci-action':'view','x-cabuci-thread-id':thread,'x-cabuci-ack-id':ack,'x-cabuci-photo-id':photo}});if(!r.ok||r.headers.get('content-type')!=='image/jpeg')throw new Error('photo');const b=await r.blob();if(b.size<1||b.size>1048576)throw new Error('photo');if(controller.signal.aborted)return;blob.current=URL.createObjectURL(b);setSrc(blob.current);}catch{if(!controller.signal.aborted)setError(true);}finally{if(ctl.current===controller){ctl.current=null;setLoading(false);}}
  }
  return src?<Image unoptimized src={src} alt="Foto dalam percakapan" width={320} height={240} className="h-auto max-h-[300px] w-auto max-w-full rounded-lg object-contain"/>:<button type="button" disabled={loading} onClick={()=>void view()} className="rounded-lg border border-current px-3 py-2 text-sm font-semibold disabled:opacity-50">{loading?'Memuat foto…':error?'Coba muat foto lagi':'Lihat foto'}</button>;
}
// CABUCI_CHAT_VOICE_V137: user-initiated recording, explicit send and playback.
function CabuciVoiceRecorder({disabled,onRecorded,onError}:{disabled:boolean;onRecorded:(blob:Blob)=>void;onError:(message:string)=>void}){
  const [stage,setStage]=useState<'idle'|'permission'|'recording'>('idle');const [seconds,setSeconds]=useState(0);
  const recorder=useRef<MediaRecorder|null>(null);const stream=useRef<MediaStream|null>(null);const timer=useRef<ReturnType<typeof setInterval>|null>(null);const stopTimer=useRef<ReturnType<typeof setTimeout>|null>(null);const generation=useRef(0);
  function release(){if(timer.current)clearInterval(timer.current);if(stopTimer.current)clearTimeout(stopTimer.current);timer.current=null;stopTimer.current=null;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;}
  function cancel(){generation.current++;const r=recorder.current;if(r&&r.state!=='inactive'){r.ondataavailable=null;r.onstop=null;r.onerror=null;r.stop();}release();setStage('idle');setSeconds(0);}
  useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible')cancel();};document.addEventListener('visibilitychange',hidden);return()=>{document.removeEventListener('visibilitychange',hidden);generation.current++;const r=recorder.current;if(r&&r.state!=='inactive'){r.ondataavailable=null;r.onstop=null;r.onerror=null;r.stop();}release();};},[]);
  async function start(){
    if(disabled||stage!=='idle')return;
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){onError('Perekaman suara tidak didukung pada perangkat ini.');return;}
    const mime=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime){onError('Format perekaman tidak didukung.');return;}
    const token=++generation.current;setStage('permission');setSeconds(0);
    try{const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});if(token!==generation.current){media.getTracks().forEach(t=>t.stop());return;}stream.current=media;
      const r=new MediaRecorder(media,{mimeType:mime,audioBitsPerSecond:32000});recorder.current=r;const chunks:Blob[]=[];let size=0;let exceeded=false;const started=Date.now();
      r.ondataavailable=e=>{if(token!==generation.current||!e.data.size)return;size+=e.data.size;if(size>1048576){exceeded=true;cancel();onError('Ukuran pesan suara maksimal 1 MB.');return;}chunks.push(e.data);};
      r.onerror=()=>{if(token===generation.current){cancel();onError('Rekaman suara gagal. Coba lagi.');}};
      r.onstop=()=>{if(token!==generation.current)return;const type=(r.mimeType||mime).split(';')[0];release();setStage('idle');setSeconds(0);if(exceeded||!size||!['audio/webm','audio/ogg','audio/mp4'].includes(type)){onError('Rekaman belum tersedia.');return;}onRecorded(new Blob(chunks,{type}));};
      r.start(250);setStage('recording');timer.current=setInterval(()=>setSeconds(Math.min(59,Math.floor((Date.now()-started)/1000))),250);stopTimer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},58000);
    }catch{if(token===generation.current){release();setStage('idle');onError('Izinkan mikrofon untuk merekam pesan suara.');}}
  }
  if(stage==='permission')return <button type="button" onClick={cancel} className="rounded-lg px-2 py-2 text-xs font-medium text-cyan-700">Batal izin</button>;
  if(stage==='recording')return <div className="flex shrink-0 items-center gap-1 rounded-xl bg-red-50 px-2 py-1"><span role="status" className="text-xs font-bold text-red-700">{seconds}s</span><button type="button" aria-label="Hentikan rekaman" onClick={()=>{if(recorder.current?.state==='recording')recorder.current.stop();}} className="rounded-lg px-2 py-2 text-xs font-bold text-red-700">Stop</button><button type="button" onClick={cancel} className="px-1 text-xs text-slate-600">Batal</button></div>;
  return <button type="button" disabled={disabled} aria-label="Rekam pesan suara" onClick={()=>void start()} className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-cyan-700 disabled:opacity-40"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-3 0h6"/></svg></button>;
}
function CabuciPrivateChatVoice({thread,ack,voice,duration}:{thread:string;ack:string;voice:string;duration:number}){
  const [src,setSrc]=useState('');const [error,setError]=useState(false);const [loading,setLoading]=useState(false);const ctl=useRef<AbortController|null>(null);const blob=useRef('');
  useEffect(()=>()=>{ctl.current?.abort();ctl.current=null;if(blob.current)URL.revokeObjectURL(blob.current);},[]);
  async function load(){if(ctl.current||src)return;const controller=new AbortController();ctl.current=controller;setLoading(true);setError(false);try{const r=await fetch('/api/cabuci-chat-voice',{method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'x-cabuci-action':'view','x-cabuci-thread-id':thread,'x-cabuci-ack-id':ack,'x-cabuci-voice-id':voice}});if(!r.ok||r.headers.get('content-type')!=='audio/mp4')throw new Error('voice');const b=await r.blob();if(b.size<1||b.size>1048576)throw new Error('voice');if(controller.signal.aborted)return;blob.current=URL.createObjectURL(b);setSrc(blob.current);}catch{if(!controller.signal.aborted)setError(true);}finally{if(ctl.current===controller){ctl.current=null;setLoading(false);}}}
  return src?<audio controls preload="none" src={src} aria-label="Pesan suara" className="h-12 w-full max-w-[220px]"/>:<button type="button" disabled={loading} onClick={()=>void load()} className="rounded-lg border border-current px-3 py-2 text-sm font-semibold disabled:opacity-50">{loading?'Memuat audio…':error?'Coba muat lagi':`▶ Pesan suara · ${Math.ceil(duration/1000)}s`}</button>;
}
function ChatConversation({thread,accountId,onBack,onExpired,initialAck,listing,onSponsorTarget}:{thread:ChatThreadRef;accountId:string;onBack:()=>void;onExpired:()=>void;initialAck?:ChatAck;listing?:ChatListingContext;onSponsorTarget:(target:Category)=>void}){
  const [ack,setAck]=useState<ChatAck|null>(initialAck??null);
  const [needsConsent,setNeedsConsent]=useState(false);
  const composer=useRef<HTMLTextAreaElement>(null);
  // CABUCI_CHAT_FULLSCREEN_V134: a dedicated viewport, without changing marketplace layout.
  const chatScreen=useRef<HTMLElement>(null);
  const backRef=useRef(onBack);backRef.current=onBack;
  const [viewportBox,setViewportBox]=useState<{top:number;left:number;width:number;height:number}|null>(null);
  const [fetchedListing,setFetchedListing]=useState<ChatListingContext|null>(null);
  const [messages,setMessages]=useState<ChatMessageRow[]>([]);
  const [older,setOlder]=useState<number|null>(null);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [privacyWarning,setPrivacyWarning]=useState(false);
  const [draft,setDraft]=useState('');
  const [replyTarget,setReplyTarget]=useState<ChatMessageRow|null>(null);
  const [photoDraft,setPhotoDraft]=useState<{file:File;id:string;client:string}|null>(null);
  const photoInput=useRef<HTMLInputElement>(null);
  const [voiceDraft,setVoiceDraft]=useState<{blob:Blob;id:string;client:string}|null>(null);
  const [richOffer,setRichOffer]=useState(false);
  const [richOfferValue,setRichOfferValue]=useState('');
  const [closed,setClosed]=useState(false);
  useEffect(()=>{const el=composer.current;if(el){el.style.height='auto';el.style.overflowY='hidden';const h=el.scrollHeight+2;el.style.height=Math.min(Math.max(h,44),120)+'px';el.style.overflowY=h>120?'auto':'hidden';}},[draft,ready,busy]);
  useEffect(()=>{
    const root=document.documentElement,old=root.style.overflow;
    root.style.overflow='hidden';
    const vp=window.visualViewport;
    let frame=0,followFrame=0;
    const update=()=>{
      window.cancelAnimationFrame(frame);window.cancelAnimationFrame(followFrame);
      frame=window.requestAnimationFrame(()=>{
        const box=scroller.current;
        const nearEnd=!!box&&box.scrollHeight-box.scrollTop-box.clientHeight<100;
        const next={top:vp?.offsetTop??0,left:vp?.offsetLeft??0,width:vp?.width??window.innerWidth,height:vp?.height??window.innerHeight};
        setViewportBox(old=>old&&old.top===next.top&&old.left===next.left&&old.width===next.width&&old.height===next.height?old:next);
        if(nearEnd)followFrame=window.requestAnimationFrame(()=>{const el=scroller.current;if(el)el.scrollTop=el.scrollHeight;});
      });
    };
    const keys=(e:KeyboardEvent)=>{
      const screen=chatScreen.current;
      if(!screen||screen.querySelector('[role="dialog"]'))return;
      if(e.key==='Escape'){e.preventDefault();backRef.current();return;}
      if(e.key!=='Tab')return;
      const items=Array.from(screen.querySelectorAll<HTMLElement>('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),a[href],summary,[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
      if(!items.length)return;
      const first=items[0],last=items[items.length-1],active=document.activeElement as HTMLElement|null;
      if(e.shiftKey&&(!active||!items.includes(active)||active===first)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(!active||!items.includes(active)||active===last)){e.preventDefault();first.focus();}
    };
    update();vp?.addEventListener('resize',update);vp?.addEventListener('scroll',update);window.addEventListener('resize',update);document.addEventListener('keydown',keys);
    return()=>{window.cancelAnimationFrame(frame);window.cancelAnimationFrame(followFrame);vp?.removeEventListener('resize',update);vp?.removeEventListener('scroll',update);window.removeEventListener('resize',update);document.removeEventListener('keydown',keys);root.style.overflow=old;};
  },[]);
  useEffect(()=>{
    // Existing public listing endpoint only. Do not expose private draft media or hidden listings.
    setFetchedListing(null);
    if(!ack||closed||listing?.id===thread.listing_id||!chatUuid(thread.listing_id))return;
    const controller=new AbortController();const id=thread.listing_id;
    const timer=window.setTimeout(()=>controller.abort(),12000);
    void (async()=>{try{const r=await fetch('/api/cabuci-marketplace-detail?listing_id='+encodeURIComponent(id),{credentials:'same-origin',cache:'no-store',signal:controller.signal});if(!r.ok)return;const d=decodeLiveDetail(await r.json(),id);if(!controller.signal.aborted)setFetchedListing({id:d.id,title:d.title,price:d.price,district:d.district,category:d.category});}catch{/* Closed/hidden/offline: no product information required to continue an authorized chat. */}finally{window.clearTimeout(timer);}})();
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[ack,closed,listing?.id,thread.listing_id]);
  const [block,setBlock]=useState<{blocked:boolean;blocked_by_me:boolean}|null>(null);
  const [moderation,setModeration]=useState<'menu'|'report'|'block'|'unblock'|'reported'|null>(null);
  const [reason,setReason]=useState('');
  const [reportNo,setReportNo]=useState<number|null>(null);
  const [moderationError,setModerationError]=useState('');
  const readThrough=useRef(0);
  // CABUCI_CHAT_SYNC_V134 — server-backed read receipts and foreground-only adaptive sync.
  const [peerRead,setPeerRead]=useState(0);
  const lastChatActivity=useRef(Date.now());
  const sonicPrimed=useRef(false);
  useCabuciOpenThread(accountId,thread.thread_id);
  // CABUCI_TYPING_V136: send only an ephemeral boolean via existing chat read.
  const typingUntil=useRef(0);
  const [peerTypingUntil,setPeerTypingUntil]=useState(0);
  useEffect(()=>{typingUntil.current=draft.trim()?Date.now()+8000:0;if(draft.trim())lastChatActivity.current=Date.now();},[draft]);
  useEffect(()=>{if(!peerTypingUntil)return;const timer=window.setTimeout(()=>setPeerTypingUntil(0),Math.max(0,peerTypingUntil-Date.now()));return()=>window.clearTimeout(timer);},[peerTypingUntil]);
  const reasons=[['fraud','Indikasi penipuan'],['personal_data','Penyalahgunaan data pribadi'],['spam','Spam'],['harassment','Pelecehan'],['prohibited_content','Konten terlarang'],['other','Lainnya']];
  const pending=useRef<{body:string;id:string;replyNo:number|null}|null>(null);
  const newest=useRef(0);
  const request=useRef<AbortController|null>(null);
  const alive=useRef(false);
  const expiredRef=useRef(onExpired);expiredRef.current=onExpired;
  const bottom=useRef<HTMLDivElement>(null);
  const scroller=useRef<HTMLDivElement>(null);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;request.current?.abort();request.current=null;pending.current=null;};},[]);
  function closeAccess(message:string){sonicPrimed.current=false;setVoiceDraft(null);setPhotoDraft(null);setReplyTarget(null);typingUntil.current=0;setPeerTypingUntil(0);setPeerRead(0);newest.current=0;setMessages([]);setReady(false);setOlder(null);setAck(null);setDraft('');pending.current=null;setPrivacyWarning(false);setModeration(null);setBlock(null);setError(message);setClosed(true);}
  function deny(status:number){
    if(status===401){closeAccess('');expiredRef.current();return true;}
    if(status===403){closeAccess('Percakapan tidak dapat dibuka. Silakan kembali ke Pesan.');return true;}
    return false;
  }
  async function run(task:(signal:AbortSignal)=>Promise<void>,quiet=false){
    if(request.current||!alive.current)return;
    const c=new AbortController();request.current=c;
    const timeout=window.setTimeout(()=>c.abort(),20000);
    setBusy(true);
    try{await task(c.signal);}catch{if(alive.current){if(!quiet)setError('Koneksi terputus. Silakan coba lagi.');}}
    finally{window.clearTimeout(timeout);if(request.current===c){request.current=null;if(alive.current)setBusy(false);}}
  }
  const [peerAvatar,setPeerAvatar]=useState(thread.peer_avatar);
  const [peer,setPeer]=useState(thread.peer_name||"");
  const nameDue=useRef(0);
  function validBlock(d:any){return d?.ok===true&&d.thread_id===thread.thread_id&&typeof d.blocked==='boolean'&&typeof d.blocked_by_me==='boolean'&&(!d.blocked_by_me||d.blocked);}
  async function refreshBlock(signal:AbortSignal){
    try{
      const r=await chatAction({action:'block_state',thread_id:thread.thread_id,...(Date.now()>=nameDue.current?{include_name:true}:{})},signal);
      if(signal.aborted||!alive.current)return null;
      if(deny(r.status))return null;
      if(!r.ok||!validBlock(r.data))throw new Error('block state');
      if(r.data.blocked){setPeer("");setPeerAvatar(null);nameDue.current=0;}
      else if("peer_name" in r.data){
        if(typeof r.data.peer_name==="string"){
          setPeer(r.data.peer_name);setPeerAvatar(r.data.peer_avatar??null);
        }
        nameDue.current=Date.now()+(r.data.peer_name?60000:15000);
      }
      const next={blocked:r.data.blocked as boolean,blocked_by_me:r.data.blocked_by_me as boolean};setBlock(next);return next;
    }catch(e){if(alive.current&&!signal.aborted)setBlock(null);throw e;}
  }
  function closeModeration(){if(!request.current){setModeration(null);setModerationError('');}}
  function startReport(no:number|null){setError('');setReportNo(no);setReason('');setModerationError('');setModeration('report');}
  function submitModeration(){
    if(request.current||closed||!ack||!moderation)return;
    const action=moderation;
    if(action==='report'&&!reasons.some(x=>x[0]===reason))return;
    if(action==='block'&&(!block||block.blocked_by_me))return;
    if(action==='unblock'&&!block?.blocked_by_me)return;
    if(!['report','block','unblock'].includes(action))return;
    setModerationError('');
    void run(async signal=>{
      const session=await accountRequest({action:'session'},signal);
      if(signal.aborted||!alive.current)return;
      if(!session.ok||!validAccount(session.data.account)||session.data.account.id!==accountId){if(session.status===401||(session.ok&&validAccount(session.data.account)&&session.data.account.id!==accountId)){closeAccess('');expiredRef.current();}else setModerationError('Akun belum dapat diverifikasi. Coba lagi.');return;}
      const r=await chatAction(action==='report'?{action:'report',thread_id:thread.thread_id,reason_code:reason,...(reportNo===null?{}:{message_no:reportNo})}:{action:'set_block',thread_id:thread.thread_id,blocked:action==='block'},signal);
      if(signal.aborted||!alive.current)return;
      if(deny(r.status))return;
      if(!r.ok){setModerationError(r.status===429?'Terlalu banyak permintaan. Coba lagi nanti.':'Tindakan belum berhasil. Silakan coba lagi.');return;}
      if(action==='report'){
        if(!chatUuid(r.data?.report_id)||typeof r.data.duplicate!=='boolean')throw new Error('report');
        setModeration('reported');
      }else{
        if(!validBlock(r.data)||r.data.blocked_by_me!==(action==='block'))throw new Error('block');
        setBlock({blocked:r.data.blocked,blocked_by_me:r.data.blocked_by_me});setModeration(null);
      }
    });
  }
  async function readPage(a:ChatAck,signal:AbortSignal,before?:number){
    if(Date.parse(a.expires_at)<=Date.now()){if(!signal.aborted)closeAccess('Silakan buka kembali percakapan untuk melanjutkan.');return;}
    if(before===undefined&&!(await refreshBlock(signal)))return;
    const r=await chatAction({action:'read',thread_id:thread.thread_id,ack_id:a.ack_id,limit:30,...(before===undefined?{typing:document.visibilityState==='visible'&&Date.now()<typingUntil.current}:{before_no:before})},signal);
    if(signal.aborted||!alive.current)return;
    if(deny(r.status))return;
    const d=r.data;
    if(!r.ok||d.thread_id!==thread.thread_id||!Array.isArray(d.messages)||d.messages.length>30||!d.messages.every(validChatMessage)||typeof d.has_more!=='boolean'||(d.has_more?(!Number.isSafeInteger(d.next_before_no)||d.next_before_no<1):d.next_before_no!==null))throw new Error('read');
    if(!Number.isSafeInteger(d.peer_read_no)||d.peer_read_no<0)throw new Error('read cursor');
    setPeerRead(old=>Math.max(old,d.peer_read_no));
    if(before===undefined)setPeerTypingUntil(d.peer_typing===true?Date.now()+15000:0);
    const page=d.messages as ChatMessageRow[];
    if(page.some((m,i)=>i>0&&m.message_no<=page[i-1].message_no))throw new Error('order');
    if(before!==undefined&&page.some(m=>m.message_no>=before))throw new Error('cursor');
    if(d.has_more&&(!page.length||d.next_before_no!==page[0].message_no))throw new Error('cursor');
    const box=scroller.current;const preserve=before!==undefined&&box?{height:box.scrollHeight,top:box.scrollTop}:null;
    const stick=!box||box.scrollHeight-box.scrollTop-box.clientHeight<100;
    const gap=before===undefined&&newest.current>0&&page.length>0&&page[0].message_no>newest.current+1;
    // CABUCI_SONIC_V137: first read is baseline, never sound old history.
    if(before===undefined){
      if(sonicPrimed.current){const incoming=page.filter(m=>!m.is_mine&&m.message_no>newest.current);if(incoming.length)cabuciNotify('chat','in:'+accountId+':'+thread.thread_id,incoming[incoming.length-1].message_no);}
      sonicPrimed.current=true;
    }
    if(before===undefined&&page.length){
      const n=page[page.length-1].message_no;
      if(n>newest.current)lastChatActivity.current=Date.now();
      newest.current=n;
    }
    setMessages(old=>{
      const next=mergeChatMessages(gap?[]:old,page);
      return next.length===old.length&&next.every((m,i)=>m.message_no===old[i].message_no&&m.body===old[i].body&&m.created_at===old[i].created_at&&m.is_mine===old[i].is_mine&&m.reply_to_no===old[i].reply_to_no&&m.reply_preview===old[i].reply_preview&&m.photo_id===old[i].photo_id&&m.voice_id===old[i].voice_id&&m.voice_duration_ms===old[i].voice_duration_ms)?old:next;
    });
    if(before!==undefined||!ready||gap)setOlder(d.has_more?d.next_before_no:null);
    setReady(true);
    if(preserve||stick)window.requestAnimationFrame(()=>{if(!alive.current||signal.aborted)return;if(preserve&&scroller.current)scroller.current.scrollTop=preserve.top+scroller.current.scrollHeight-preserve.height;else bottom.current?.scrollIntoView({block:'nearest'});});
  }
  useEffect(()=>{
    if(initialAck)void run(signal=>readPage(initialAck,signal));else void accept(false);
    // The initial acknowledgment belongs to this mounted thread and account only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  function accept(explicit=false){setError('');return run(async signal=>{
    const s=await accountRequest({action:'session'},signal);
    if(signal.aborted||!alive.current)return;
    if(!s.ok||!validAccount(s.data.account)||s.data.account.id!==accountId){if(s.status===401||(s.ok&&validAccount(s.data.account)&&s.data.account.id!==accountId)){closeAccess('');expiredRef.current();}else closeAccess('Akun belum dapat diverifikasi.');return;}
    const r=await chatAction({action:'ack',thread_id:thread.thread_id,policy_version:CHAT_POLICY_VERSION,privacy_version:CHAT_PRIVACY_VERSION,accepted:explicit},signal);
    if(signal.aborted||!alive.current)return;
    if(r.status===428&&r.data?.code==='CONSENT_REQUIRED'){setAck(null);setReady(false);setMessages([]);setNeedsConsent(true);return;}
    if(deny(r.status))return;
    if(!r.ok||!chatUuid(r.data?.ack_id)||r.data.policy_version!==CHAT_POLICY_VERSION||typeof r.data.expires_at!=='string'||!Number.isFinite(Date.parse(r.data.expires_at))||Date.parse(r.data.expires_at)<=Date.now())throw new Error('ack');
    const a={ack_id:r.data.ack_id,expires_at:r.data.expires_at};setNeedsConsent(false);setAck(a);await readPage(a,signal);
  });}
  function refresh(){if(closed)return;if(!ack||Date.parse(ack.expires_at)-Date.now()<60000){void accept(false);return;}setError('');void run(signal=>readPage(ack,signal));}
  useEffect(()=>{
    if(!ack||closed)return;
    let timer=0, stopped=false, inTick=false;
    const schedule=()=>{
      window.clearTimeout(timer);
      if(stopped||document.visibilityState!=='visible'||moderation||privacyWarning)return;
      timer=window.setTimeout(()=>void tick(),Date.now()-lastChatActivity.current<60000?4000:12000);
    };
    const tick=async()=>{
      if(stopped||inTick||document.visibilityState!=='visible'||moderation||privacyWarning)return;
      inTick=true;
      try{if(!request.current){if(Date.parse(ack.expires_at)-Date.now()<60000)await accept(false);else await run(signal=>readPage(ack,signal),true);}}finally{inTick=false;schedule();}
    };
    const wake=()=>{window.clearTimeout(timer);if(document.visibilityState==='visible'){lastChatActivity.current=Date.now();void tick();}};
    schedule();window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);
    return()=>{stopped=true;window.clearTimeout(timer);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake);};
    // Refresh only for this acknowledged conversation; no background polling after leaving.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ack,closed,ready,moderation,privacyWarning]);
  // Mark through the latest rendered message only when the active chat is at its bottom.
  // Server returns the authoritative read cursor; do not fabricate sender read receipts.
  useEffect(()=>{
    if(!ack||closed||!ready||moderation||privacyWarning)return;
    const tick=()=>{
      const box=scroller.current;const n=newest.current;
      if(!box||!n||n<=readThrough.current||request.current||document.visibilityState!=='visible'||!document.hasFocus()||Date.parse(ack.expires_at)<=Date.now()||box.scrollHeight-box.scrollTop-box.clientHeight>40)return;
      if(!messages.some(m=>m.message_no===n))return;
      void run(async signal=>{
        const r=await chatAction({action:'mark_read',thread_id:thread.thread_id,ack_id:ack.ack_id,through_no:n},signal);
        if(signal.aborted||!alive.current)return;
        if(deny(r.status))return;
        if(!r.ok||r.data.thread_id!==thread.thread_id||!Number.isSafeInteger(r.data.read_through_no)||r.data.read_through_no<n||!Number.isSafeInteger(r.data.unread_count)||r.data.unread_count<0)throw new Error('mark read');
        readThrough.current=Math.max(readThrough.current,r.data.read_through_no);
      },true);
    };
    const timer=window.setInterval(tick,3000);return()=>window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ack,closed,ready,messages,moderation,privacyWarning]);
  function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!ack||closed||!ready||!block||block.blocked||request.current||moderation!==null)return;
    const body=draft.trim();if(!body||body.length>2000)return;
    if(Date.parse(ack.expires_at)-Date.now()<30000){void accept(false);return;}
    const replyNo=replyTarget?.message_no??null;
    if(!pending.current||pending.current.body!==body||pending.current.replyNo!==replyNo)pending.current={body,id:crypto.randomUUID(),replyNo};
    const attempt=pending.current;setError('');
    void run(async signal=>{
      const r=await chatAction({action:'send',thread_id:thread.thread_id,ack_id:ack.ack_id,client_message_id:attempt.id,body:attempt.body,reply_to_no:attempt.replyNo},signal);
      if(signal.aborted||!alive.current)return;
      if(r.status===403){const state=await refreshBlock(signal);if(state?.blocked)return;}
      if(deny(r.status))return;
      if(r.status===422&&r.data?.code==='PRIVACY_BLOCKED'){pending.current=null;setPrivacyWarning(true);return;}
      if(r.status===429){setError('Terlalu banyak pesan. Coba lagi nanti.');return;}
      if(!r.ok||r.data.thread_id!==thread.thread_id||!Number.isSafeInteger(r.data.message_no)||r.data.message_no<1||typeof r.data.duplicate!=='boolean')throw new Error('send');
      // Never show unscreened local text as a delivered message. Read it back from the server.
      if(!r.data.duplicate)cabuciNotify('sent','sent:'+accountId+':'+attempt.id);pending.current=null;lastChatActivity.current=Date.now();setReplyTarget(current=>current?.message_no===attempt.replyNo?null:current);setDraft(current=>current.trim()===attempt.body?'':current);await readPage(ack,signal);
    });
  }
  const peerName=block&&!block.blocked&&!closed?peer:"";
  const label=thread.my_role==='buyer'?'Penjual':'Pembeli';
  const shownListing=listing?.id===thread.listing_id?listing:fetchedListing?.id===thread.listing_id?fetchedListing:null;
  function sendPhoto(){
    if(!photoDraft||!ack||!richCanCompose||request.current||Date.parse(ack.expires_at)-Date.now()<60000){if(ack&&Date.parse(ack.expires_at)-Date.now()<60000)refresh();return;}
    const attempt=photoDraft,a=ack;setError('');
    void run(async signal=>{
      const r=await fetch('/api/cabuci-chat-photo',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':attempt.file.type,'x-cabuci-action':'upload','x-cabuci-thread-id':thread.thread_id,'x-cabuci-ack-id':a.ack_id,'x-cabuci-photo-id':attempt.id,'x-cabuci-client-message-id':attempt.client},body:attempt.file});
      const d=await r.json().catch(()=>null);if(signal.aborted||!alive.current)return;
      if(deny(r.status))return;
      if(!r.ok||d?.ok!==true||d.photo_id!==attempt.id||!Number.isSafeInteger(d.message_no)||d.message_no<1){setError(typeof d?.error==='string'?d.error:'Foto belum terkirim. Coba lagi.');return;}
      cabuciNotify('sent','sent:'+accountId+':'+attempt.client);setPhotoDraft(null);lastChatActivity.current=Date.now();await readPage(a,signal);
    });
  }
  function sendVoice(){
    if(!voiceDraft||!ack||!richCanCompose||request.current||Date.parse(ack.expires_at)-Date.now()<60000){if(ack&&Date.parse(ack.expires_at)-Date.now()<60000)refresh();return;}
    const attempt=voiceDraft,a=ack;setError('');
    void run(async signal=>{
      const r=await fetch('/api/cabuci-chat-voice',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':attempt.blob.type,'x-cabuci-action':'upload','x-cabuci-thread-id':thread.thread_id,'x-cabuci-ack-id':a.ack_id,'x-cabuci-voice-id':attempt.id,'x-cabuci-client-message-id':attempt.client},body:attempt.blob});
      const d=await r.json().catch(()=>null);if(signal.aborted||!alive.current)return;if(deny(r.status))return;
      if(!r.ok||d?.ok!==true||d.voice_id!==attempt.id||!Number.isSafeInteger(d.message_no)||d.message_no<1){setError(typeof d?.error==='string'?d.error:'Pesan suara belum terkirim. Coba lagi.');return;}
      cabuciNotify('sent','sent:'+accountId+':'+attempt.client);setVoiceDraft(null);lastChatActivity.current=Date.now();await readPage(a,signal);
    });
  }
  const richCanCompose=!!ack&&ready&&!closed&&!!block&&!block.blocked&&!moderation&&!privacyWarning;
  const richQuestions=richChatQuestions(thread.my_role,shownListing?.category);
  function richInsert(text:string){if(!richCanCompose)return;setDraft(prev=>prev.trim()?prev: text.slice(0,2000));setRichOffer(false);composer.current?.focus();}
  if(typeof document==='undefined')return null;
  return createPortal(<div className="fixed inset-0 z-[60] flex justify-center overflow-hidden overscroll-none bg-slate-100" style={viewportBox?{top:viewportBox.top,left:viewportBox.left,width:viewportBox.width,height:viewportBox.height,right:'auto',bottom:'auto'}:{height:'100dvh'}}>
    <section ref={chatScreen} role="dialog" aria-modal="true" aria-label="Percakapan" className="flex h-full min-h-0 w-full max-w-md flex-col overflow-hidden bg-white shadow-sm" style={{paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
    <div className="flex shrink-0 items-center gap-2 border-b border-cyan-100 bg-gradient-to-r from-cyan-50 via-white to-indigo-50 px-3 py-2"><button type="button" aria-label="Kembali ke Pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-slate-800 hover:bg-slate-100" onClick={onBack}>←</button><Avatar name={peerName||label} id={peerName?peerAvatar:null}/><div className="min-w-0 flex-1"><h2 className="truncate font-extrabold text-slate-900" title={peerName||label}><bdi>{peerName||label}</bdi></h2><p className="text-xs text-slate-500">{peerName?label:"Pengguna CABUCI"}</p></div>{ack&&!closed&&<button type="button" aria-label="Muat ulang pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-40" onClick={refresh} disabled={busy}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/></svg></button>}{ack&&!closed&&<button type="button" aria-label="Opsi percakapan" className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-xl text-slate-700 hover:bg-slate-100 disabled:opacity-40" disabled={busy} onClick={()=>{setError('');setModerationError('');setModeration('menu');}}>⋮</button>}</div>
    {ack&&!closed&&shownListing&&<div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-3 py-2"><Photo key={shownListing.id} src={'/api/cabuci-marketplace-photo?listing_id='+encodeURIComponent(shownListing.id)+'&position=1&size=thumb'} alt="Foto barang" className="h-14 w-14 shrink-0 rounded-lg object-cover"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{shownListing.title}</p><p className="text-sm font-bold text-blue-700">{fmtRp(shownListing.price)}</p><p className="truncate text-xs text-slate-500">{shownListing.district} · {shownListing.category}</p></div>{thread.my_role==='buyer'&&richCanCompose&&<button type="button" className="shrink-0 rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-40" disabled={!!draft.trim()} onClick={()=>{setRichOffer(v=>!v);}}>Nego harga</button>}</div>}
    {error&&<p role="alert" className="mx-3 my-1 shrink-0 rounded-xl bg-slate-50 p-2 text-sm text-slate-600">{error}</p>}
    {closed?<button type="button" className={primary} onClick={onBack}>Kembali ke Pesan</button>:!ack?<div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-cyan-50/50 p-3" style={{backgroundImage:RICH_CHAT_WALLPAPER}}><RichChatSafety/>{needsConsent?<><ChatPrivacyText/><button type="button" className={primary} disabled={busy} onClick={()=>void accept(true)}>{busy?'Memproses…':'Setuju & lanjutkan'}</button></>:<div className="rounded-xl bg-white p-3 text-center text-sm text-slate-600">{busy||!error?'Membuka percakapan…':<button type="button" className={secondary} onClick={()=>void accept(false)}>Coba lagi</button>}</div>}</div>:<>
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#edf5f7] p-3" style={{backgroundImage:RICH_CHAT_WALLPAPER}} aria-label="Isi percakapan">
        <RichChatSafety/>
        {richCanCompose&&ack&&<RichChatSponsorSlot threadId={thread.thread_id} ack={ack} onTarget={onSponsorTarget}/>}
        {older!==null&&<button type="button" className={`${secondary} w-full`} disabled={busy} onClick={()=>{setError('');void run(signal=>readPage(ack,signal,older));}}>Pesan sebelumnya</button>}
        {!ready?<p role="status" className="py-8 text-center text-sm text-slate-500">{busy?'Memuat pesan…':'Pesan belum dapat dimuat.'}</p>:messages.length===0?<p className="py-3 text-center text-xs text-slate-500">Mulai percakapan Anda.</p>:messages.map(m=><ChatMessageBubble key={m.message_no} mine={m.is_mine}>{m.reply_to_no!=null&&<div className={'mb-1.5 rounded-lg border-l-2 px-2 py-1.5 text-xs '+(m.is_mine?'border-blue-200 bg-blue-700/70 text-white':'border-cyan-600 bg-slate-100 text-slate-700')}><p className="font-semibold">Balasan pesan</p><p className="line-clamp-2 break-words">{m.reply_preview??'Pesan sebelumnya'}</p></div>}{m.voice_id&&m.voice_duration_ms&&ack&&richCanCompose?<CabuciPrivateChatVoice key={m.voice_id+ack.ack_id} thread={thread.thread_id} ack={ack.ack_id} voice={m.voice_id} duration={m.voice_duration_ms}/>:m.photo_id&&ack&&richCanCompose?<CabuciPrivateChatPhoto key={m.photo_id+ack.ack_id} thread={thread.thread_id} ack={ack.ack_id} photo={m.photo_id}/>:<p className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{m.body}</p>}{richCanCompose&&<button type="button" disabled={busy} aria-label="Balas pesan ini" className={'mt-1 mr-2 text-xs font-semibold '+(m.is_mine?'text-blue-100':'text-blue-700')} onClick={()=>{setReplyTarget(m);composer.current?.focus();}}>↩ Balas</button>}<p className={`mt-1 text-right text-[10px] ${m.is_mine?'text-blue-100':'text-slate-500'}`}>{new Date(m.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'})}{m.is_mine&&<span role="img" aria-label={m.message_no<=peerRead?'Dibaca':'Terkirim'} title={m.message_no<=peerRead?'Dibaca':'Terkirim'} className={`ml-1 inline-block text-xs font-bold ${m.message_no<=peerRead?'text-cyan-200':'text-blue-100'}`}>{m.message_no<=peerRead?'✓✓':'✓'}</span>}</p>{!m.is_mine&&<button type="button" className="mt-1 text-xs text-slate-500 underline" disabled={busy} onClick={()=>startReport(m.message_no)}>Laporkan</button>}</ChatMessageBubble>)}
        {richCanCompose&&messages.length<=2&&!draft.trim()&&!richOffer&&<div className="rounded-2xl border border-cyan-100 bg-white/95 p-3 shadow-sm"><h3 className="mb-2 text-sm font-extrabold text-slate-800">{thread.my_role==='buyer'?'Anda mungkin ingin bertanya':'Balasan cepat'}</h3><div className="space-y-1.5">{richQuestions.map(text=><button key={text} type="button" className="flex w-full items-center justify-between gap-2 rounded-lg border border-cyan-100 px-3 py-2 text-left text-xs font-semibold text-cyan-800" onClick={()=>richInsert(text)}>{text}<span aria-hidden="true">›</span></button>)}</div></div>}
        <div ref={bottom}/>
      </div>
      {!block?<p className="text-center text-sm text-slate-500">Status chat belum dapat diperiksa. Muat ulang.</p>:block.blocked?<div className="space-y-2 text-center"><p className="text-sm text-slate-500">{block.blocked_by_me?'Anda memblokir pengguna ini.':'Pengiriman pesan tidak tersedia.'}</p>{block.blocked_by_me&&<button type="button" className={secondary} disabled={busy} onClick={()=>{setModerationError('');setModeration('unblock');}}>Buka blokir</button>}</div>:<div className="shrink-0 space-y-2 border-t border-slate-100 bg-white px-3 py-2">{richCanCompose&&!draft.trim()&&<div className="flex gap-1.5 overflow-x-auto whitespace-nowrap pb-1" aria-label="Aksi cepat">{thread.my_role==='buyer'&&<button type="button" className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700" onClick={()=>{setRichOffer(v=>!v);}}>Nego harga</button>}{(thread.my_role==='buyer'?['Minta foto','Tanya lokasi']:['Masih tersedia','Harga nego']).map((label,i)=><button key={label} type="button" className="shrink-0 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700" onClick={()=>richInsert(thread.my_role==='buyer'?(i===0?'Bisa kirim foto detail barang?':'Di mana lokasi umum barangnya?'):(i===0?'Barang masih tersedia.':'Harga masih bisa dibicarakan.'))}>{label}</button>)}</div>}
      {richCanCompose&&richOffer&&!draft.trim()&&thread.my_role==='buyer'&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-blue-900">Ajukan penawaran</h3><button type="button" aria-label="Tutup penawaran" className="h-8 w-8 rounded-full bg-white text-slate-700" onClick={()=>setRichOffer(false)}>×</button></div><label className="block text-xs text-slate-600" htmlFor="cabuci-chat-offer">Nominal rupiah</label><input id="cabuci-chat-offer" inputMode="numeric" maxLength={15} className={`${field} !text-base`} placeholder="Contoh: 150000" value={richOfferValue} onChange={e=>setRichOfferValue(e.target.value.replace(/[^0-9]/g,''))}/><button type="button" className={primary} disabled={!/^\d{1,15}$/.test(richOfferValue)||Number(richOfferValue)<1||!Number.isSafeInteger(Number(richOfferValue))} onClick={()=>richInsert('Saya ingin menawar '+fmtRp(Number(richOfferValue))+'. Apakah bisa?')}>Siapkan pesan penawaran</button><p className="text-xs text-slate-600">Negosiasi saja, bukan pembayaran.</p></div>}
      {richCanCompose&&peerTypingUntil>Date.now()&&<p role="status" className="px-1 text-xs font-medium text-cyan-700">{peerName||label} sedang mengetik…</p>}
      {richCanCompose&&replyTarget&&<div className="flex items-center gap-2 rounded-xl border-l-4 border-blue-500 bg-blue-50 px-3 py-2"><div className="min-w-0 flex-1"><p className="text-xs font-bold text-blue-700">Membalas pesan</p><p className="truncate text-xs text-slate-700">{replyTarget.body}</p></div><button type="button" disabled={busy} aria-label="Batalkan balasan" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600" onClick={()=>setReplyTarget(null)}>×</button></div>}
      {richCanCompose&&photoDraft&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><p className="truncate text-sm font-semibold text-blue-900">{photoDraft.file.name}</p><p className="text-xs text-slate-600">Foto akan dikompresi. Jangan kirim dokumen identitas atau data pribadi.</p><div className="flex gap-2"><button type="button" disabled={busy} className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={sendPhoto}>{busy?'Memproses…':'Kirim foto'}</button><button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-600" onClick={()=>setPhotoDraft(null)}>Batal</button></div></div>}
      {richCanCompose&&voiceDraft&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><p className="text-sm font-semibold text-blue-900">Pesan suara siap dikirim</p><p className="text-xs text-slate-600">Jangan menyebutkan data pribadi atau finansial.</p><div className="flex gap-2"><button type="button" disabled={busy} className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={sendVoice}>{busy?'Memproses…':'Kirim suara'}</button><button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-600" onClick={()=>setVoiceDraft(null)}>Batal</button></div></div>}
      <form onSubmit={send} className="flex items-end gap-2">{richCanCompose&&!photoDraft&&!voiceDraft&&<CabuciVoiceRecorder key={thread.thread_id} disabled={busy} onRecorded={blob=>{setError('');setVoiceDraft({blob,id:crypto.randomUUID(),client:crypto.randomUUID()});}} onError={setError}/>}<input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Pilih foto" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(!f||!richCanCompose||busy)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size<1||f.size>4000000){setError('Gunakan JPEG, PNG, atau WebP maksimal 4 MB.');return;}setError('');setPhotoDraft({file:f,id:crypto.randomUUID(),client:crypto.randomUUID()});}}/><button type="button" disabled={!richCanCompose||busy||!!photoDraft||!!voiceDraft} aria-label="Lampirkan foto" className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-cyan-700 disabled:opacity-40" onClick={()=>photoInput.current?.click()}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg></button><EmojiField label="Pesan" locked={!richCanCompose} onOpen={()=>setRichOffer(false)}><textarea ref={composer} aria-label="Tulis pesan" placeholder="Tulis pesan…" rows={1} maxLength={2000} inputMode="text" autoCapitalize="sentences" autoCorrect="on" spellCheck enterKeyHint="enter" className={`${field} min-w-0 resize-none !text-base min-h-[44px] max-h-[120px] overflow-y-hidden`} value={draft} disabled={!ready} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&ready&&draft.trim())e.currentTarget.form?.requestSubmit();}}}/></EmojiField><button type="submit" aria-label="Kirim pesan" onMouseDown={e=>{if(document.activeElement===composer.current)e.preventDefault();}} className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-xl bg-blue-600 px-3 text-white disabled:opacity-50" disabled={busy||!ready||!draft.trim()}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/></svg></button></form></div>}
    </>}

    {moderation&&<Modal title={moderation==='menu'?'Opsi percakapan':moderation==='report'?(reportNo===null?'Laporkan pengguna':'Laporkan pesan'):moderation==='block'?'Blokir pengguna?':moderation==='unblock'?'Buka blokir?':'Laporan diterima'} onClose={closeModeration} success={moderation==='reported'}>
      {moderation==='menu'?<div className="space-y-2"><button type="button" className={`${secondary} w-full`} onClick={()=>startReport(null)}>Laporkan pengguna</button>{block&&<button type="button" className={`${secondary} w-full ${block.blocked_by_me?'':'text-red-700'}`} onClick={()=>setModeration(block.blocked_by_me?'unblock':'block')}>{block.blocked_by_me?'Buka blokir':'Blokir pengguna'}</button>}<button type="button" className={`${secondary} w-full`} onClick={closeModeration}>Batal</button></div>:moderation==='reported'?<div className="space-y-3 text-center"><div aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl font-bold text-green-700">✓</div><h2 className="font-extrabold">Laporan diterima</h2><p className="text-sm text-slate-600">Terima kasih telah membantu menjaga keamanan CABUCI.</p><button type="button" className={primary} onClick={closeModeration}>Selesai</button></div>:<>
        {moderation==='report'?<fieldset className="space-y-2"><legend className="mb-2 text-sm text-slate-600">Pilih alasan laporan.</legend>{reasons.map(([code,label])=><label key={code} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm"><input type="radio" name="chat-report-reason" value={code} checked={reason===code} disabled={busy} onChange={()=>setReason(code)} className="accent-blue-600"/>{label}</label>)}</fieldset>:<p className="text-sm text-slate-600">{moderation==='block'?'Pesan baru antara Anda dan pengguna ini akan dihentikan. Riwayat percakapan tetap tersedia.':'Blokir Anda akan dibuka. Pesan dapat dikirim kembali jika tidak ada pembatasan lain.'}</p>}
        {(moderationError||error)&&<p role="alert" className="text-sm text-red-700">{moderationError||error}</p>}
        <button type="button" className={moderation==='block'?`${primary} !bg-red-600`:primary} disabled={busy||(moderation==='report'&&!reason)} onClick={submitModeration}>{busy?'Memproses…':moderation==='report'?'Kirim laporan':moderation==='block'?'Blokir':'Buka blokir'}</button><button type="button" className={`${secondary} w-full`} disabled={busy} onClick={closeModeration}>Batal</button>
      </>}
    </Modal>}
    {privacyWarning&&<Modal title="Pesan Tidak Dapat Dikirim" onClose={()=>setPrivacyWarning(false)}><div className="space-y-3 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-2xl font-bold text-amber-700" aria-hidden="true">!</div><p className="text-sm text-slate-600">Jangan bagikan data pribadi, informasi pembayaran atau tautan eksternal. Silakan ubah pesan Anda.</p><button type="button" className={primary} onClick={()=>setPrivacyWarning(false)}>Ubah pesan</button></div></Modal>}
    </section>
  </div>,document.body);
}

function ListingChatStart({listing,onClose,onOpened}:{listing:ChatListingContext;onClose:()=>void;onOpened:(account:Account,thread:ChatThreadRef,ack:ChatAck)=>void}){
  const [account,setAccount]=useState<Account|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [needsConsent,setNeedsConsent]=useState(false);
  const lock=useRef(false),request=useRef<AbortController|null>(null);
  useEffect(()=>()=>{request.current?.abort();request.current=null;},[]);
  const [named,setNamed]=useState("");
  useEffect(()=>{if(account&&named===account.id)void open(false);},[account?.id,named]);
  async function open(explicit=false){
    if(!account||lock.current||!chatUuid(listing.id))return;
    const c=new AbortController();request.current=c;lock.current=true;setBusy(true);setError('');
    const timer=window.setTimeout(()=>c.abort(),20000);
    try{
      const session=await accountRequest({action:'session'},c.signal);
      if(c.signal.aborted)return;
      if(session.status===401||(session.ok&&validAccount(session.data.account)&&session.data.account.id!==account.id)){setAccount(null);return;}
      if(!session.ok||!validAccount(session.data.account)||session.data.account.id!==account.id){setError('Akun belum dapat diverifikasi. Coba lagi.');return;}
      const r=await chatAction({action:'open',listing_id:listing.id,policy_version:CHAT_POLICY_VERSION,privacy_version:CHAT_PRIVACY_VERSION,accepted:explicit},c.signal);
      if(c.signal.aborted)return;
      if(r.status===428&&r.data?.code==='CONSENT_REQUIRED'){setNeedsConsent(true);return;}
      if(r.status===401){setAccount(null);return;}
      if(r.status===403){setError('Chat tidak tersedia untuk iklan sendiri atau iklan yang dibatasi.');return;}
      if(r.status===429){setError('Terlalu banyak permintaan. Coba lagi nanti.');return;}
      const d=r.data;
      if(!r.ok||!chatUuid(d?.thread_id)||d.listing_id!==listing.id||!chatUuid(d.ack_id)||d.policy_version!==CHAT_POLICY_VERSION||typeof d.expires_at!=='string'||!Number.isFinite(Date.parse(d.expires_at))||Date.parse(d.expires_at)<=Date.now()){setError('Percakapan belum dapat dibuka. Coba lagi.');return;}
      const verified=await accountRequest({action:'session'},c.signal);
      if(c.signal.aborted)return;
      if(!verified.ok||!validAccount(verified.data.account)||verified.data.account.id!==account.id){setAccount(null);return;}
      onOpened(verified.data.account,{thread_id:d.thread_id,listing_id:listing.id,my_role:'buyer'},{ack_id:d.ack_id,expires_at:d.expires_at});
    }catch{if(request.current===c)setError('Koneksi terganggu. Coba lagi.');}
    finally{window.clearTimeout(timer);if(request.current===c){request.current=null;lock.current=false;setBusy(false);}}
  }
  if(!account)return <AccountGate intent="chat-entry" onClose={onClose} onAuthenticated={setAccount} onUnavailable={()=>{}}/>;
  if(named!==account.id)return <Modal title="Profil chat" onClose={onClose}><Identity key={account.id} account={account.id} onReady={()=>setNamed(account.id)}/></Modal>;
  return <Modal title="Lanjutkan chat" onClose={()=>{if(!lock.current)onClose();}}><p className="break-words text-sm font-bold">{listing.title} · {fmtRp(listing.price)}</p><RichChatSafety/>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{needsConsent?<><ChatPrivacyText/><button type="button" className={primary} disabled={busy} onClick={()=>void open(true)}>{busy?'Memproses…':'Setuju & lanjutkan'}</button></>:error?<button type="button" className={primary} disabled={busy} onClick={()=>void open(false)}>Coba lagi</button>:<p role="status" className="py-4 text-center text-sm text-slate-600">Membuka percakapan…</p>}<button type="button" className={`${secondary} w-full`} disabled={busy} onClick={onClose}>Batal</button></Modal>;
}

function ChatInbox({accountId,onExplore,onExpired,onSponsorTarget}:{accountId:string;onExplore:()=>void;onExpired:()=>void;onSponsorTarget:(target:Category)=>void}){
  const [selectedThread,setSelectedThread]=useState<ChatInboxRow|null>(null);
  const [rows,setRows]=useState<ChatInboxRow[]>([]);
  const [inboxFilter,setInboxFilter]=useState<'all'|'unread'|'buyer'|'seller'>('all');
  const [inboxSearch,setInboxSearch]=useState('');
  const [next,setNext]=useState<ChatInboxCursor|null>(null);
  const [loading,setLoading]=useState(true);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState('');
  const [request,setRequest]=useState<{cursor:ChatInboxCursor|null;nonce:number}>({cursor:null,nonce:0});
  const expiredRef=useRef(onExpired);expiredRef.current=onExpired;
  useEffect(()=>{
    const controller=new AbortController();const signal=controller.signal;
    const cursor=request.cursor;
    setLoading(true);setError('');
    if(!cursor){setRows([]);setNext(null);setReady(false);}
    const params=new URLSearchParams({limit:'30'});
    if(cursor){params.set('before_at',cursor.before_at);params.set('before_id',cursor.before_id);}
    void (async()=>{
      try{
        if(window.location.origin!==ACCOUNT_ORIGIN)throw new Error('origin');
        const r=await fetch('/api/cabuci-chat?'+params.toString(),{credentials:'same-origin',cache:'no-store',signal});
        if(signal.aborted)return;
        if(r.status===401){setRows([]);setNext(null);setReady(false);expiredRef.current();return;}
        if(!r.ok)throw new Error('inbox');
        const d=await r.json();if(signal.aborted)return;
        if(d?.ok!==true||!Array.isArray(d.threads)||d.threads.length>30||!d.threads.every(validChatInboxRow)||typeof d.has_more!=='boolean')throw new Error('response');
        const last=d.threads[d.threads.length-1] as ChatInboxRow|undefined;
        const c=d.next_cursor;
        if(d.has_more?(!last||!c||c.before_at!==last.updated_at||c.before_id!==last.thread_id):c!==null)throw new Error('cursor');
        const page=d.threads as ChatInboxRow[];
        setRows(old=>{const byId=new Map<string,ChatInboxRow>();for(const item of cursor?[...old,...page]:page)byId.set(item.thread_id,item);return [...byId.values()];});
        setNext(d.has_more?{before_at:c.before_at,before_id:c.before_id}:null);setReady(true);
      }catch{if(!signal.aborted){setRows([]);setNext(null);setReady(false);setError('Pesan belum dapat dimuat. Silakan coba lagi.');}}
      finally{if(!signal.aborted)setLoading(false);}
    })();
    return()=>controller.abort();
  },[request]);
  const refresh=()=>setRequest(prev=>({cursor:null,nonce:prev.nonce+1}));
  const loadMore=()=>{if(next&&!loading)setRequest(prev=>({cursor:next,nonce:prev.nonce+1}));};
  const visibleRows=rows.filter(t=>(inboxFilter==='all'||(inboxFilter==='unread'?t.unread_count>0:t.my_role===inboxFilter))&&(!inboxSearch.trim()||[t.peer_name??'',t.title??'',t.last_message??''].join(' ').toLocaleLowerCase('id-ID').includes(inboxSearch.trim().toLocaleLowerCase('id-ID'))));
  if(selectedThread)return <ChatConversation key={selectedThread.thread_id} thread={selectedThread} accountId={accountId} onSponsorTarget={onSponsorTarget} onExpired={onExpired} onBack={()=>{setSelectedThread(null);refresh();}}/>;
  return <section className={panel} aria-label="Pesan">
    <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-extrabold">Pesan</h2><button type="button" className={secondary} disabled={loading} onClick={refresh}>Muat ulang</button></div>
    <div className="space-y-2"><EmojiField label="Cari percakapan"><input aria-label="Cari percakapan yang dimuat" placeholder="Cari nama, barang atau pesan…" maxLength={120} value={inboxSearch} onChange={e=>setInboxSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm"/></EmojiField><div className="flex flex-wrap gap-1.5">{(['all','unread','buyer','seller'] as const).map(v=><button key={v} type="button" aria-pressed={inboxFilter===v} onClick={()=>setInboxFilter(v)} className={'rounded-full px-3 py-2 text-xs font-semibold '+(inboxFilter===v?'bg-blue-600 text-white':'bg-slate-100 text-slate-700')}>{v==='all'?'Semua':v==='unread'?'Belum dibaca':v==='buyer'?'Membeli':'Menjual'}</button>)}</div>{next&&(inboxSearch.trim()||inboxFilter!=='all')&&<p className="text-xs text-slate-500">Filter pada pesan yang sudah dimuat. Muat lainnya untuk memperluas hasil.</p>}</div>
    {loading&&!ready&&<p role="status" className="py-8 text-center text-sm text-slate-500">Memuat pesan…</p>}
    {error&&<div role="alert" className="space-y-3 py-4 text-center"><p className="text-sm text-slate-600">{error}</p><button type="button" className={primary} onClick={refresh}>Coba lagi</button></div>}
    {ready&&!error&&rows.length===0&&<div className="space-y-4 px-2 py-8 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-blue-600"><span className="grid h-8 w-8 place-items-center"><UIIcon name="chat" /></span></div>
      <div className="space-y-2"><h3 className="font-extrabold">Belum ada percakapan</h3><p className="text-sm leading-relaxed text-slate-500">Temukan barang yang Anda sukai dan mulai percakapan dengan penjual.</p></div>
      <button type="button" className={primary} onClick={onExplore}>Jelajahi barang</button>
    </div>}
    {ready&&!error&&rows.length>0&&<div className="space-y-2">
      {visibleRows.length===0&&<p className="py-5 text-center text-sm text-slate-500">Tidak ada percakapan yang cocok.</p>}
      {visibleRows.map(t=><button type="button" key={t.thread_id} onClick={()=>setSelectedThread(t)} className={'flex w-full items-center gap-3 rounded-xl border p-3 text-left '+(t.unread_count>0?'border-blue-100 bg-blue-50/60':'border-slate-200 bg-white')}>
        {t.peer_name&&!t.blocked?<Avatar name={t.peer_name} id={t.peer_avatar} size={48}/>:typeof t.title==='string'&&t.title?<Image unoptimized loading="lazy" src={'/api/cabuci-marketplace-photo?listing_id='+encodeURIComponent(t.listing_id)+'&position=1&size=thumb'} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"/>:<div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-100 text-blue-600"><span className="h-6 w-6"><UIIcon name="chat"/></span></div>}
        <div className="min-w-0 flex-1"><div className="flex items-center gap-2">{t.peer_name&&!t.blocked&&<bdi className="truncate text-sm font-extrabold text-slate-900">{t.peer_name}</bdi>}<span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">{t.my_role==='buyer'?'Penjual':'Pembeli'}</span><span className="ml-auto shrink-0 text-[10px] text-slate-500">{new Date(t.updated_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'})}</span></div><p className="truncate text-sm font-bold">{typeof t.title==='string'&&t.title?t.title:'Percakapan barang'}</p>{typeof t.price_idr==='number'&&Number.isSafeInteger(t.price_idr)&&<p className="truncate text-xs font-semibold text-blue-700">{fmtRp(t.price_idr)}</p>}<p className={'truncate text-xs '+(t.unread_count>0?'font-semibold text-slate-900':'text-slate-500')}>{t.blocked?'Diblokir':typeof t.last_message==='string'&&t.last_message?t.last_message:'Buka percakapan'}</p></div>{t.unread_count>0&&<span aria-label={`${t.unread_count} pesan belum dibaca`} className="rounded-full bg-blue-600 px-2 py-1 text-xs font-bold text-white">{t.unread_count>99?'99+':t.unread_count}</span>}</button>)}
      {next&&<button type="button" className={`${secondary} w-full`} disabled={loading} onClick={loadMore}>{loading?'Memuat…':'Muat lainnya'}</button>}
    </div>}
  </section>;
}

type AccountIntent = "chat-entry" | "sell-entry" | "sell" | "account";
type Gate = "chat-check" | "chat-login" | "chat-unavailable" | "sell" | null;
// The inbox gate must use a fresh server response, never a cached React account.
// CABUCI_CONSENT_INBOX_FIX_V135: server session check gates inbox; thread RPC gates explicit consent.
function chatSessionOutcome(r: Awaited<ReturnType<typeof accountRequest>>): { next: "chat-login" | "chat-unavailable" | "inbox"; account: Account | null } {
  if (r.ok && validAccount(r.data.account)) {
    return {next: "inbox", account:r.data.account};
  }
  return {next: r.status===401 ? "chat-login" : "chat-unavailable", account:null};
}
const ACCOUNT_ORIGIN = "https://batam-go-app-git-mobile-batam-go.vercel.app";
function AccountGate({intent,onClose,onAuthenticated,onUnavailable}:{intent:AccountIntent;onClose:()=>void;onAuthenticated:(account:Account)=>void;onUnavailable:()=>void}) {
  const [stage,setStage]=useState<"loading"|"email"|"otp"|"success"|"unavailable">("loading");
  const [email,setEmail]=useState(""); const [otp,setOtp]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [resendAt,setResendAt]=useState(0); const [expiresAt,setExpiresAt]=useState(0); const [clock,setClock]=useState(0);
  const [verified,setVerified]=useState<Account|null>(null);
  const locked=useRef(false); const requestController=useRef<AbortController|null>(null);
  const otpInput=useRef<HTMLInputElement>(null);
  const [register,setRegister]=useState(true);
  const [encoding,setEncoding]=useState(false);
  const masked=email.replace(/^(.)([^@]*)@/u,"$1•••@");
  const [draft,setDraft]=useState<RegistrationDraft>();
  const validAddress=email.trim().length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const complete=useRef(onAuthenticated); complete.current=onAuthenticated;
  const unavailable=useRef(onUnavailable); unavailable.current=onUnavailable;
  useEffect(()=>{
    if(window.location.origin!==ACCOUNT_ORIGIN){setStage("unavailable");return;}
    const c=new AbortController();requestController.current=c;
    void accountRequest({action:"session"},c.signal).then(r=>{
      if(c.signal.aborted)return;
      if(r.ok&&validAccount(r.data.account)){complete.current(r.data.account);return;}
      unavailable.current();
      if(r.status===401){setStage("email");}
      else setStage("unavailable");
    }).catch(()=>{if(!c.signal.aborted){unavailable.current();setStage("unavailable");}});
    return ()=>{c.abort();requestController.current?.abort();};
  },[]);
  useEffect(()=>{if(stage!=="otp"&&(stage!=="email"||!resendAt))return;
    const tick=()=>setClock(Date.now());
    tick();
    const t=window.setInterval(tick,250);
    document.addEventListener("visibilitychange",tick);
    return()=>{window.clearInterval(t);document.removeEventListener("visibilitychange",tick);};
  },[stage,resendAt]);
  useEffect(()=>{if(stage==="otp")otpInput.current?.focus();},[stage]);
  const resendSeconds=Math.max(0,Math.ceil((resendAt-clock)/1000));
  const expirySeconds=Math.max(0,Math.ceil((expiresAt-clock)/1000));
  function close(){if(!locked.current&&!encoding)onClose();}
  async function send(e?:FormEvent<HTMLFormElement>,data=draft){
    e?.preventDefault();if(locked.current||remaining(resendAt)>0)return;
    const address=email.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>254){setError("Masukkan alamat email yang valid.");return;}
    const c=new AbortController();requestController.current=c;locked.current=true;setBusy(true);setError("");const started=Date.now();
    if(register&&!data){locked.current=false;setBusy(false);return;}
    const payload:Record<string,string>=register&&data?{action:"request_otp",email:address,name:data.name,gender:data.gender}:{action:"login_otp",email:address};
    try{const r=await accountRequest(payload,c.signal);if(c.signal.aborted)return;
      if(r.status===429){setResendAt(Date.now()+60000);setClock(Date.now());setError("Tunggu sebelum meminta kode lagi.");return;}
      if(!r.ok){
        const hint=register?" Jika sudah punya akun, gunakan email terdaftar.":"";
        if(r.status===504){setResendAt(Date.now()+60000);setClock(Date.now());}
        setError(r.status===403?"Permintaan tidak diizinkan. Buka kembali CABUCI."+hint:
          r.status===400||r.status===422?"Permintaan kode tidak dapat diproses. Periksa email Anda."+hint:
          r.status===504?"Pengiriman belum terkonfirmasi. Periksa email sebelum meminta ulang.":
          "Layanan email belum tersedia. Coba beberapa saat lagi.");
        return;
      }
      const now=Date.now();
      setDraft(register?data:undefined);setEmail(address);setOtp("");
      setResendAt(now+60000);setExpiresAt(started+300000);
      setClock(now);setStage("otp");
    }catch{if(!c.signal.aborted)setError("Koneksi terganggu. Coba lagi nanti.");}finally{locked.current=false;if(!c.signal.aborted)setBusy(false);}
  }
  async function verify(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(locked.current)return;
    if(!/^\d{6}$/.test(otp)||remaining(expiresAt)===0){setError("Masukkan kode yang masih berlaku.");return;}
    const c=new AbortController();requestController.current=c;locked.current=true;setBusy(true);setError("");
    try{const r=await accountRequest({action:"verify_otp",email,otp},c.signal);if(c.signal.aborted)return;
      if(!r.ok||!validAccount(r.data.account)){setError(r.status===429?"Terlalu banyak percobaan. Coba lagi nanti.":r.status===403?"Akun tidak dapat digunakan.":r.status>=500?"Verifikasi belum tersedia.":"Kode salah atau kedaluwarsa.");return;}
      const session=await accountRequest({action:"session"},c.signal);if(c.signal.aborted)return;
      if(!session.ok||!validAccount(session.data.account)||session.data.account.id!==r.data.account.id){setOtp("");setStage("unavailable");return;}
      setVerified(session.data.account);setOtp("");setEmail("");setExpiresAt(0);setResendAt(0);setStage("success");
    }catch{if(!c.signal.aborted)setError("Koneksi terganggu. Coba lagi nanti.");}finally{locked.current=false;if(!c.signal.aborted)setBusy(false);}
  }
  const purpose=(intent==="chat-entry")?"Masuk untuk melanjutkan chat.":(intent==="sell"||intent==="sell-entry")?"Masuk untuk memasang iklan.":"Masuk ke akun Anda.";
  return <Modal title={stage==="success"?"Email terverifikasi":stage==="otp"?"Verifikasi email":register?"Buat akun CABUCI":"Masuk ke CABUCI"} onClose={close}>
    {stage==="loading"&&<p role="status" className="text-sm text-slate-600">Memuat akun…</p>}
    {stage==="unavailable"&&<><p className="text-sm text-slate-600">Layanan belum tersedia. Silakan coba kembali.</p><button type="button" className={primary} onClick={close}>Kembali</button></>}
    {error&&stage!=="success"&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {(stage==="email"||stage==="otp")&&<div hidden={stage!=="email"} className="space-y-3">
      {stage==="email"&&register&&<ProfileBrand/>}
      <p className="text-sm text-slate-600">{register?"Lengkapi data untuk membuat akun. Foto profil opsional.":purpose}</p>
      <label className="block text-sm font-semibold">Email<input className={field+" mt-1"} type="email" autoComplete="email" required maxLength={254} value={email} disabled={busy||encoding} onChange={e=>{setEmail(e.target.value);setError("");}} placeholder="nama@email.com"/></label>
      {register?<RegistrationFields processing={setEncoding} disabled={busy||!validAddress||resendSeconds>0||stage!=="email"} send={d=>send(undefined,d)}/>:
       <button type="button" className={primary} disabled={busy||resendSeconds>0||!validAddress} onClick={()=>void send()}>{busy?"Meminta kode…":"Lanjutkan"}</button>}
      <p className="text-center text-xs text-slate-500">Lanjutkan untuk meminta kode verifikasi lewat email.</p>
      <div className="text-center text-sm text-slate-600">{register?"Sudah punya akun? ":"Pengguna baru? "}
       <a className="font-semibold text-blue-700 underline underline-offset-2" href="#akun" aria-disabled={busy||encoding}
         onClick={e=>{e.preventDefault();if(!busy&&!encoding){setRegister(!register);setDraft(undefined);setError("");}}}>{register?"Gunakan email terdaftar":"Daftar"}</a>
      </div>
      {stage==="email"&&resendSeconds>0&&<p className="text-sm">Tunggu sebentar sebelum meminta kode lagi.</p>}
    </div>}
    {stage==="otp"&&<form onSubmit={verify} className="space-y-3">
      <p className="text-sm text-slate-600">{register?"Periksa email Anda untuk kode 6 digit.":"Jika akun sudah terverifikasi, periksa email Anda untuk kode 6 digit."}<strong className="mt-1 block break-all text-slate-900">{masked}</strong></p>
      <div id="cabuci-otp-help" role="status" className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-950">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5 shrink-0 text-blue-700">
          <rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>
        </svg>
        <p>Belum menerima kode? Periksa folder <strong>Spam</strong> atau tab <strong>Promosi</strong>.</p>
      </div>
      <label className="block text-sm font-semibold">Kode verifikasi
        <input ref={otpInput} aria-describedby="cabuci-otp-help" className={field+" mt-1 text-center text-xl tracking-[0.3em]"} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} disabled={busy||expirySeconds===0} onChange={e=>{setOtp(e.target.value.replace(/\D/g,"").slice(0,6));setError("");}}/>
      </label>
      <p className="text-center text-sm text-slate-600 tabular-nums">{expirySeconds>0?`Kode berlaku ${formatTime(expirySeconds)}`:"Kode kedaluwarsa. Minta kode baru."}</p>
      <button type="submit" className={primary} disabled={busy||otp.length!==6||expirySeconds===0}>{busy?"Memproses…":"Verifikasi"}</button>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold text-blue-700">
        <button type="button" className="min-h-11 disabled:text-slate-500" disabled={busy||resendSeconds>0} onClick={()=>void send()}>Kirim ulang kode</button>
        <button type="button" disabled={busy} className="min-h-11" onClick={()=>{setStage("email");setOtp("");setDraft(undefined);setError("");}}>Ubah email</button>
      </div>
      {!register&&<p className="text-xs text-slate-600">Baru di CABUCI? Pilih Ubah email, lalu Daftar.</p>}
    </form>}
    {stage==="success"&&verified&&<Identity afterOtp draft={draft} key={verified.id} account={verified.id} onReady={()=>complete.current(verified)}/>}
  </Modal>;
}

// V13.1 — private Seller Studio, read-only inventory.
type StudioStatus = "draft" | "published" | "held" | "sold" | "withdrawn";
type StudioCursor = {before_at:string;before_id:string};
type StudioRow = {id:string;title:string;price:number|null;status:StudioStatus;category:string;district:string;photoCount:number;image:string|null;description:string;categoryId:string;districtId:string;updatedAt:string};
const STUDIO_STATUS: Record<StudioStatus,string> = {draft:"Draf",published:"Tayang",held:"Ditahan",sold:"Terjual",withdrawn:"Arsip"};
function studioStatus(v:unknown): v is StudioStatus {return typeof v==="string" && Object.prototype.hasOwnProperty.call(STUDIO_STATUS,v);}
function decodeStudio(data:unknown, status:StudioStatus|"") {
  if(!isRecord(data)||data.ok!==true||data.owner_only!==true||!Array.isArray(data.items)||data.items.length>20||data.count!==data.items.length||typeof data.has_more!=="boolean") throw new Error("Invalid inventory");
  const items:StudioRow[]=[];const seen=new Set<string>();
  for(const row of data.items){
    if(!isRecord(row)||!marketplaceUuid(row.id)||seen.has(row.id)||typeof row.title!=="string"||!studioStatus(row.status)||(status!==""&&row.status!==status)||typeof row.photo_count!=="number"||!Number.isInteger(row.photo_count)||row.photo_count<0||row.photo_count>5||(row.price_idr!==null&&(typeof row.price_idr!=="number"||!Number.isSafeInteger(row.price_idr)||row.price_idr<1||row.price_idr>999999999999999))) throw new Error("Invalid listing");
    const expected=row.status==="published"&&row.photo_count>0?"/api/cabuci-marketplace-photo?listing_id="+row.id+"&position=1":null;
    if(row.image_url!==expected) throw new Error("Invalid image");
    const district=DISTRICT_TARGETS.find(d=>d===row.district),category=CATS.find(c=>c.id===row.category&&c.id!=="semua");
    if(typeof row.updated_at!=="string"||!Number.isFinite(Date.parse(row.updated_at)) )throw new Error("Invalid version");
    seen.add(row.id);items.push({id:row.id,title:row.title,price:row.price_idr as number|null,status:row.status,category:category?.label??"",district:district?DISTRICT_LABELS[district]:"",photoCount:row.photo_count,image:expected,description:typeof row.description==="string"?row.description:"",categoryId:category?.id??"",districtId:district??"",updatedAt:row.updated_at});
  }
  let next:StudioCursor|null=null;
  if(data.has_more){const c=data.next_cursor;if(!isRecord(c)||!marketplaceUuid(c.before_id)||typeof c.before_at!=="string"||!Number.isFinite(Date.parse(c.before_at))||items.length!==20||items[items.length-1]?.id!==c.before_id)throw new Error("Invalid cursor");next={before_at:c.before_at,before_id:c.before_id};}
  else if(data.next_cursor!==null)throw new Error("Invalid cursor");
  return {items,next};
}
type StudioAction = "edit"|"sold"|"withdraw";


function ListingText({value,onChange,multiline=false,disabled=false,editing=false}:{
  value:string;onChange:(value:string)=>void;multiline?:boolean;disabled?:boolean;editing?:boolean
}){
  const label=multiline?"Deskripsi":"Judul";
  const limit=multiline?2000:160;
  const id=useId();
  const root=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement|HTMLTextAreaElement|null>(null);
  const [open,setOpen]=useState(false);
  const [warning,setWarning]=useState(false);
  useEffect(()=>{
    if(!open)return;
    const outside=(e:Event)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){
        e.stopPropagation();e.preventDefault();setOpen(false);input.current?.focus();
      }
    };
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    window.addEventListener("keydown",escape,true);
    return()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
      window.removeEventListener("keydown",escape,true);
    };
  },[open]);
  function insert(icon:string){
    const el=input.current;
    if(!el||disabled||el.matches(":disabled"))return;
    const start=el.selectionStart??value.length,end=el.selectionEnd??start;
    const next=value.slice(0,start)+icon+value.slice(end);
    if(next.length>limit){setWarning(true);return;}
    setWarning(false);onChange(next);setOpen(false);
    requestAnimationFrame(()=>{
      if(!el.isConnected)return;
      el.focus({preventScroll:true});
      el.setSelectionRange(start+icon.length,start+icon.length);
    });
  }
  const attrs={id,required:true,disabled,maxLength:limit,className:field,value,
    style:{paddingRight:46},ref:(el:HTMLInputElement|HTMLTextAreaElement|null)=>{input.current=el;},
    onChange:(e:ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>{setWarning(false);onChange(e.target.value);}};
  return <div ref={root} className={editing?"text-sm font-semibold":"text-xs"}>
    <label htmlFor={id} className="block">{label}</label>
    <div className="relative">
      {multiline?<textarea {...attrs} rows={4}/>:<input {...attrs} minLength={3}/>}
      {!disabled&&<button type="button" aria-label={"Emoji untuk "+label} aria-expanded={open} aria-controls={open?id+"-icons":undefined}
        onClick={()=>{setOpen(!open);setWarning(false);}}
        className="absolute right-1 top-0 flex h-10 w-10 items-center justify-center rounded-xl text-sky-700 hover:bg-sky-50 focus-visible:outline-blue-500">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="9.5"/><path d="M8.5 9.5h.1m6.8 0h.1M8 14q4 5 8 0"/>
        </svg>
      </button>}
    </div>
    {open&&!disabled&&<div role="group" aria-label={"Pilih emoji "+label} id={id+"-icons"} className="mt-1 rounded-xl border border-sky-100 bg-sky-50 p-1">
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(36px,1fr))"}}>
        {cabuciEmoji.map(icon=><button type="button" key={icon} onClick={()=>insert(icon)}
          className="h-10 rounded-lg text-xl hover:bg-white focus-visible:outline-blue-500">{icon}</button>)}
      </div>
      {warning&&<p role="alert" className="p-2 text-xs text-red-700">Batas {limit} karakter. Persingkat teks untuk menambah emoji.</p>}
    </div>}
  </div>;
}

function StudioManageDialog({row,action,accountId,onClose,onRefresh,onSuccess}:{row:StudioRow;action:StudioAction;accountId:string;onClose:()=>void;onRefresh:()=>void;onSuccess:(message:string)=>void}){
  const [title,setTitle]=useState(row.title),[description,setDescription]=useState(row.description),[price,setPrice]=useState(row.price===null?"":String(row.price)),[category,setCategory]=useState(row.categoryId),[district,setDistrict]=useState(row.districtId);
  const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[reload,setReload]=useState(false);
  const lock=useRef(false),controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const edit=action==="edit",sold=action==="sold";
  const label=edit?"Simpan perubahan":sold?"Tandai terjual":row.status==="draft"?"Hapus draf":"Hapus iklan";
  const valid=!edit||(title.trim().length>=3&&title.trim().length<=160&&description.trim().length>=1&&description.trim().length<=2000&&/^\d{1,15}$/.test(price)&&Number.isSafeInteger(Number(price))&&Number(price)>0&&Number(price)<=999999999999999&&CATS.some(c=>c.id===category&&c.id!=="semua")&&SELLER_DISTRICT_TARGETS.some(d=>d===district));
  async function submit(e:FormEvent){
    e.preventDefault();if(lock.current||!valid||!confirmed||reload)return;
    lock.current=true;setBusy(true);setError("");const c=new AbortController();controller.current=c;const timer=window.setTimeout(()=>c.abort(),40000);
    try{
      const session=await accountRequest({action:"session"},c.signal);
      if(!session.ok||!validAccount(session.data.account)||session.data.account.id!==accountId){setError("Sesi tidak tersedia. Muat ulang iklan atau masuk kembali.");setReload(true);return;}
      const payload={action,listing_id:row.id,expected_status:row.status,expected_updated_at:row.updatedAt,confirm:true,...(edit?{title:title.trim(),description:description.trim(),price_idr:Number(price),category,district}:{})};
      const r=await fetch("/api/cabuci-seller-management",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:c.signal});
      const data:unknown=await r.json().catch(()=>null);
      if(!r.ok){setError(r.status===409?"Iklan telah berubah atau unggahan belum selesai. Muat ulang iklan.":r.status===401||r.status===403?"Sesi atau akses iklan tidak tersedia. Muat ulang iklan.":r.status===400?"Periksa kembali informasi iklan.":"Perubahan belum dapat dipastikan. Muat ulang iklan.");if(r.status!==400)setReload(true);return;}
      if(!isRecord(data)||data.ok!==true||data.id!==row.id||data.action!==action||data.status!==(edit?row.status:sold?"sold":"withdrawn")){setError("Perubahan belum dapat dipastikan. Muat ulang iklan.");setReload(true);return;}
      onSuccess(edit?"Perubahan iklan tersimpan.":sold?"Iklan ditandai terjual.":row.status==="draft"?"Draf dipindahkan ke Arsip.":"Iklan berhenti tayang dan dipindahkan ke Arsip.");
    }catch{setError("Perubahan belum dapat dipastikan. Muat ulang iklan.");setReload(true);}finally{window.clearTimeout(timer);lock.current=false;setBusy(false);}
  }
  return <Modal title={edit?(row.status==="draft"?"Edit draf":"Edit iklan"):label} onClose={()=>{if(!lock.current)onClose();}}><form className="space-y-3" onSubmit={submit}>
    {edit?<><ListingText value={title} onChange={setTitle} editing disabled={busy||reload} />
    <label className="block text-sm font-semibold">Harga (Rp)<input className={field} value={price} inputMode="numeric" onChange={e=>setPrice(e.target.value.replace(/\D/g,"").slice(0,15))} required disabled={busy||reload}/></label>
    <label className="block text-sm font-semibold">Kategori<select className={field} value={category} onChange={e=>setCategory(e.target.value)} required disabled={busy||reload}><option value="">Pilih kategori</option>{CATS.filter(c=>c.id!=="semua").map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
    <label className="block text-sm font-semibold">Lokasi<select className={field} value={district} onChange={e=>setDistrict(e.target.value)} required disabled={busy||reload}><option value="">Pilih lokasi</option>{SELLER_DISTRICT_TARGETS.map(d=><option key={d} value={d}>{DISTRICT_LABELS[d]}</option>)}</select></label>
    <ListingText multiline value={description} onChange={setDescription} editing disabled={busy||reload} /><p className="text-xs text-slate-500">Foto yang sudah tersimpan tidak berubah.</p></>:<><p className="break-words font-bold">{row.title}</p><p className="text-sm text-slate-600">{sold?"Barang akan ditandai terjual dan tidak lagi tampil di marketplace.":row.status==="draft"?"Draf akan dihapus dari daftar draf dan tidak bisa dilanjutkan. Riwayatnya dapat dilihat di Arsip.":"Iklan akan berhenti tayang di marketplace. Riwayatnya dapat dilihat di Arsip."} Pengaktifan kembali belum tersedia.</p></>}
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy||reload}/>Saya mengonfirmasi {edit?"perubahan ini":sold?"barang sudah terjual":row.status==="draft"?"penghapusan draf ini":"penghentian tayang iklan ini"}.</label>
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {reload?<button type="button" className={primary} disabled={busy} onClick={onRefresh}>Muat ulang iklan</button>:<button type="submit" className={primary} disabled={busy||!valid||!confirmed}>{busy?"Memproses…":label}</button>}
    <button type="button" className={secondary+" w-full"} disabled={busy} onClick={()=>reload?onRefresh():onClose()}>Batal</button>
  </form></Modal>;
}
// V13.2 — resume an existing draft without creating another listing or uploading again.
type ResumeDraft = {row:StudioRow;photos:{position:number;url:string;width:number;height:number}[];ready:boolean;pending:number;invalid:number};
function decodeResumeDraft(data:unknown,id:string):ResumeDraft {
  if(!isRecord(data)||data.ok!==true||data.owner_only!==true||!isRecord(data.listing))throw Error("Invalid draft");
  const d=data.listing, category=CATS.find(c=>c.id===d.category&&c.id!=="semua"), district=DISTRICT_TARGETS.find(x=>x===d.district);
  if(d.id!==id||d.status!=="draft"||typeof d.title!=="string"||typeof d.description!=="string"||typeof d.updated_at!=="string"||!Number.isFinite(Date.parse(d.updated_at))||!category||!district||typeof d.price_idr!=="number"||!Number.isSafeInteger(d.price_idr)||d.price_idr<1||d.price_idr>999999999999999||typeof d.photo_count!=="number"||!Number.isInteger(d.photo_count)||d.photo_count<0||d.photo_count>5||typeof d.pending_photo_count!=="number"||!Number.isInteger(d.pending_photo_count)||d.pending_photo_count<0||typeof d.invalid_photo_count!=="number"||!Number.isInteger(d.invalid_photo_count)||d.invalid_photo_count<0||typeof d.photo_ready!=="boolean"||!Array.isArray(d.photos)||d.photos.length+d.invalid_photo_count!==d.photo_count)throw Error("Invalid draft");
  const photos:ResumeDraft["photos"]=[];let previous=0;
  for(const p of d.photos){
    if(!isRecord(p)||typeof p.position!=="number"||!Number.isInteger(p.position)||p.position<=previous||p.position>5||typeof p.width_px!=="number"||!Number.isInteger(p.width_px)||p.width_px<1||p.width_px>1280||typeof p.height_px!=="number"||!Number.isInteger(p.height_px)||p.height_px<1||p.height_px>1280)throw Error("Invalid photo");
    const url="/api/cabuci-seller-draft?listing_id="+id+"&position="+p.position;
    if(p.image_url!==url)throw Error("Invalid photo URL");
    photos.push({position:p.position,url,width:p.width_px,height:p.height_px});previous=p.position;
  }
  const ready=photos.length>0&&photos[0].position===1&&d.pending_photo_count===0&&d.invalid_photo_count===0;
  if(ready!==d.photo_ready)throw Error("Invalid readiness");
  return {row:{id,title:d.title,description:d.description,price:d.price_idr,status:"draft",category:category.label,district:DISTRICT_LABELS[district],categoryId:category.id,districtId:district,updatedAt:d.updated_at,photoCount:d.photo_count,image:null},photos,ready,pending:d.pending_photo_count,invalid:d.invalid_photo_count};
}
async function resumeSession(accountId:string,signal:AbortSignal){
  const r=await accountRequest({action:"session"},signal).catch(()=>{throw Error("Layanan akun belum tersedia. Coba lagi.");});
  if(!r.ok||!validAccount(r.data.account)||r.data.account.id!==accountId)throw Error("Sesi tidak tersedia. Muat ulang atau masuk kembali.");
}
async function readResumeDraft(id:string,signal:AbortSignal){
  const r=await fetch("/api/cabuci-seller-draft?listing_id="+id,{credentials:"same-origin",cache:"no-store",signal}).catch(()=>{throw Error("Draf belum dapat dimuat. Coba lagi.");});
  if(!r.ok)throw Error(r.status===401||r.status===403?"Sesi atau akses draf tidak tersedia.":r.status===404?"Draf tidak lagi tersedia. Muat ulang Iklan Saya.":"Draf belum dapat dimuat.");
  try{return decodeResumeDraft(await r.json(),id);}catch{throw Error("Data draf belum dapat dimuat.");}
}
function ResumeDraftDialog({id,accountId,onClose,onEdit,onRefresh,onSuccess}:{id:string;accountId:string;onClose:()=>void;onEdit:(row:StudioRow)=>void;onRefresh:()=>void;onSuccess:(message:string)=>void}){
  const [draft,setDraft]=useState<ResumeDraft|null>(null),[attempt,setAttempt]=useState(0),[error,setError]=useState(""),[confirmed,setConfirmed]=useState(false),[loaded,setLoaded]=useState<number[]>([]),[broken,setBroken]=useState(false),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false);
  const lock=useRef(false),controller=useRef<AbortController|null>(null),alive=useRef(false);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
  useEffect(()=>{
    const c=new AbortController();let active=true;const timer=window.setTimeout(()=>c.abort(),45000);
    setDraft(null);setError("");setConfirmed(false);setLoaded([]);setBroken(false);setUncertain(false);
    void(async()=>{try{await resumeSession(accountId,c.signal);const d=await readResumeDraft(id,c.signal);await resumeSession(accountId,c.signal);if(active&&!c.signal.aborted)setDraft(d);else if(active)setError("Draf belum dapat dimuat.");}catch(e){if(active)setError(e instanceof Error?e.message:"Draf belum dapat dimuat.");}finally{window.clearTimeout(timer);}})();
    return()=>{active=false;window.clearTimeout(timer);c.abort();};
  },[id,accountId,attempt]);
  const canPublish=!!draft&&draft.ready&&!broken&&loaded.length===draft.photos.length&&confirmed&&!uncertain&&!busy;
  async function publish(){
    if(!canPublish||!draft||lock.current)return;
    lock.current=true;setBusy(true);setError("");const c=new AbortController();controller.current=c;const timer=window.setTimeout(()=>c.abort(),90000);let sent=false;
    try{
      await resumeSession(accountId,c.signal);const latest=await readResumeDraft(id,c.signal);
      if(JSON.stringify(latest)!==JSON.stringify(draft)){setError("Draf telah berubah. Muat ulang dan periksa kembali.");setUncertain(true);return;}
      sent=true;const r=await fetch("/api/cabuci-listing-publish",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"publish",listing_id:id,confirm:true}),signal:c.signal});
      const data:unknown=await r.json().catch(()=>null);
      if(!r.ok||!isRecord(data)||data.ok!==true||data.listing_id!==id||data.status!=="published"||typeof data.changed!=="boolean"||typeof data.published_at!=="string"||!Number.isFinite(Date.parse(data.published_at))){if(alive.current){setError("Penerbitan belum dapat dipastikan. Muat ulang Iklan Saya sebelum mencoba lagi.");setUncertain(true);}return;}
      if(alive.current)onSuccess("Iklan berhasil diterbitkan.");
    }catch(e){if(alive.current){setError(sent?"Penerbitan belum dapat dipastikan. Muat ulang Iklan Saya.":e instanceof Error?e.message:"Draf belum dapat diperiksa.");setUncertain(true);}}
    finally{window.clearTimeout(timer);controller.current=null;lock.current=false;if(alive.current)setBusy(false);}
  }
  return <Modal title="Lanjutkan draf" onClose={()=>{if(!lock.current)onClose();}}>
    {!draft&&!error&&<p role="status" className="text-sm text-slate-500">Memuat draf Anda…</p>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {draft&&<div className="space-y-3">
      <p className="text-xs font-semibold text-slate-500">Pratinjau iklan · Draf</p>
      <div className="grid grid-cols-2 gap-2">{draft.photos.map(p=><div key={attempt+":"+p.position} className="overflow-hidden rounded-xl bg-slate-100"><Image unoptimized loading="eager" src={p.url} alt={"Foto barang "+p.position} width={p.width} height={p.height} className="aspect-square w-full object-contain" onLoad={()=>setLoaded(old=>old.includes(p.position)?old:[...old,p.position])} onError={()=>setBroken(true)}/><p className="p-1 text-center text-xs text-slate-500">{p.position===1?"Foto utama":"Foto "+p.position}</p></div>)}</div>
      <p className="text-xs text-slate-600">{loaded.length}/{draft.row.photoCount} foto dimuat · Foto tetap tersimpan.</p>
      {(!draft.ready||broken)&&<p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{broken?"Foto belum dapat dimuat. Coba muat ulang.":"Foto belum siap diterbitkan. Selesaikan unggahan atau periksa foto terlebih dahulu."}</p>}
      <h3 className="break-words font-extrabold">{draft.row.title}</h3><p className="text-xl font-extrabold text-blue-700">{draft.row.price===null?"Harga belum diisi":fmtRp(draft.row.price)}</p><p className="text-xs text-slate-500">{draft.row.district} · {draft.row.category}</p><p className="whitespace-pre-wrap break-words text-sm">{draft.row.description}</p>
      <button type="button" className={secondary+" w-full"} disabled={busy||uncertain} onClick={()=>onEdit(draft.row)}>Edit informasi</button>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} disabled={busy||!draft.ready||broken||uncertain} onChange={e=>setConfirmed(e.target.checked)}/>Saya telah memeriksa informasi dan foto, serta ingin menerbitkan iklan ini.</label>
      <button type="button" className={primary} disabled={!canPublish} onClick={()=>void publish()}>{busy?"Memproses…":"Terbitkan iklan"}</button>
    </div>}
    {!busy&&((!draft&&!!error)||broken)?<button type="button" className={secondary+" w-full"} onClick={()=>setAttempt(n=>n+1)}>Coba lagi</button>:null}
    {uncertain&&<button type="button" className={secondary+" w-full"} disabled={busy} onClick={onRefresh}>Muat ulang Iklan Saya</button>}
    <button type="button" className={secondary+" w-full"} disabled={busy} onClick={onClose}>Tutup</button>
  </Modal>;
}

function CabuciPilotEntitlementV1521D3A({listingId}:{listingId:string}){
  const [status,setStatus]=useState<'loading'|'active'|'inactive'|'error'>('loading');
  const [until,setUntil]=useState('');
  useEffect(()=>{
    let alive=true; let expiryTimer:number|undefined; let running=false; let controller:AbortController|undefined;
    const refresh=async()=>{
      if(!alive||running)return;running=true;
      const c=new AbortController();controller=c;
      const timeout=window.setTimeout(()=>c.abort(),12000);
      try{
        const r=await fetch('/api/cabuci-promotion-entitlement?'+new URLSearchParams({listing_id:listingId}),{credentials:'same-origin',cache:'no-store',signal:c.signal});
        if(!r.ok)throw Error('unavailable'); const d=await r.json();
        if(!alive)return;
        if(d?.ok!==true||d.scope!=='preview'||d.listing_id!==listingId||d.authenticated!==true||d.sandbox_entitlement_only!==true||d.promotion_activated!==false||d.public_ranking_enabled!==false)throw Error('unavailable');
        if(expiryTimer!==undefined)window.clearTimeout(expiryTimer);
        if(d.entitlement_present===false||d.rank_level===0){setUntil('');setStatus('inactive');return;}
        const remaining=Date.parse(d.ends_at)-Date.parse(d.as_of);
        if(d.entitlement_present!==true||d.rank_level!==1||d.badge!=='SUNDUL'||!Number.isFinite(remaining)||remaining<=0||remaining>86400000)throw Error('unavailable');
        setUntil(d.ends_at);setStatus('active');
        expiryTimer=window.setTimeout(()=>{if(alive){setStatus('loading');void refresh();}},Math.max(1,remaining));
      }catch{if(alive){setUntil('');setStatus('error');}}finally{window.clearTimeout(timeout);running=false;}
    };
    void refresh();const interval=window.setInterval(()=>void refresh(),30000);
    const onFocus=()=>void refresh();window.addEventListener('focus',onFocus);
    return()=>{alive=false;controller?.abort();window.clearInterval(interval);if(expiryTimer!==undefined)window.clearTimeout(expiryTimer);window.removeEventListener('focus',onFocus);};
  },[listingId]);
  return <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600" role="status">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-bold text-slate-800">Status promosi</span><span className="text-slate-500">Uji coba</span></div>
    {status==='active'&&<><div className="mt-2 inline-flex rounded-md bg-amber-100 px-2 py-1 font-bold text-amber-800">↑ SUNDUL</div><p className="mt-2">Berlaku hingga {new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(until))} WIB</p></>}
    {status==='loading'&&<p className="mt-2">Memeriksa status…</p>}
    {status==='inactive'&&<p className="mt-2">Tidak ada promosi aktif.</p>}
    {status==='error'&&<p className="mt-2">Status belum dapat dimuat.</p>}
    <p className="mt-2 text-slate-500">Belum memengaruhi urutan iklan publik.</p>
  </div>;
}

const sellerPlans=[
  {code:"daily",label:"Sundul Harian",term:"24 jam",price:5000},
  {code:"weekly",label:"Prioritas Mingguan",term:"7 hari",price:35000},
  {code:"monthly",label:"Prioritas Bulanan",term:"1 bulan kalender",price:125000}
] as const;
function QrisSandbox({id,code,accountId}:{id:string;code:string;accountId:string}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [ready,setReady]=useState(false);
  const [blocked,setBlocked]=useState(false);
  const [resumeNonce,setResumeNonce]=useState<string|null>(null);
  const [intent,setIntent]=useState<QrisIntent|null>(null);
  const [order,setOrder]=useState<QrisOrder|null>(null);
  const lock=useRef(false);
  const alive=useRef(false);
  const generation=useRef(0);
  const sessionBlocked=useRef(false);
  const verification=useRef<AbortController|null>(null);

  function invalidateSession(permanent:boolean){
    generation.current++;
    verification.current?.abort();
    verification.current=null;

    setOrder(null);
    setResumeNonce(null);

    if(permanent){
      sessionBlocked.current=true;
      setBlocked(true);
      setIntent(null);
      setError("Sesi akun telah berubah. Buka kembali menu pembayaran.");
    }
  }

  async function verifyQrisSession(token:number){
    if(!alive.current||
       sessionBlocked.current||
       generation.current!==token||
       document.visibilityState!=="visible"){
      return false;
    }

    const controller=new AbortController();
    verification.current=controller;

    const timer=window.setTimeout(
      ()=>controller.abort(),10000
    );

    try{
      const result=await accountRequest(
        {action:"session"},controller.signal
      );

      if(controller.signal.aborted||
         !alive.current||
         generation.current!==token||
         sessionBlocked.current||
         document.visibilityState!=="visible"){
        return false;
      }

      if(!result.ok||
         !validAccount(result.data.account)||
         result.data.account.id.toLowerCase()!==accountId.toLowerCase()){
        invalidateSession(true);
        return false;
      }

      return true;
    }catch{
      if(alive.current&&generation.current===token){
        invalidateSession(true);
      }
      return false;
    }finally{
      window.clearTimeout(timer);
      if(verification.current===controller){
        verification.current=null;
      }
    }
  }

  useEffect(()=>{
    alive.current=true;
    sessionBlocked.current=false;
    generation.current++;

    const changed=()=>invalidateSession(true);

    const storageChanged=(event:StorageEvent)=>{
      if(event.key===QRIS_SESSION_KEY||event.key===null){
        changed();
      }
    };

    const conceal=()=>{
      invalidateSession(false);
    };

    const visibility=()=>{
      if(document.visibilityState!=="visible"){
        conceal();
      }
    };

    window.addEventListener(QRIS_SESSION_EVENT,changed);
    window.addEventListener("storage",storageChanged);
    window.addEventListener("blur",conceal);
    window.addEventListener("pagehide",conceal);
    document.addEventListener("visibilitychange",visibility);
    try{
      setIntent(readQrisIntent(accountId,id));
      setReady(true);
    }catch{
      setBlocked(true);
      setError("Data pembayaran belum dapat dibaca. Jangan membuat pembayaran baru.");
    }
    return()=>{
      alive.current=false;
      generation.current++;
      verification.current?.abort();
      verification.current=null;

      window.removeEventListener(QRIS_SESSION_EVENT,changed);
      window.removeEventListener("storage",storageChanged);
      window.removeEventListener("blur",conceal);
      window.removeEventListener("pagehide",conceal);
      document.removeEventListener("visibilitychange",visibility);
    };
  },[accountId,id]);

  useEffect(()=>{
    if(!order||order.state!=="pending"||
      order.checkoutExpired)return;

    function expire(){
      if(!order||Date.now()<order.expiresAt)return;

      setOrder(current=>{
        if(!current||
          current.id!==order.id||
          current.state!=="pending"||
          Date.now()<current.expiresAt){
          return current;
        }

        return {
          ...current,
          qr:null,
          checkoutExpired:true,
          reconciliationRequired:true
        };
      });

      setResumeNonce(null);
    }

    expire();

    const timer=window.setInterval(expire,1000);

    window.addEventListener("focus",expire);
    document.addEventListener(
      "visibilitychange",expire
    );

    return()=>{
      window.clearInterval(timer);
      window.removeEventListener("focus",expire);
      document.removeEventListener(
        "visibilitychange",expire
      );
    };
  },[order]);

  const chosen=sellerPlans.find(
    x=>x.code===(intent?.plan??code)
  );

  function message(e:unknown){
    const reason=e instanceof QrisClientError
      ?e.code:"reconciliation_required";

    switch(reason){
      case "checkout_locked":
        return "Pembayaran simulasi belum dibuka.";
      case "account_session_mismatch":
        return "Akun telah berubah. Silakan tutup dan buka kembali menu pembayaran.";
      case "login_required":
        return "Silakan masuk kembali untuk memeriksa pembayaran.";
      case "not_eligible":
      case "request_forbidden":
        return "Paket belum tersedia untuk iklan ini.";
      case "rate_limit":
        return "Terlalu banyak permintaan. Silakan coba kembali nanti.";
      case "order_unavailable":
        return "Pesanan belum ditemukan. Periksa kembali sebelum membuat pembayaran.";
      case "transaction_storage_unavailable":
      case "transaction_identity_mismatch":
        return "Data pembayaran belum dapat dipastikan. Jangan membuat pembayaran baru.";
      case "existing_order_requires_reconciliation":
      case "nonce_conflict":
        return "Selesaikan pesanan sebelumnya terlebih dahulu.";
      default:
        return "Status pembayaran belum dapat dipastikan. Jangan bayar ulang.";
    }
  }

  async function check(action:QrisAction){
    if(lock.current||!ready||blocked||!chosen||
       sessionBlocked.current||
       document.visibilityState!=="visible")return;

    const token=generation.current;

    const currentSession=()=>alive.current&&
      !sessionBlocked.current&&
      generation.current===token&&
      document.visibilityState==="visible";

    lock.current=true;
    setBusy(true);
    setError("");
    setOrder(null);
    const approvedResume=resumeNonce;
    setResumeNonce(null);

    let queriedNonce:string|null=null;

    try{
      if(!await verifyQrisSession(token)){
        if(currentSession()){
          setError("Sesi belum dapat diperiksa. Silakan coba kembali.");
        }
        return;
      }

      if(!currentSession())return;

      let current=readQrisIntent(accountId,id);

      if(action==="start"){
        if(current){
          if(current.nonce!==approvedResume){
            if(alive.current){
              setIntent(current);
              setError("Pesanan sebelumnya masih tersimpan. Silakan periksa status.");
            }
            return;
          }

          if(current.plan!==chosen.code){
            throw new QrisClientError(
              "existing_order_requires_reconciliation"
            );
          }
        }else{
          if(approvedResume){
            throw new QrisClientError(
              "transaction_identity_mismatch"
            );
          }

          current=await getOrCreateQrisIntent(
            accountId,id,chosen.code
          );
        }
      }

      if(!current){
        if(alive.current){
          setError("Belum ada pesanan untuk diperiksa.");
        }
        return;
      }

      if(!currentSession())return;

      queriedNonce=current.nonce;
      setIntent(current);

      const result=await requestQris(
        action,current
      );

      if(!currentSession())return;

      if(!await verifyQrisSession(token))return;

      if(currentSession()){
        setOrder(result);

        if(action==="status"&&
          result.state==="pending"&&
          !result.dispatchClaimed&&
          !result.checkoutExpired&&
          Date.now()<result.expiresAt&&
          !result.reconciliationRequired){
          setResumeNonce(current.nonce);
        }
      }

    }catch(e){
      if(currentSession()){
        setOrder(null);
        setError(message(e));

        if(e instanceof QrisClientError&&
          (e.code==="account_session_mismatch"||
           e.code==="login_required")){
          invalidateSession(true);
          return;
        }

        try{
          const stored=readQrisIntent(accountId,id);
          setIntent(stored);

          if(action==="status"&&
            stored&&
            queriedNonce!==null&&
            stored.nonce===queriedNonce&&
            e instanceof QrisClientError&&
            e.code==="order_unavailable"){
            setResumeNonce(stored.nonce);
            setError("Pesanan belum ditemukan. Anda dapat melanjutkan pembayaran dengan data transaksi yang sama.");
          }
        }catch{
          setBlocked(true);
          setResumeNonce(null);
        }
      }
    }finally{
      lock.current=false;
      if(alive.current)setBusy(false);
    }
  }

  if(!chosen)return null;

  return <section className="space-y-3 rounded-2xl border border-blue-200 bg-white p-3 text-sm">
    <p className="font-bold text-blue-900">Pembayaran QRIS</p>
    <p className="text-xs text-slate-600">Simulasi Midtrans. Tidak menggunakan uang asli atau mengubah peringkat iklan.</p>

    <div className="rounded-xl bg-slate-50 p-3">
      <p className="font-semibold">{chosen.label}</p>
      <p className="text-lg font-extrabold text-blue-900">{fmtRp(chosen.price)}</p>
      <p className="text-xs text-slate-600">{chosen.term}</p>
    </div>

    {intent&&intent.plan!==code&&
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
        Pesanan sebelumnya masih tersimpan untuk iklan ini.
      </p>
    }

    {!blocked&&order&&<div role="status" className="space-y-2">
      <p className="break-all text-xs text-slate-500">{order.id}</p>

      {order.state==="pending"&&
        !order.reconciliationRequired&&
        !order.checkoutExpired&&
        Date.now()<order.expiresAt&&
        order.qr&&<>
          <img
            src={order.qr}
            referrerPolicy="no-referrer"
            alt="QRIS simulasi Midtrans"
            width={224}
            height={224}
            className="mx-auto w-56 max-w-full bg-white p-2"
          />
          <input
            aria-label="URL QR simulator"
            readOnly
            value={order.qr}
            onFocus={e=>e.target.select()}
            className={field}
          />
          <p className="text-xs text-slate-600">
            Gunakan URL QR pada simulator Midtrans, lalu periksa status.
          </p>
        </>
      }

      {order.state==="pending"&&
        !order.reconciliationRequired&&
        !order.checkoutExpired&&
        Date.now()<order.expiresAt&&
        <p className="rounded-lg bg-amber-50 p-2 font-semibold text-amber-800">
          {order.dispatchClaimed
            ?"Menunggu pembayaran"
            :"Pesanan belum dikirim ke penyedia pembayaran"}
        </p>
      }

      {order.state==="paid"&&
        !order.reconciliationRequired&&
        <p className="rounded-lg bg-green-50 p-3 font-semibold text-green-800">
          Simulasi pembayaran berhasil. Promosi belum diaktifkan.
        </p>
      }

      {(order.reconciliationRequired||
        order.state==="review"||
        (order.state==="pending"&&order.checkoutExpired))&&
        <p className="rounded-lg bg-amber-50 p-3 text-amber-800">
          {order.checkoutExpired
            ?"Masa pembayaran telah berakhir. Periksa status sebelum melanjutkan."
            :"Pembayaran perlu diperiksa. Jangan bayar ulang."}
        </p>
      }

      {order.state==="closed"&&
        <p>Pesanan telah berakhir.</p>
      }

      {order.state==="reversed"&&
        <p>Pembayaran dibatalkan atau dikembalikan.</p>
      }
    </div>}

    {error&&<p role="alert" className="text-red-700">{error}</p>}

    {!ready&&!blocked&&
      <p role="status" className="text-xs text-slate-600">
        Memuat data pembayaran...
      </p>
    }

    {ready&&!blocked&&!intent&&
      <button
        type="button"
        className={primary+" w-full"}
        disabled={busy}
        onClick={()=>void check("start")}
      >
        {busy?"Memproses...":"Buat Pembayaran"}
      </button>
    }

    {ready&&!blocked&&intent&&
      resumeNonce===intent.nonce&&
      <button
        type="button"
        className={primary+" w-full"}
        disabled={busy}
        onClick={()=>void check("start")}
      >
        {busy?"Memproses...":"Lanjutkan Pembayaran"}
      </button>
    }

    {ready&&!blocked&&intent&&
      <button
        type="button"
        className={primary+" w-full"}
        disabled={busy}
        onClick={()=>void check("status")}
      >
        {busy?"Memeriksa...":"Periksa Status"}
      </button>
    }
  </section>;
}

function SellerPromotion({row,accountId,afterPublish=false}:{row:Pick<StudioRow,"id"|"title">;accountId:string;afterPublish?:boolean}){
  const [opened,open]=useState(false);
  const [index,select]=useState(0);
  const [attempt,retry]=useState(0);
  const [state,setState]=useState<"loading"|"ready"|"auth"|"short"|"unavailable"|"error">("loading");
  const [sandbox,setSandbox]=useState(false);
  const plan=sellerPlans[index];
  useEffect(()=>{
    if(!opened)return;
    const c=new AbortController();let alive=true;
    const timer=setTimeout(()=>c.abort(),15000);
    async function check(){
      try{
        const q=new URLSearchParams({listing_id:row.id,plan:plan.code});
        const r=await fetch("/api/cabuci-promotion-eligibility?"+q,{cache:"no-store",credentials:"same-origin",signal:c.signal});
        if(!alive)return;
        if(r.status===401||r.status===403){setState("auth");return;}
        if(!r.ok)throw Error();
        const d=await r.json();
        if(!alive)return;
        if(d?.ok!==true||d.scope!=="preview"||d.authenticated!==true||d.payment_authorized!==false||d.checkout_enabled!==false)throw Error();
        if(d.eligible===false){setState(d.code==="insufficient_remaining_life"?"short":"unavailable");return;}
        if(d.eligible!==true||d.plan!==plan.code||d.price_idr!==plan.price)throw Error();
        setSandbox(d.qris_sandbox===true);setState("ready");
      }catch{if(alive)setState("error");}
      finally{clearTimeout(timer);}
    }
    void check();
    return()=>{alive=false;clearTimeout(timer);c.abort();};
  },[opened,plan,row.id,attempt]);
  return <>
    <button type="button" className={primary} onClick={()=>{select(0);setState("loading");open(true);}}>Sundul &amp; Prioritas</button>
    {opened&&<Modal title="Promosikan iklan" onClose={()=>open(false)}>
      <p className="break-words text-sm font-semibold">{row.title}</p>
      {!sandbox&&<CabuciPilotEntitlementV1521D3A listingId={row.id}/>}
      <p className="text-xs text-slate-600">Pilih paket untuk memeriksa ketersediaannya.</p>
      <div role="group" aria-label="Paket promosi" className="space-y-2">
      {sellerPlans.map((p,i)=><button key={p.code} type="button" aria-pressed={index===i}
        className={"flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-sm "+(i===index?"border-blue-600 bg-blue-50 text-blue-900":"border-slate-200 bg-white")}
        onClick={()=>{if(index!==i){setState("loading");select(i);}}}>
        <span><strong className="block">{p.label}</strong><span className="text-xs">{p.term}</span></span>
        <span className="shrink-0 text-right font-bold">{fmtRp(p.price)}{index===i&&<span className="block text-xs font-medium text-blue-700">✓ Dipilih</span>}</span>
      </button>)}</div>
      <p className="rounded-xl bg-slate-50 p-3 text-sm" role="status">
        {state==="loading"?"Memeriksa paket…":state==="auth"?"Sesi berakhir. Silakan masuk kembali.":state==="error"?"Ketersediaan belum dapat diperiksa.":state==="short"?"Sisa masa tayang terlalu singkat untuk paket ini.":state==="unavailable"?"Paket ini belum tersedia untuk iklan Anda.":sandbox?"Iklan memenuhi syarat untuk simulasi QRIS.":"Iklan memenuhi syarat. Pembayaran belum dibuka. Tidak ada biaya atau perubahan posisi iklan."}
      </p>
      {sandbox&&state==="ready"&&<QrisSandbox key={accountId+":"+row.id+":"+plan.code} accountId={accountId} id={row.id} code={plan.code}/>}
      {state==="error"&&<button type="button" className={secondary} onClick={()=>{setState("loading");retry(n=>n+1);}}>Coba lagi</button>}
      <button type="button" className={secondary+" w-full"} onClick={()=>open(false)}>{afterPublish?"Tutup":"Kembali ke Iklan Saya"}</button>
    </Modal>}
  </>;
}

function SellerStudioPanel({accountId,onOpen,onSignIn,onChanged,onCompose,onBusiness,resumable=false}:{
  onBusiness?:()=>void;onCompose?:(show:true|"empty")=>void;resumable?:boolean;accountId:string;onOpen:(id:string)=>void;onSignIn:()=>void;onChanged:()=>void}){
  const draftsOnly=!!onCompose;
  const [expanded,setExpanded]=useState(draftsOnly);
  const [status,setStatus]=useState<StudioStatus|"">(draftsOnly?"draft":"");
  const [pages,setPages]=useState<(StudioCursor|null)[]>([null]);
  const [attempt,setAttempt]=useState(0);
  const [result,setResult]=useState<ReturnType<typeof decodeStudio>|null>(null);
  const [state,setState]=useState<"loading"|"ready"|"error"|"auth">("loading");
  const [manage,setManage]=useState<{row:StudioRow;action:StudioAction}|null>(null);
  const [manageNotice,setManageNotice]=useState("");
  const [resumeId,setResumeId]=useState<string|null>(null);
  const cursor=pages[pages.length-1];
  useEffect(()=>{
    if(!expanded)return;
    const c=new AbortController();let active=true;const timer=window.setTimeout(()=>c.abort(),45000);
    setResult(null);setState("loading");
    const check=async()=>{const r=await accountRequest({action:"session"},c.signal);if(r.status===401||r.status===403)return false;if(!r.ok||!validAccount(r.data.account))throw new Error("Session unavailable");return r.data.account.id===accountId;};
    void(async()=>{try{
      if(!await check()){if(active)setState("auth");return;}
      const params=new URLSearchParams({limit:"20"});if(status)params.set("status",status);if(cursor){params.set("before_at",cursor.before_at);params.set("before_id",cursor.before_id);}
      const r=await fetch("/api/cabuci-seller-studio?"+params.toString(),{credentials:"same-origin",cache:"no-store",signal:c.signal});
      if(r.status===401||r.status===403){if(active)setState("auth");return;}if(!r.ok)throw new Error("Inventory unavailable");
      const decoded=decodeStudio(await r.json(),status);
      if(!await check()){if(active)setState("auth");return;}
      if(!active)return;if(c.signal.aborted)throw new Error("Timeout");setResult(decoded);setState("ready");
    }catch{if(active){setResult(null);setState("error");}}finally{window.clearTimeout(timer);}})();
    return()=>{active=false;window.clearTimeout(timer);c.abort();};
  },[expanded,accountId,status,cursor,attempt]);
  function reset(){setResult(null);setState("loading");setPages([null]);}
  useEffect(()=>{
    if(onCompose&&state==="ready"&&result&&!result.items.length&&pages.length===1&&!manageNotice)onCompose("empty");
  },[onCompose,state,result,pages.length,manageNotice]);
  function toggle(){reset();setStatus("");setManageNotice("");setExpanded(v=>!v);}
  function refreshManagement(message=""){setResumeId(null);setManage(null);setManageNotice(message);if(message&&manage?.action==="withdraw"&&!status)setStatus(manage.row.status);reset();setAttempt(n=>n+1);onChanged();}
  return <section className="space-y-3 rounded-2xl border border-slate-200 p-3">
    {draftsOnly?<div className="space-y-3">
      <h2 className="text-lg font-extrabold text-slate-900">Draf saya</h2>
      {state!=="auth"&&<button type="button" className={secondary+" w-full"} onClick={()=>onCompose?.(true)}>
        {resumable?"Lanjutkan isian baru":"+ Buat iklan baru"}
      </button>}
    </div>:<button type="button" className="flex w-full items-center justify-between gap-2 text-left" aria-expanded={expanded} onClick={toggle}><span className="font-extrabold text-slate-800">Iklan Saya</span><span className="text-xs font-semibold text-blue-700">{expanded?"Tutup":"Lihat iklan →"}</span></button>}
    {expanded&&<>
      {onBusiness&&<button type="button" onClick={onBusiness} className="w-full rounded-xl bg-blue-50 p-3 text-left text-sm font-semibold text-blue-800">Pasang Iklan Bisnis →<span className="block text-xs font-normal">Banner, Opening, Floating dan iklan di beranda</span></button>}
      {manageNotice&&<p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{manageNotice}</p>}
      {!draftsOnly&&<div className="flex flex-wrap gap-2" aria-label="Filter status iklan">{(["","published","draft","sold","withdrawn","held"] as const).map(s=><button key={s||"all"} type="button" aria-pressed={status===s} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status===s?"bg-blue-600 text-white":"bg-slate-100 text-slate-700"}`} onClick={()=>{if(s===status)return;setManageNotice("");reset();setStatus(s);}}>{s?STUDIO_STATUS[s]:"Semua"}</button>)}</div>}
      {state==="loading"&&<p role="status" className="py-4 text-center text-sm text-slate-500">{draftsOnly?"Memuat draf…":"Memuat iklan Anda…"}</p>}
      {state==="auth"&&<><p role="status" className="text-sm text-slate-600">Silakan masuk kembali untuk melihat iklan Anda.</p><button type="button" className={primary} onClick={()=>{if(!draftsOnly)toggle();onSignIn();}}>Masuk kembali</button></>}
      {state==="error"&&<><p role="alert" className="text-sm text-slate-600">{draftsOnly?"Draf belum dapat dimuat.":"Iklan belum dapat dimuat."}</p><button type="button" className={secondary} onClick={()=>{setResult(null);setState("loading");setAttempt(n=>n+1);}}>Coba lagi</button></>}
      {state==="ready"&&result&&<>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>{result.items.length} {draftsOnly?"draf":"iklan"} · Halaman {pages.length}</span><button type="button" className="font-semibold text-blue-700" onClick={()=>{setResult(null);setState("loading");setPages([null]);setAttempt(n=>n+1);}}>Muat ulang</button></div>
        {!result.items.length&&<p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">{draftsOnly?"Belum ada draf tersimpan.":"Belum ada iklan pada status ini."}</p>}
        {result.items.map(row=><article key={row.id} className="space-y-2 rounded-xl border border-slate-200 p-3"><div className="flex items-start gap-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{/* CABUCI_PRIVATE_DRAFT_THUMB_V133 */}{row.status==="draft"&&row.photoCount>0?<Photo key={row.id+":draft:"+row.updatedAt} src={"/api/cabuci-seller-draft?listing_id="+encodeURIComponent(row.id)+"&position=1&size=thumb"} alt={row.title} className="h-full w-full object-cover"/>:row.image?<Photo key={row.image} src={row.image} alt={row.title} className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-xs text-slate-500">{row.photoCount} foto</div>}</div><div className="min-w-0 flex-1 space-y-1"><h3 className="break-words text-sm font-bold">{row.title}</h3><p className="text-sm font-extrabold text-blue-700">{row.price===null?"Harga belum diisi":fmtRp(row.price)}</p><p className="break-words text-xs text-slate-500">{[row.district,row.category].filter(Boolean).join(" · ")}</p><p className={`text-xs font-semibold ${row.status==="published"?"text-green-700":"text-slate-600"}`}>{STUDIO_STATUS[row.status]} · {row.photoCount} foto</p></div></div>{row.status==="published"&&<button type="button" className={`${secondary} w-full`} onClick={()=>onOpen(row.id)}>Lihat iklan</button>}{row.status==="published"&&null}{draftsOnly?<div className="grid grid-cols-2 gap-2">
          <button type="button" className={primary} onClick={()=>setManage({row,action:"edit"})}>Edit draf</button>
          <button type="button" className={secondary} onClick={()=>setResumeId(row.id)}>Lanjutkan draf</button>
        </div>:<>{row.status==="draft"&&<button type="button" className={primary} onClick={()=>setResumeId(row.id)}>Lanjutkan draf</button>}{(row.status==="draft"||row.status==="published")&&<div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} onClick={()=>setManage({row,action:"edit"})}>{row.status==="draft"?"Edit draf":"Edit iklan"}</button>{row.status==="published"&&<button type="button" className={secondary} onClick={()=>setManage({row,action:"sold"})}>Tandai terjual</button>}</div>}</>}
          {(row.status==="draft"||row.status==="published")&&<button type="button" className="min-h-11 w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700" onClick={()=>setManage({row,action:"withdraw"})}>{row.status==="draft"?"Hapus draf":"Hapus iklan"}</button>}
        </article>)}
        {(pages.length>1||result.next)&&<div className="flex justify-between gap-2"><button type="button" className={secondary} disabled={pages.length===1} onClick={()=>{setResult(null);setState("loading");setPages(p=>p.slice(0,-1));}}>Sebelumnya</button><button type="button" className={secondary} disabled={!result.next} onClick={()=>{const n=result.next;if(!n)return;setResult(null);setState("loading");setPages(p=>[...p,n]);}}>Berikutnya</button></div>}
      </>}
    </>}
    {resumeId&&<ResumeDraftDialog key={accountId+":"+resumeId} id={resumeId} accountId={accountId} onClose={()=>setResumeId(null)} onEdit={row=>{setResumeId(null);setManage({row,action:"edit"});}} onRefresh={()=>refreshManagement()} onSuccess={refreshManagement}/>}
    {manage&&<StudioManageDialog key={manage.row.id+":"+manage.action} row={manage.row} action={manage.action} accountId={accountId} onClose={()=>setManage(null)} onRefresh={()=>refreshManagement()} onSuccess={refreshManagement}/>}
  </section>;
}

export default function CabuciApp() {
  const [desktopView, setDesktopView] = useState(false);
  useEffect(() => {
    setDesktopView(
      new URLSearchParams(window.location.search).get("view") === "desktop"
    );
  }, []);

  useCabuciSoundUnlock();
  const [homeLayout,setHomeLayout]=useState(DEFAULT_LAYOUT);
  useEffect(()=>{const c=new AbortController();fetch('/api/cabuci-layout',{signal:c.signal,credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(d=>{if(!c.signal.aborted&&d?.ok===true&&validLayout(d.config))setHomeLayout(d.config);}).catch(()=>{});return()=>c.abort();},[]);
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [smartSection,setSmartSection]=useState<SmartSection>("radar");
  // V13.1 STEP 04C.3: OTP for existing staging accounts; no legacy chat or publishing calls.
  const [gate, setGate] = useState<Gate>(null);
  const [showCommercialInquiry,setShowCommercialInquiry]=useState(false);
  const businessPanel=useRef<HTMLDivElement>(null);
  function openBusiness(){
    setShowCommercialInquiry(true);
    requestAnimationFrame(()=>businessPanel.current?.scrollIntoView({block:"start"}));
  }
  const [authIntent,setAuthIntent]=useState<AccountIntent|null>(null);
  const [account,setAccount]=useState<Account|null>(null);
  const [accountLoading,setAccountLoading]=useState(true);
  const [accountUnavailable,setAccountUnavailable]=useState(false);
  const [logoutBusy,setLogoutBusy]=useState(false);
  const logoutLock=useRef(false);
  const [favorites, saveFavorites] = useLocalData("batamgo_fav_v1", emptyFav, isFavorites);
  const [radars, saveRadars] = useLocalData("cabuci_radars_v1", emptyRadars, isRadars);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [feedSeed, setFeedSeed] = useState(0);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [slotPolicy, setSlotPolicy] = useState<Readonly<SlotPolicy>>(DEFAULT_SLOT_POLICY);
  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAd, setSelectedAd] = useState<HybridItem | null>(null);
  const [liveDetailId,setLiveDetailId] = useState<string|null>(null);
  const [listingChat,setListingChat]=useState<ChatListingContext|null>(null);
  const [openedListingChat,setOpenedListingChat]=useState<OpenedListingChat|null>(null);
  useEffect(()=>{
    function syncDetail() {
      const q = new URLSearchParams(window.location.search);
      const values = q.getAll("listing");
      const id = values.length===0 ? null : values.length===1 ? values[0].toLowerCase() : "";
      setLiveDetailId(id);setListingChat(null);setOpenedListingChat(null);
      if (id!==null) {setSelectedAd(null);setGate(null);setActiveTab("home");setOnlyFavorites(false);}
    }
    syncDetail();window.addEventListener("popstate",syncDetail);
    return ()=>window.removeEventListener("popstate",syncDetail);
  },[]);
  function openListing(ad: HybridItem) {
    if (isDemoListing(ad)) {setSelectedAd(ad);return;}
    if (!marketplaceUuid(ad.id)) return;
    setSelectedAd(null);
    const url = new URL(window.location.href);url.searchParams.set("listing",ad.id);url.searchParams.delete("via");
    window.history.pushState(null,"",url.href);setLiveDetailId(ad.id);
  }
  function closeLiveDetail() {
    const url = new URL(window.location.href);url.searchParams.delete("listing");url.searchParams.delete("via");
    window.history.replaceState(null,"",url.href);setLiveDetailId(null);
  }
  const [radarKeyword, setRadarKeyword] = useState("");
  const [radarDistrict, setRadarDistrict] = useState("Semua Batam");
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState<Exclude<Category, "semua">>("properti");
  const [newDistrict, setNewDistrict] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const sellJobRef = useRef<{
    listingId: string;
    photoIds: string[];
    owner: string;
    signature: string;
  } | null>(null);
  const sellSavingRef = useRef(false);
  const sellAbortRef = useRef<AbortController | null>(null);
  const [sellLocked, setSellLocked] = useState(false);
  const [sellSaved, setSellSaved] = useState(false);
  const [publishedOffer,setPublishedOffer]=useState<{id:string;title:string;owner:string}|null>(null);
  const [sellPublished, setSellPublished] = useState(false);
  const [sellConfirmed, setSellConfirmed] = useState(false);
  const [sellPublishing, setSellPublishing] = useState(false);
  const [sellPublishMessage, setSellPublishMessage] = useState("");
  const [sellPreviewIndex, setSellPreviewIndex] = useState(0);
  const sellPublishRef = useRef(false);
  const [sellProgress, setSellProgress] = useState("");
  const [sellUploaded, setSellUploaded] = useState(0);
  const [draftOwner,setDraftOwner]=useState<string|null>(null);
  const draftOwnerRef=useRef<string|null>(null);
  const [showNewListing,setShowNewListing]=useState<boolean|"empty">(false);
  const [sellVisit,setSellVisit]=useState(0);
  const hasNewInput=!!(newTitle||newPrice||newDesc||newDistrict||newCategory!=="properti"||previews.length);
  function clearSellDraft(){
    setShowNewListing(false);
    draftRead.current?.abort();draftRead.current=null;
    setEditRow(null);setEditLoading(false);setDraftNeedsSync(false);
    sellAbortRef.current?.abort();
    sellAbortRef.current = null;
    sellPublishRef.current = false;
    sellJobRef.current = null;
    setSellLocked(false);
    setSellSaved(false);
    setSellPublished(false);setPublishedOffer(null);
    setSellConfirmed(false);
    setSellPublishing(false);
    setSellPublishMessage("");
    setSellPreviewIndex(0);
    setSellProgress("");
    setSellUploaded(0);
    draftOwnerRef.current=null;setDraftOwner(null);setPreviews([]);setNewTitle("");setNewPrice("");setNewDesc("");setNewCategory("properti");setNewDistrict("");
  }
  function claimSellDraft(id:string){
    if(draftOwnerRef.current!==id){clearSellDraft();draftOwnerRef.current=id;setDraftOwner(id);}
  }
  const sellAuthorized=!!account&&draftOwner===account.id&&!accountLoading&&!logoutBusy;

  const [showLegal, setShowLegal] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Hydration-safe: initialize once per mount, never reroll on scrolling or favorite changes.
    setFeedSeed(Math.floor(Math.random() * 4294967296));
    // Server is authoritative: paused/archived promos never fall back to static V11 campaigns.
    void api("/api/cabuci-ads", undefined, signal).then(data=>{
      if (!signal.aborted && Array.isArray(data.campaigns) && data.campaigns.every(validCampaign)) {
        setCampaigns(data.campaigns.filter(c=>activeCampaign(c)));
        if(validSlotPolicy(data.slot_policy)) setSlotPolicy(data.slot_policy);
      }
    }).catch(()=>{ /* catalog remains available; advertising fails closed */ });
    const timer = window.setInterval(() => setSpotlightIdx((i) => (i + 1) % 1000000), 4000);
    // Preserve the session seed and current feed ordering; refresh only existing campaign metadata in staging.
    let refreshing=false;
    const liveTimer=location.origin==='https://batam-go-app-git-mobile-batam-go.vercel.app'?window.setInterval(()=>{
      if(document.hidden||refreshing||signal.aborted)return;refreshing=true;
      void api('/api/cabuci-ads',undefined,signal).then(data=>{
       if(signal.aborted||!Array.isArray(data.campaigns)||!data.campaigns.every(validCampaign))return;
       const fresh=new Map<string,Campaign>(data.campaigns.filter(c=>activeCampaign(c)).map(c=>[c.id,c]));
       setCampaigns(prev=>prev.flatMap(c=>{const v=fresh.get(c.id);return v?[{...v,mm:getMm(v)}]:[];}));
      }).catch(()=>{}).finally(()=>{refreshing=false;});
    },30000):undefined;
    return () => { controller.abort(); window.clearInterval(timer); if(liveTimer!==undefined)window.clearInterval(liveTimer); };
  }, []);
  useEffect(() => {
    const now=Date.now(); const ends=campaigns.flatMap(c=>c.ends_at ? [Date.parse(c.ends_at)] : []).filter(t=>Number.isFinite(t));
    if (!ends.length) return;
    const delay=Math.max(0, Math.min(2147483000, Math.min(...ends)-now+50));
    const timer=window.setTimeout(()=>setCampaigns(prev=>prev.filter(c=>activeCampaign(c))),delay);
    return ()=>window.clearTimeout(timer);
  },[campaigns]);

  const accountTabOpen=activeTab==="account";
  useEffect(()=>{if(!accountLoading&&openedListingChat&&account?.id!==openedListingChat.accountId)setOpenedListingChat(null);},[accountLoading,account?.id,openedListingChat]);
  useEffect(()=>{
    if(authIntent||logoutBusy||gate==="chat-check")return;
    if(window.location.origin!==ACCOUNT_ORIGIN){setAccountLoading(false);setAccountUnavailable(true);return;}
    const c=new AbortController();setAccountLoading(true);
    void accountRequest({action:"session"},c.signal).then(r=>{
      if(c.signal.aborted)return;
      setAccount(r.ok&&validAccount(r.data.account)?r.data.account:null);
      setAccountUnavailable(!(r.ok&&validAccount(r.data.account))&&r.status!==401);
    }).catch(()=>{if(!c.signal.aborted){setAccount(null);setAccountUnavailable(true);}}).finally(()=>{if(!c.signal.aborted)setAccountLoading(false);});
    return()=>c.abort();
  },[authIntent,logoutBusy,accountTabOpen,gate==="chat-check"]);
  function beginAuthentication(intent:AccountIntent){
    if(logoutLock.current||authIntent)return;
    setSelectedAd(null);setGate(null);setNotice(null);setAuthIntent(intent);
  }
  function finishAuthentication(a:Account){
    setAccount(a);setAccountUnavailable(false);setAccountLoading(false);
    const intent=authIntent;setAuthIntent(null);setOnlyFavorites(false);
    if(intent==="chat-entry"){setGate("chat-check");}
    else if(intent==="sell-entry"||intent==="sell"){
      const sameDraft=draftOwnerRef.current===a.id;
      if(intent==="sell-entry"){
        // A completed upload can be reopened from the server. Keep unfinished uploads intact.
        if(sameDraft&&sellSaved&&!sellPublishing&&!sellPublishRef.current&&!editRow&&!editLoading)clearSellDraft();
        setShowNewListing(false);
        setSellVisit(v=>v+1);
      }
      claimSellDraft(a.id);setGate(intent==="sell"&&sameDraft?"sell":null);setActiveTab("sell");
      window.scrollTo({top:0,behavior:"auto"});
    }
    else if(intent==="account"){setActiveTab(activeTab==="radar"?"radar":"account");}
  }
  async function logoutAccount(){
    if(logoutLock.current)return;logoutLock.current=true;setLogoutBusy(true);setNotice(null);
    try{const r=await accountRequest({action:"logout"});const session=await accountRequest({action:"session"});
      if(!r.ok||session.status!==401){setNotice({text:"Belum dapat keluar. Coba lagi.",error:true});return;}
      setAccount(null);setAuthIntent(null);setGate(null);setSelectedAd(null);setOpenedListingChat(null);setListingChat(null);clearSellDraft();setActiveTab("account");
      setNotice({text:r.data.remote_logout_confirmed===false?"Anda telah keluar dari perangkat ini.":"Anda sudah keluar.",error:false});
    }catch{setNotice({text:"Koneksi terganggu. Coba lagi.",error:true});}finally{logoutLock.current=false;setLogoutBusy(false);}
  }

  // Verify the current account before every inbox entry. Thread consent remains server-enforced.
  const chatChecking=gate==="chat-check";
  useEffect(()=>{
    if(!chatChecking)return;
    const c=new AbortController();
    if(window.location.origin!==ACCOUNT_ORIGIN){setAccount(null);setGate("chat-unavailable");return;}
    void accountRequest({action:"session"},c.signal).then(r=>{
      if(c.signal.aborted)return;
      const decision=chatSessionOutcome(r);
      setAccount(decision.account);setAccountLoading(false);setAccountUnavailable(decision.next==="chat-unavailable");
      if(decision.next==="inbox"){
        setGate(null);setOnlyFavorites(false);setNotice(null);setActiveTab("chat");
        window.scrollTo({top:0,behavior:"auto"});
      }else setGate(decision.next);
    }).catch(()=>{
      if(!c.signal.aborted){setAccount(null);setAccountLoading(false);setAccountUnavailable(true);setGate("chat-unavailable");}
    });
    return()=>c.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[gate,chatChecking]);

  // A guest must never remain on the private inbox tab.
  useEffect(()=>{
    if(activeTab==="chat"&&!accountLoading&&!account&&!authIntent){
      setActiveTab("home");setGate("chat-login");
    }
  },[activeTab,accountLoading,account,authIntent]);

  // FIX03: selling form is private from entry onward; fail closed on session loss.
  useEffect(()=>{
    if(!accountLoading&&!authIntent&&draftOwnerRef.current!==null&&account?.id!==draftOwnerRef.current){clearSellDraft();}
    if(activeTab==="sell"&&!accountLoading&&!authIntent&&(!account||draftOwner!==account.id)){
      setActiveTab("home");setGate(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[activeTab,accountLoading,account,authIntent,draftOwner]);
  const sellAccountId=account?.id;
  useEffect(()=>{
    if(activeTab!=="sell"||!sellAccountId||draftOwner!==sellAccountId||authIntent||logoutBusy)return;
    let controller:AbortController|null=null;
    const verifySellSession=()=>{
      if(controller)return;
      const c=new AbortController();controller=c;
      void accountRequest({action:"session"},c.signal).then(r=>{
        if(c.signal.aborted)return;
        if(!r.ok||!validAccount(r.data.account)||r.data.account.id!==sellAccountId){
          clearSellDraft();setAccount(null);setAccountLoading(false);setAccountUnavailable(r.status!==401&&r.status!==403);setActiveTab("home");setGate(null);
        }
      }).catch(()=>{
        if(!c.signal.aborted){clearSellDraft();setAccount(null);setAccountLoading(false);setAccountUnavailable(true);setActiveTab("home");setGate(null);}
      }).finally(()=>{if(controller===c)controller=null;});
    };
    const timer=window.setInterval(verifySellSession,30000);
    window.addEventListener("focus",verifySellSession);
    return()=>{controller?.abort();window.clearInterval(timer);window.removeEventListener("focus",verifySellSession);};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[activeTab,sellAccountId,draftOwner,authIntent,logoutBusy]);

  const discoveryActive = activeTab === "home" || activeTab === "favorites";
  const districtFilter = selectedDistrict === ALL_DISTRICT ? null : marketplaceDistrict(selectedDistrict);
  const invalidDistrict = selectedDistrict !== ALL_DISTRICT && !districtFilter;
  const feedQuery = useMemo(() => {
    if (!discoveryActive || invalidDistrict) return null;
    const q = new URLSearchParams({limit:"20"});
    if (selectedCategory !== "semua") q.set("category", selectedCategory);
    if (districtFilter) q.set("district", districtFilter);
    if (searchQuery.trim()) q.set("q", searchQuery.trim().slice(0,120));
    return q.toString();
  }, [discoveryActive, invalidDistrict, selectedCategory, districtFilter, searchQuery]);
  const marketplace = useMarketplaceFeed(feedQuery,account?.id??"guest");
  const seedAds = useMemo(() => filterDemoAds(searchQuery, selectedDistrict, selectedCategory, onlyFavorites, favorites), [searchQuery, selectedDistrict, selectedCategory, onlyFavorites, favorites]);
  const filteredAds = useMemo<HybridItem[]>(() => {
    const live = onlyFavorites ? marketplace.items.filter(ad => favorites.includes(ad.id)) : marketplace.items;
    // Favorites retain their saved examples regardless of feed transition.
    const seeds = onlyFavorites ? seedAds : seedAds.slice(0, hybridSeedLimit(marketplace.items.length));
    return [...live, ...seeds];
  }, [marketplace.items, seedAds, onlyFavorites, favorites]);
  const showFeedPromos = activeTab === "home" && !onlyFavorites && !searchQuery.trim();
  const audienceContext=useMemo(()=>adContext(canonicalDistrict(selectedDistrict),selectedCategory),[selectedDistrict,selectedCategory]);
  // Capture counts when context or eligible inventory changes, not while scrolling.
  const eligibleCampaigns=useMemo(()=>{if(!campaigns.length)return [];const counts=readCapCounts();return campaigns.filter(c=>ready11(c)&&matchesAudience(c,audienceContext)&&(!(c.frequency_cap??0)||(counts[c.id]??0)<(c.frequency_cap??0)));},[campaigns,audienceContext,feedSeed,showFeedPromos]);
  const feedCampaigns = useMemo(()=>eligibleCampaigns.filter(c=>c.format!=="top").map(asPromo),[eligibleCampaigns]);
  const topCampaign = useMemo(()=>chooseCampaigns(eligibleCampaigns.filter(c=>c.format==="top").map(c=>({...c,relevanceWeight:audienceWeight(c)})), 1, feedRandom(feedSeed ^ 0x35a827))[0], [eligibleCampaigns,feedSeed]);
  const material7=useTopMaterial(topCampaign);
  const topVisibilityRef=useAdVisibility<HTMLButtonElement>(topCampaign?.id,Boolean(showFeedPromos&&topCampaign&&(material7||topCampaign.id==="top-original"||topCampaign.image_hash||topCampaign.slider||getMm(topCampaign))),audienceContext,topCampaign?.frequency_cap??0);
  const homeFeed = useMemo(() => buildHomeFeed(filteredAds, showFeedPromos, feedSeed, feedCampaigns, slotPolicy), [filteredAds, showFeedPromos, feedSeed, feedCampaigns, slotPolicy]);
  const compactWidths = useMemo(() => compactFeedWidths(homeFeed, feedSeed), [homeFeed, feedSeed]);
  const prios = filteredAds.filter(isDemoListing).filter(a => a.isPriority);
  const spot = filteredAds.find(a => !isDemoListing(a)) ?? (prios.length ? prios[spotlightIdx % prios.length] : null);
  const tell = (text: string, error = false) => setNotice({ text, error });
  async function run(name: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(name); setNotice(null);
    try { await action(); } catch (error) { tell(errorText(error), true); } finally { setBusy(null); }
  }
  const promoResults=useRef<HTMLHeadingElement>(null);
  const [promoVisit,setPromoVisit]=useState(0);
  useEffect(()=>{
    if(!promoVisit)return;
    const heading=promoResults.current;
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start",behavior:"instant"});
  },[promoVisit]);
  function activateTopPromo(button:HTMLButtonElement,c:Campaign){ void button; trackAd(c.id,"click",audienceContext); openCabuciDetail("feed",c.id); }
  function activateFeedPromo(target: PromoTarget) {
    if (busy) return;
    if (target.tab === "spotlight") { if (spot) openListing(spot); else tell("Belum ada iklan pilihan."); return; }
    if (target.tab === "home") { setSelectedCategory(target.category); setSearchQuery(""); changeTab("home"); setPromoVisit(n=>n+1); }
    else changeTab(target.tab);
  }
  useEffect(()=>{
    function openGuide(ev:Event){
      const name=(ev as CustomEvent).detail;
      if(name==="radar")changeTab("radar");
      if(name==="favorit")changeTab("favorites");
      if(name==="belanja"){setSearchQuery("");setSelectedCategory("semua");setSelectedDistrict(ALL_DISTRICT);changeTab("home");window.scrollTo({top:0,behavior:"auto"})}
    }
    window.addEventListener("cabuci-r6-guide",openGuide);
    return ()=>window.removeEventListener("cabuci-r6-guide",openGuide);
  });
  function changeTab(tab: TabType, section: SmartSection = "radar") {
    if (busy) return;
    if (tab === "radar") setSmartSection(section);
    setOpenedListingChat(null);setListingChat(null);
    if (tab === "sell") {
      if(logoutLock.current||authIntent||gate)return;
      // AccountGate always asks the server before returning an account.
      beginAuthentication("sell-entry");return;
    }
    if (tab === "chat") {
      if(logoutLock.current||authIntent||gate)return;
      setSelectedAd(null);setNotice(null);
      if(activeTab==="chat")setActiveTab("home");
      setGate("chat-check");return;
    }
    setOnlyFavorites(tab === "favorites");
    if (tab === "favorites") { setSearchQuery(""); setSelectedCategory("semua"); setSelectedDistrict("Semua Batam"); }
    setActiveTab(tab); setSelectedAd(null); setNotice(null);
    if (tab !== activeTab) window.scrollTo({ top: 0, behavior: "auto" });
  }
  function toggleFavorite(id: string) {
    try { saveFavorites(favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]); }
    catch (error) { tell(errorText(error), true); }
  }
  function addRadar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const keyword = radarKeyword.trim();
    if (!keyword) return;
    if (radars.some((r) => r.keyword.toLowerCase() === keyword.toLowerCase() && r.district === radarDistrict)) { tell("Radar ini sudah ada.", true); return; }
    try { saveRadars([...radars, { id: uid(), keyword, district: radarDistrict }]); setRadarKeyword(""); }
    catch (error) { tell(errorText(error), true); }
  }
  function applyRadar(r: RadarItem) { setSearchQuery(r.keyword); setSelectedDistrict(r.district); setSelectedCategory("semua"); setOnlyFavorites(false); changeTab("home"); }
  function removeRadar(id: string) { try { saveRadars(radars.filter((r) => r.id !== id)); } catch (error) { tell(errorText(error), true); } }
  function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []); e.target.value = "";
    if (!files.length||!sellAuthorized||!account) return;
    const owner=account.id;
    void run("images", async () => {
      const remaining = Math.max(0, 5 - previews.length);
      if (remaining === 0) {
        tell("Maksimal 5 foto barang.", true);
        return;
      }

      if (files.length > remaining) {
        tell("Maksimal 5 foto. Hanya " + remaining + " foto pertama yang diproses.", true);
      }

      const images: string[] = [];
      for (const file of files.slice(0, remaining)) {
        images.push(await imageData(file));
      }
      await assertUniqueUploads(images, previews);
      if(draftOwnerRef.current===owner)setPreviews(current => [...current, ...images].slice(0, 5));
    });
  }
  const [editRow,setEditRow]=useState<StudioRow|null>(null);
  const [editLoading,setEditLoading]=useState(false);
  const [draftNeedsSync,setDraftNeedsSync]=useState(false);
  const draftRead=useRef<AbortController|null>(null);
  useEffect(()=>()=>{draftRead.current?.abort();},[]);
  async function syncSavedDraft(mode:"edit"|"saved"|"refresh"){
    const job=sellJobRef.current;
    if(!job||draftRead.current||sellPublishRef.current||!sellAuthorized||job.owner!==account?.id||
       job.owner!==draftOwnerRef.current||!sellSaved||sellPublished)return;
    const c=new AbortController();
    draftRead.current=c;
    const current=()=>draftRead.current===c&&sellJobRef.current===job&&draftOwnerRef.current===job.owner;
    const timer=window.setTimeout(()=>c.abort(),30000);
    setSellConfirmed(false);setEditRow(null);setEditLoading(true);setDraftNeedsSync(true);
    setSellPublishMessage("");
    try{
      await resumeSession(job.owner,c.signal);
      const draft=await readResumeDraft(job.listingId,c.signal);
      if(!current())return;
      if(!draft.ready||draft.photos.length!==job.photoIds.length){
        setSellPublishMessage("Foto draf berubah atau belum lengkap. Periksa kembali di Iklan Saya.");
        return;
      }
      const row=draft.row;
      setNewTitle(row.title);setNewDesc(row.description);setNewPrice(String(row.price));
      setNewCategory(row.categoryId as Exclude<Category,"semua">);setNewDistrict(row.districtId);
      setDraftNeedsSync(false);
      if(mode==="edit")setEditRow(row);
      else setSellPublishMessage(mode==="saved"?"Perubahan draf tersimpan.":"Draf dimuat ulang.");
    }catch{
      if(current())setSellPublishMessage("Draf belum dapat diperbarui. Muat ulang draf sebelum menerbitkan.");
    }finally{
      window.clearTimeout(timer);
      if(current()){draftRead.current=null;setEditLoading(false);}
    }
  }

  async function publishSavedListing() { if(editRow||draftRead.current||draftNeedsSync)return;     if (sellPublishRef.current || sellPublishing || sellPublished) return;      if (busy !== null || sellSavingRef.current) {       setSellPublishMessage("Penyimpanan masih berlangsung.");       return;     }      if (!sellSaved || !sellConfirmed) {       setSellPublishMessage("Periksa dan konfirmasi informasi iklan terlebih dahulu.");       return;     }      const job = sellJobRef.current;      if (!job || !account || !sellAuthorized ||         job.owner !== account.id ||         draftOwnerRef.current !== job.owner) {       setSellPublishMessage("Sesi draf tidak tersedia. Silakan masuk kembali.");       return;     }      if (previews.length < 1 || previews.length > 5 ||         sellUploaded !== previews.length ||         job.photoIds.length !== previews.length) {       setSellPublishMessage("Pastikan seluruh foto telah berhasil disimpan.");       return;     }      const controller = new AbortController();      sellPublishRef.current = true;     sellAbortRef.current = controller;     setSellPublishing(true);     setSellPublishMessage("Menerbitkan iklan...");      const stillCurrent = () =>       !controller.signal.aborted &&       sellJobRef.current === job &&       draftOwnerRef.current === job.owner;      const timer = setTimeout(() => controller.abort(), 30000);      try {       const response = await fetch("/api/cabuci-listing-publish", {         method: "POST",         credentials: "same-origin",         cache: "no-store",         signal: controller.signal,         headers: {"Content-Type": "application/json"},         body: JSON.stringify({           action: "publish",           listing_id: job.listingId,           confirm: true         })       });        const data = await response.json().catch(() => null);        if (!stillCurrent()) return;        if (response.status === 401) {         setSellPublishMessage("Sesi masuk telah berakhir. Silakan masuk kembali.");         return;       }        if (!response.ok || data?.ok !== true ||           data?.listing_id !== job.listingId ||           data?.status !== "published") {         setSellPublishMessage(           typeof data?.error === "string"             ? data.error             : "Penerbitan belum terkonfirmasi. Silakan coba lagi."         );         return;       }        setPublishedOffer({id:job.listingId,title:newTitle.trim(),owner:job.owner});setSellPublished(true);if(data.changed===true)cabuciNotify('publish','publish:'+job.owner+':'+job.listingId);       setSellPublishMessage("Iklan berhasil diterbitkan!");      } catch {       if (sellJobRef.current === job &&           draftOwnerRef.current === job.owner) {         setSellPublishMessage(           "Status penerbitan belum terkonfirmasi. Silakan coba lagi."         );       }     } finally {       clearTimeout(timer);        if (sellAbortRef.current === controller) {         sellAbortRef.current = null;         sellPublishRef.current = false;          if (sellJobRef.current === job &&             draftOwnerRef.current === job.owner) {           setSellPublishing(false);         }       }     }   }    function publishAd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy || sellSavingRef.current || sellSaved) return;

    if (!sellAuthorized || !account) {
      beginAuthentication("sell-entry");
      return;
    }

    const owner = account.id;
    const title = newTitle.trim();
    const description = newDesc.trim();
    const price = Number(newPrice);

    const district = SELLER_DISTRICT_TARGETS.find(d => d === newDistrict);

    if (title.length < 3 || title.length > 160 || !description) {
      tell("Lengkapi nama dan deskripsi barang.", true);
      return;
    }

    if (!Number.isSafeInteger(price) ||
        price < 1 || price > 999999999999999) {
      tell("Masukkan harga yang valid.", true);
      return;
    }

    if (!district) {
      tell("Pilih lokasi barang yang valid.", true);
      return;
    }

    if (!previews.length || previews.length > 5) {
      tell("Tambahkan 1 sampai 5 foto barang.", true);
      return;
    }

    const images = [...previews];
    const signature = JSON.stringify({
      title, description, price,
      category: newCategory,
      district,
      images
    });

    const previous = sellJobRef.current;

    if (previous &&
        (previous.owner !== owner ||
         previous.signature !== signature)) {
      tell("Informasi draf berubah. Draf belum dapat dilanjutkan.", true);
      return;
    }

    const job = previous || {
      listingId: crypto.randomUUID(),
      photoIds: images.map(() => crypto.randomUUID()),
      owner,
      signature
    };

    sellJobRef.current = job;
    sellSavingRef.current = true;
    setSellLocked(true);

    const controller = new AbortController();
    sellAbortRef.current = controller;

    const assertOwner = () => {
      if (controller.signal.aborted ||
          draftOwnerRef.current !== owner ||
          sellJobRef.current !== job) {
        throw new Error("Sesi akun berubah.");
      }
    };

    void run("sell-save", async () => {
      try {
        setSellProgress("Memeriksa akun...");

        const session = await accountRequest(
          {action: "session"},
          controller.signal
        );

        assertOwner();

        if (!session.ok ||
            !validAccount(session.data.account) ||
            session.data.account.id !== owner) {
          throw new Error("Silakan masuk kembali.");
        }

        setSellProgress("Menyimpan informasi barang...");

        const draft = await api(
          "/api/cabuci-listing-draft",
          {
            action: "create_draft",
            listing_id: job.listingId,
            title,
            description,
            price_idr: price,
            category: newCategory,
            district
          },
          controller.signal
        );

        assertOwner();

        if (draft.ok !== true ||
            draft.listing_id !== job.listingId ||
            draft.status !== "draft") {
          throw new Error("Draf belum dapat dikonfirmasi.");
        }

        for (let i = 0; i < images.length; i++) {
          assertOwner();

          setSellProgress(
            "Mengunggah foto " +
            (i + 1) + " dari " + images.length + "..."
          );

          const blob = await fetch(images[i], {
            signal: controller.signal
          }).then(r => r.blob());

          assertOwner();

          const upload = await fetch(
            "/api/cabuci-photo-upload",
            {
              method: "POST",
              credentials: "same-origin",
              signal: controller.signal,
              headers: {
                "Content-Type": blob.type,
                "x-cabuci-action": "upload",
                "x-cabuci-listing-id": job.listingId,
                "x-cabuci-photo-id": job.photoIds[i],
                "x-cabuci-position": String(i + 1)
              },
              body: blob
            }
          );

          const result = await upload.json().catch(() => null);

          assertOwner();

          if (!upload.ok ||
              result?.ok !== true ||
              result?.state !== "attached" ||
              result?.photo_id !== job.photoIds[i] ||
              result?.position !== i + 1) {
            throw new Error(
              "Foto belum selesai diunggah. Coba lagi."
            );
          }

          setSellUploaded(i + 1);
        }

        assertOwner();

        setSellSaved(true);
        setSellProgress("Draf dan seluruh foto berhasil disimpan.");
        tell("Draf iklan berhasil disimpan.");

      } catch (error) {
        if (!controller.signal.aborted &&
            draftOwnerRef.current === owner) {
          setSellProgress(
            "Penyimpanan belum selesai. Silakan coba lagi."
          );
          throw error;
        }
      } finally {
        if (sellAbortRef.current === controller) {
          sellAbortRef.current = null;
        }
        sellSavingRef.current = false;
      }
    });
  }
  return (
    <div className={`cabuci-shell min-h-screen flex justify-center font-sans text-slate-900${activeTab==="home"?" cabuci-layout-home":""}`}>
      <div className="cabuci-app min-h-screen flex flex-col relative" data-cabuci-revision="V13.1_HYBRID_MARKETPLACE">
        <HomeStyles desktopView={desktopView} config={activeTab==="home"?homeLayout:null}/>
        {account&&!accountLoading&&!logoutBusy&&<CabuciForeground key={account.id} accountId={account.id} onOpen={()=>changeTab("chat")} onOpenRadar={()=>changeTab("radar")}/>}
        <HomeHeader selectedDistrict={selectedDistrict} districts={DISTRICTS} searchQuery={searchQuery} onDistrict={v=>{setSelectedDistrict(v);changeTab("home");}} onSearch={v=>{setSearchQuery(v);changeTab("home");}} onSearchAction={()=>{if(searchQuery)setSearchQuery("");else changeTab("home");}} onFavorites={()=>changeTab("favorites")} notification={<CabuciNotificationBell key={accountLoading||logoutBusy?"loading":account?.id??"guest"} accountId={accountLoading||logoutBusy?null:account?.id??null} loading={accountLoading||logoutBusy} disabled={busy!==null||!!authIntent||!!gate} onLogin={()=>beginAuthentication("account")} onMessages={()=>changeTab("chat")} onRadar={()=>changeTab("radar")}/>}/>
        <main className="cabuci-main flex-1" data-cabuci-tab={activeTab}>
          <div id="cabuci-ticker-search" style={{display:"contents"}}/>
          <SmartTicker eligible={activeTab==="home"&&!onlyFavorites&&!searchQuery.trim()&&!selectedAd&&liveDetailId===null&&!listingChat&&!openedListingChat&&!gate&&!authIntent&&!showLegal&&!busy&&!accountLoading&&!logoutBusy} category={audienceContext.category} district={audienceContext.district} onTarget={target=>{if(target==="none")return;activateFeedPromo(target==="sell"||target==="radar"||target==="favorites"?{tab:target}:{tab:"home",category:target});}}/>
          {notice && <div role="status" className={`rounded-xl p-3 text-sm ${notice.error ? "bg-red-50 text-red-800" : "bg-blue-50 text-blue-800"}`}><div className="flex justify-between gap-2"><span>{notice.text}</span><button type="button" aria-label="Tutup pemberitahuan" onClick={() => setNotice(null)}>✕</button></div></div>}
          {(activeTab === "home" || activeTab === "favorites") && <>
            {homeLayout.order.map(block=><Fragment key={block}>{block==="categories"?(activeTab === "home" && <HomeCategories selectedCategory={selectedCategory} onCategory={setSelectedCategory}/>):block==="banner"?(showFeedPromos && topCampaign && (material7 ? <FlexTop key={material7.version+material7.id} item={material7} buttonRef={topVisibilityRef} track={()=>trackAd(topCampaign.id,"click",audienceContext)}/> : (topCampaign.id === "top-original" && !topCampaign.image_hash && !topCampaign.slider && !getMm(topCampaign) ?
              <HomeLocalBanner buttonRef={topVisibilityRef} onOpen={()=>{trackAd(topCampaign.id,"click",audienceContext);openCabuciDetail("feed",topCampaign.id);}}/> : (topCampaign.image_hash || topCampaign.slider || getMm(topCampaign)) ?
              <button ref={topVisibilityRef} type="button" className="cabuci-promo" onClick={e=>activateTopPromo(e.currentTarget,topCampaign)} aria-label={topCampaign.id==="top-original"&&topCampaign.target==="spotlight"&&topCampaign.slider?.demo&&!topCampaign.image_hash&&!getMm(topCampaign)?undefined:`${topCampaign.title} — ${topCampaign.cta}`}>
                {getMm(topCampaign) ? <LiveMultimedia key={getMm(topCampaign)!.snapshot} id={topCampaign.id} placement="commercial_feed" config={getMm(topCampaign)!} context={audienceContext} alt={topCampaign.title} className="cabuci-top-custom-art" fallback={topCampaign.image_hash?<img src={campaignImage(topCampaign)} alt={topCampaign.title} className="cabuci-slider-image" loading="lazy"/>:undefined}/> : topCampaign.slider ? <CommercialSliderArt key={topCampaign.slider.version} id={topCampaign.id} config={topCampaign.slider} alt={topCampaign.title} className="cabuci-top-custom-art" fallback={campaignImage(topCampaign)} top/> : <Photo key={campaignImage(topCampaign)} src={campaignImage(topCampaign)} alt={topCampaign.title} className="cabuci-top-custom-art" />}
                {topCampaign.id==="top-original"?<span className="cabuci-promo-note">CABUCI</span>:<span style={{display:"flex",alignItems:"center",gap:9,background:"#082d61",color:"white",padding:"9px 12px",fontSize:13,textAlign:"left"}}><small>Iklan</small><strong style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{topCampaign.title}</strong><span style={{color:"#ffdc68",fontWeight:750}}>Lihat ›</span></span>}
              </button> : <FeedPromoCard promo={asPromo(topCampaign)} onActivate={activateFeedPromo} context={audienceContext} />))):(activeTab === "home" && <HomeDiscovery disabled={busy!==null} onOpen={section=>changeTab("radar",section)}/>)}{block==="categories"&&<div id="cabuci-ticker-category" style={{display:"contents"}}/>}{block==="banner"&&<div id="cabuci-ticker-banner" style={{display:"contents"}}/>}</Fragment>)}
            {activeTab === "favorites" && <h2 className="cabuci-section-title">Favorit</h2>}
            {activeTab === "home" && <h2 ref={promoResults} tabIndex={-1} style={{scrollMarginTop:110}} className="cabuci-feed-title-v144">{selectedCategory==="semua"?"Iklan di Batam":CATS.find(c=>c.id===selectedCategory)?.label+" di Batam"}</h2>}
            {selectedDistrict !== "Semua Batam" && <button type="button" className={secondary} onClick={() => setSelectedDistrict("Semua Batam")}>{selectedDistrict} · Hapus filter ×</button>}
            {marketplace.loading && !marketplace.items.length && <p role="status" className="text-xs text-slate-500">Memuat iklan terbaru…</p>}
            {invalidDistrict && <p role="status" className="text-xs text-slate-500">Pilih kecamatan untuk melihat iklan aktual.</p>}
            {filteredAds.length === 0 ? <p className={panel}>{marketplace.loading ? "Memuat barang…" : marketplace.error ? "Barang belum dapat dimuat." : onlyFavorites && marketplace.cursor ? "Belum ada favorit pada halaman ini. Muat barang lainnya." : "Belum ada barang yang sesuai. Coba pencarian lain."}</p> : <div className={`cabuci-listings${activeTab === "home" ? " cabuci-listings-v143" : ""}`} aria-label={onlyFavorites ? "Iklan favorit" : "Iklan di Batam"}>{homeFeed.map((entry, entryIndex) => {
              if (entry.kind === "promo") return <FeedPromoCard key={`promo:${entry.promo.id}`} promo={entry.promo} onActivate={activateFeedPromo} context={audienceContext} />;
              const ad = entry.ad;
              return <HomeListingCard likeControl={"publishedAt" in ad && "likes" in ad && (ad as MarketplaceItem).likes>=0 && !isDemoListing(ad)?<RegularLike ad={ad as MarketplaceItem} refresh={marketplace.retry} login={()=>beginAuthentication("account")}/>:null} key={`listing:${ad.id}`} ad={ad} compact={activeTab === "home" && compactWidths[entryIndex]} favorite={favorites.includes(ad.id)} demo={isDemoListing(ad)} test={STAGING_TEST_IDS.has(ad.id)} fast={entryIndex<2} onOpen={()=>openListing(ad)} onFavorite={()=>toggleFavorite(ad.id)}/>; })}</div>}
            {filteredAds.some(isDemoListing) && <p className="cabuci-catalog-note">Iklan berlabel Contoh merupakan referensi, bukan penawaran barang.</p>}
            {marketplace.error && <div role="status" className="space-y-2"><p className="text-xs text-slate-600">Iklan aktual belum dapat dimuat.</p><button type="button" className={`${secondary} w-full`} onClick={() => marketplace.cursor ? void marketplace.more() : marketplace.retry()}>Coba lagi</button></div>}
            {!marketplace.error && marketplace.cursor && <button type="button" className={`${secondary} w-full`} disabled={marketplace.loading} onClick={() => void marketplace.more()}>{marketplace.loading ? "Memuat…" : "Muat lebih banyak"}</button>}
          </>}
          {activeTab === "radar" && <CabuciRadarWanted tab={smartSection} setTab={setSmartSection} accountId={accountLoading||logoutBusy?null:account?.id??null} onLogin={()=>beginAuthentication("account")} onOpen={id=>{if(!marketplaceUuid(id))return;const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}>{accountLoading||logoutBusy?<section className={panel}><p role="status" className="text-sm text-slate-500">Memuat akun…</p></section>:account?<CabuciRadar key={account.id} accountId={account.id} onOpen={id=>{if(!marketplaceUuid(id))return;const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}/>:<GuestRadarCard onLogin={()=>beginAuthentication("account")}/>}</CabuciRadarWanted>}
          {activeTab==="sell"&&sellAuthorized&&account&&<Identity key={"sell-"+account.id} account={account.id}><>
          {activeTab==="sell"&&sellAuthorized&&account&&!sellLocked&&!showNewListing&&
            <SellerStudioPanel key={account.id+":"+sellVisit} accountId={account.id}
              onCompose={setShowNewListing} resumable={hasNewInput}
              onChanged={()=>marketplace.retry()} onSignIn={()=>beginAuthentication("sell-entry")}
              onOpen={id=>setLiveDetailId(id)}/>}
          {activeTab === "sell" && sellAuthorized && (showNewListing||sellLocked) && <form onSubmit={publishAd} className={panel}>
            {!sellLocked&&showNewListing!=="empty"&&<button type="button" className="py-2 text-sm font-bold text-blue-700"
              disabled={busy!==null} onClick={()=>setShowNewListing(false)}>← Draf saya</button>}
            <div className="rounded-2xl bg-gradient-to-r from-teal-400 via-sky-500 to-violet-500 p-4 text-white">
              <h2 className="text-xl font-extrabold">Barangmu, peluangmu!</h2>
              <p className="mt-1 text-sm">Jual barang dengan mudah bersama CABUCI.</p>
            </div>
            <p className="text-xs text-slate-500">Gunakan informasi yang benar dan foto asli barang. Jangan sertakan informasi pribadi.</p>
            <fieldset disabled={busy !== null || sellLocked} className="space-y-3">
              <ListingText value={newTitle} onChange={setNewTitle} disabled={busy!==null||sellLocked} />
              <label className="block text-xs">Harga (Rp)<input required inputMode="numeric" pattern="[0-9]+" maxLength={15} className={field} value={newPrice} onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ""))} /></label>
              <label className="block text-xs">Kategori<select className={field} value={newCategory} onChange={(e) => { setNewCategory(e.target.value as Exclude<Category, "semua">); }}>{CATS.filter((c) => c.id !== "semua").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
              <label className="block text-xs">Lokasi<select required className={field} value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)}><option value="">Pilih kecamatan</option>{SELLER_DISTRICT_TARGETS.map(d => <option key={d} value={d}>{DISTRICT_LABELS[d]}</option>)}</select></label>
              <ListingText multiline value={newDesc} onChange={setNewDesc} disabled={busy!==null||sellLocked} />
              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Foto barang</h3>
                  <span aria-live="polite"
                    className="rounded-full bg-cyan-50 px-3 py-1 text-sm font-bold text-cyan-800">
                    {previews.length}/5 Foto
                  </span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-400 via-sky-500 to-violet-500 transition-all"
                    style={{width: (previews.length / 5 * 100) + "%"}}
                  />
                </div>

                <input
                  id="cabuci-sell-photos"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Pilih foto barang"
                  disabled={previews.length >= 5 || busy !== null || sellLocked}
                  onChange={(e) => handleFiles(e)}
                />

                <div className="grid grid-cols-3 gap-2">
                  {Array.from({length: 5}, (_, i) => {
                    const src = previews[i];

                    return src ? (
                      <div key={i}
                        className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        <Photo
                          src={src}
                          alt={"Foto barang " + (i + 1)}
                          className="h-full w-full object-cover"
                        />

                        <span className="absolute bottom-0 left-0 rounded-tr-lg bg-slate-900/80 px-2 py-1 text-[11px] font-medium text-white">
                          {i === 0 ? "Foto utama" : "Foto " + (i + 1)}
                        </span>

                        {i < sellUploaded && (
                          <span aria-label="Foto tersimpan"
                            className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                            ✓
                          </span>
                        )}

                        {!sellLocked && busy === null && (
                          <button
                            type="button"
                            aria-label={"Hapus foto " + (i + 1)}
                            className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/80 text-lg text-white"
                            onClick={() => setPreviews(current =>
                              current.filter((_, j) => i !== j)
                            )}>
                            ×
                          </button>
                        )}
                      </div>
                    ) : (
                      <button key={i}
                        type="button"
                        disabled={busy !== null || sellLocked || previews.length >= 5}
                        onClick={() =>
                          document.getElementById("cabuci-sell-photos")?.click()
                        }
                        aria-label={"Tambah foto " + (i + 1)}
                        className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-cyan-200 bg-cyan-50 text-cyan-800 disabled:opacity-50">

                        <svg width="27" height="27"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true">
                          <rect x="3" y="4" width="18" height="16" rx="3"/>
                          <circle cx="8" cy="9" r="1.5"/>
                          <path d="m3 16 5-4 4 4 4-4 5 5"/>
                          <path d="M17 6v5M14.5 8.5h5"/>
                        </svg>

                        <span className="text-xs font-semibold">
                          Tambah foto
                        </span>

                        <span className="text-[11px]">
                          {i + 1}/5
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div role="status" aria-live="polite"
                  className="text-xs leading-relaxed text-slate-600">
                  {busy === "images"
                    ? "Sedang memproses foto..."
                    : busy === "sell-save"
                      ? "Foto tersimpan: " + sellUploaded + "/" + previews.length
                      : sellSaved
                        ? "Seluruh foto berhasil disimpan."
                        : previews.length === 5
                          ? "5/5 Foto penuh. Hapus foto untuk menggantinya."
                          : "Masih bisa menambahkan " + (5 - previews.length) + " foto."}
                </div>

                <p className="text-xs leading-relaxed text-slate-500">
                  Maksimal 5 foto. Gunakan foto asli barang.
                  Format JPEG, PNG atau WebP.
                </p>
              </section>

            </fieldset>

            {sellProgress && (
              <div role="status" aria-live="polite"
                className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
                <p>{sellProgress}</p>
                <p className="mt-1">
                  Foto tersimpan: {sellUploaded}/{previews.length}
                </p>
              </div>
            )}

            {!sellSaved && (
              <button type="submit"
                className="w-full rounded-2xl bg-gradient-to-r from-teal-500 via-sky-500 to-violet-500 px-4 py-4 font-bold text-white"
                disabled={busy !== null}>
                {busy === "sell-save"
                  ? "Menyimpan..."
                  : sellLocked
                    ? "Coba lagi"
                    : "Simpan draf"}
              </button>
            )}

            {sellSaved && (
              <section
                aria-label="Lihat iklan"
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">

                <div className="rounded-xl bg-emerald-50 p-3">
                  <h3 className="text-lg font-extrabold text-emerald-800">
                    {sellPublished
                      ? "Iklan berhasil diterbitkan!"
                      : "Siap ditayangkan!"}
                  </h3>
                  <p className="mt-1 text-sm text-emerald-800">
                    {sellPublished
                      ? "Status iklan sudah tercatat sebagai terbit."
                      : "Periksa informasi barang sebelum menerbitkan iklan."}
                  </p>
                </div>

                {previews.length > 0 && (
                  <div className="space-y-2">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
                      <Photo
                        src={previews[Math.min(
                          sellPreviewIndex,
                          previews.length - 1
                        )]}
                        alt={newTitle}
                        className="h-full w-full object-contain"
                      />
                      <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                        {Math.min(
                          sellPreviewIndex + 1,
                          previews.length
                        )}/{previews.length}
                      </span>
                    </div>

                    <div className="flex gap-2 overflow-x-auto">
                      {previews.map((src, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-label={"Lihat foto " + (i + 1)}
                          aria-pressed={sellPreviewIndex === i}
                          onClick={() => setSellPreviewIndex(i)}
                          className={
                            "h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 " +
                            (sellPreviewIndex === i
                              ? "border-cyan-500"
                              : "border-slate-200")
                          }>
                          <Photo
                            src={src}
                            alt={"Foto " + (i + 1)}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-2xl font-extrabold text-sky-700">
                    {fmtRp(Number(newPrice))}
                  </p>
                  <h3 className="break-words text-lg font-bold">
                    {newTitle}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {SELLER_DISTRICT_TARGETS.map(d => ({code:d,label:DISTRICT_LABELS[d]})).find(d => d.code === newDistrict)?.label ?? "Pilih kecamatan"} · {CATS.find(c => c.id === newCategory)?.label ?? newCategory}
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <h4 className="font-bold">Deskripsi barang</h4>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {newDesc}
                  </p>
                </div>

                {!sellPublished && (
                  <>
                    <button type="button" className={secondary+" flex w-full items-center justify-center gap-2 text-sky-800"}
                      disabled={busy!==null||sellPublishing||editLoading||!!editRow}
                      onClick={()=>void syncSavedDraft(draftNeedsSync?"refresh":"edit")}>
                      <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinejoin="round">
                        <path d="M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>
                      </svg>
                      {editLoading?"Memuat draf…":draftNeedsSync?"Muat ulang draf":"Edit draf"}
                    </button>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={sellConfirmed}
                        disabled={sellPublishing||editLoading||draftNeedsSync||!!editRow}
                        onChange={e =>
                          setSellConfirmed(e.target.checked)
                        }
                        className="mt-1 h-5 w-5 shrink-0 accent-cyan-600"
                      />
                      <span>
                        Saya memastikan informasi dan foto barang
                        sudah benar serta barang boleh diperjualbelikan.
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={
                        !sellConfirmed || editLoading || draftNeedsSync || !!editRow ||
                        sellPublishing ||
                        busy !== null
                      }
                      onClick={() => void publishSavedListing()}
                      className="w-full rounded-2xl bg-gradient-to-r from-teal-500 via-sky-500 to-violet-500 px-4 py-4 font-bold text-white disabled:opacity-40">
                      {sellPublishing
                        ? "Menerbitkan..."
                        : "Terbitkan Iklan"}
                    </button>
                  </>
                )}

                {sellPublished&&publishedOffer&&publishedOffer.owner===account?.id&&null}
                {sellPublished && <button type="button" className={primary} onClick={() => {setSearchQuery(newTitle.trim().slice(0,120));setSelectedCategory("semua");setSelectedDistrict(ALL_DISTRICT);changeTab("home");}}>Lihat iklan di Beranda</button>}
                {sellPublishMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="rounded-xl bg-slate-50 p-3 text-sm font-medium">
                    {sellPublishMessage}
                  </p>
                )}

                <p className="text-center text-xs text-slate-500">
                  Informasi pribadi akun tidak ditampilkan pada iklan.
                </p>
              </section>
            )}

          </form>}
          {activeTab==="sell"&&sellAuthorized&&account&&editRow&&sellSaved&&!sellPublished&&
            <StudioManageDialog key={editRow.id+editRow.updatedAt} row={editRow} action="edit" accountId={account.id}
              onClose={()=>{setEditRow(null);void syncSavedDraft("refresh");}}
              onRefresh={()=>void syncSavedDraft("refresh")}
              onSuccess={()=>void syncSavedDraft("saved")}/>}
          </></Identity>}
          {activeTab === "chat" && (accountLoading ? <section className={panel}><p role="status" className="py-8 text-center text-sm text-slate-500">Memuat pesan…</p></section> : account ? <Identity key={"chat-"+account.id} account={account.id}>{openedListingChat&&openedListingChat.accountId===account.id ? <ChatConversation key={account.id+':'+openedListingChat.thread.thread_id} thread={openedListingChat.thread} accountId={account.id} initialAck={openedListingChat.ack} listing={openedListingChat.listing} onSponsorTarget={category=>activateFeedPromo({tab:"home",category})} onBack={()=>setOpenedListingChat(null)} onExpired={()=>{setOpenedListingChat(null);setAccount(null);setAccountLoading(false);setAccountUnavailable(false);setActiveTab("home");setGate("chat-login");}}/> : <ChatInbox key={account.id} accountId={account.id} onSponsorTarget={category=>activateFeedPromo({tab:"home",category})} onExplore={()=>changeTab("home")} onExpired={()=>{setAccount(null);setAccountLoading(false);setAccountUnavailable(false);setActiveTab("home");setGate("chat-login");}}/>}</Identity> : null)}
          {activeTab === "account" && <section className={panel}><ProfileBrand/><h2 className="font-extrabold">{accountLoading?"Memeriksa sesi…":account?"Akun saya":accountUnavailable?"Sesi belum dapat diperiksa":"Mode Tamu"}</h2>{accountLoading?<p role="status" className="text-sm text-slate-500">Memuat akun…</p>:account?<><div className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">Email akun</p><p className="text-sm font-semibold break-all">{account.email}</p></div>{!logoutBusy&&!authIntent&&<Identity key={"name-"+account.id} account={account.id}/>}{!logoutBusy&&!authIntent&&<SellerStudioPanel key={account.id} accountId={account.id} onBusiness={openBusiness} onChanged={()=>marketplace.retry()} onSignIn={()=>beginAuthentication("account")} onOpen={id=>{const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}/>}<button type="button" className={primary} disabled={logoutBusy} onClick={()=>void logoutAccount()}>{logoutBusy?"Memproses…":"Keluar"}</button></>:accountUnavailable?<button type="button" className={primary} onClick={()=>beginAuthentication("account")}>Periksa sesi lagi</button>:<GuestProfileIntro unavailable={false} onLogin={()=>beginAuthentication("account")}/>}<label className="block text-xs">Lokasi pencarian<select className={field} value={selectedDistrict} onChange={e=>setSelectedDistrict(e.target.value)}>{DISTRICTS.map(d=><option key={d} value={d}>{d}</option>)}</select></label><button type="button" className={secondary} onClick={()=>{setSelectedCategory("semua");setSearchQuery("");changeTab("home");}}>Lihat iklan di lokasi ini</button><CabuciSoundSettings/>{account&&!accountLoading&&!logoutBusy&&<CabuciPushSettings key={account.id} accountId={account.id}/>}<button type="button" className={secondary} disabled={accountLoading||logoutBusy} onClick={()=>{if(!account){beginAuthentication("account");return;}setShowCommercialInquiry(v=>!v);}}> {showCommercialInquiry&&account?"Tutup iklan bisnis":"Pasang Iklan Bisnis"}</button>{account&&!accountLoading&&!logoutBusy&&showCommercialInquiry&&!authIntent&&<div ref={businessPanel} className="scroll-mt-36"><CommercialInquiry key={account.id} accountId={account.id}/></div>}<button type="button" className={secondary} onClick={()=>setShowLegal(true)}>Pusat bantuan & ketentuan</button></section>}
        </main>
        <HomeNavigation activeTab={activeTab} disabled={busy!==null} onTab={changeTab}/>
        <CabuciPopupDelivery eligible={activeTab==="home"&&!onlyFavorites&&!searchQuery.trim()&&!selectedAd&&liveDetailId===null&&!listingChat&&!openedListingChat&&!gate&&!authIntent&&!showLegal&&!busy&&!accountLoading&&!logoutBusy&&!marketplace.loading} context={audienceContext} onTarget={target=>activateFeedPromo(target==="sell"||target==="radar"||target==="favorites"||target==="spotlight"?{tab:target}:{tab:"home",category:target})}/>
        {listingChat&&<ListingChatStart key={listingChat.id} listing={listingChat} onClose={()=>setListingChat(null)} onOpened={(a,thread,ack)=>{setAccount(a);setAccountLoading(false);setAccountUnavailable(false);setOpenedListingChat({accountId:a.id,thread,ack,listing:listingChat});setListingChat(null);setGate(null);setNotice(null);setOnlyFavorites(false);setActiveTab("chat");window.scrollTo({top:0,behavior:"auto"});}}/>}
        {liveDetailId!==null && <LiveDetailModal key={liveDetailId} id={liveDetailId} favorite={favorites.includes(liveDetailId)} onFavorite={()=>toggleFavorite(liveDetailId)} onClose={closeLiveDetail} onChat={detail=>{closeLiveDetail();setListingChat({id:detail.id,title:detail.title,price:detail.price,district:detail.district,category:detail.category});}}/> }
        {selectedAd && <Modal title="Detail iklan" onClose={() => setSelectedAd(null)}><CatalogDetailBody ad={selectedAd} relatedImages={isDemoListing(selectedAd)&&Array.isArray(selectedAd.images)?listingImages(selectedAd).filter(src=>imageKey(src)!==imageKey(selectedAd.image)).slice(0,3):[]} demo={isDemoListing(selectedAd)} test={STAGING_TEST_IDS.has(selectedAd.id)} favorite={favorites.includes(selectedAd.id)} onFavorite={()=>toggleFavorite(selectedAd.id)}/></Modal>}
        {gate === "chat-login" && <Modal title="Masuk untuk Memulai Chat" onClose={()=>setGate(null)}><div className="space-y-3 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-blue-600" aria-hidden="true"><span className="grid h-7 w-7 place-items-center"><UIIcon name="chat" /></span></div><p className="text-sm text-slate-600">Masuk dengan email Anda untuk mengirim dan menerima pesan.</p><button type="button" className={primary} onClick={()=>beginAuthentication("chat-entry")}>Masuk</button><button type="button" className={`${secondary} w-full`} onClick={()=>setGate(null)}>Nanti saja</button></div></Modal>}
        {chatChecking && <Modal title="Pesan" onClose={()=>setGate(null)}><p role="status" className="py-4 text-center text-sm text-slate-600">Memeriksa akun…</p></Modal>}
        {gate === "chat-unavailable" && <Modal title="Pesan belum dapat dibuka" onClose={()=>setGate(null)}><p className="text-sm text-slate-600">Akun belum dapat diverifikasi. Silakan coba lagi.</p><button type="button" className={primary} onClick={()=>setGate("chat-check")}>Coba lagi</button><button type="button" className={`${secondary} w-full`} onClick={()=>setGate(null)}>Batal</button></Modal>}
        {gate === "sell" && <Modal title="Draf iklan" onClose={()=>setGate(null)}><p className="text-sm">Penerbitan iklan belum tersedia. Draf Anda masih dapat diedit.</p><button type="button" className={primary} onClick={()=>setGate(null)}>Kembali ke draf</button></Modal>}
        {authIntent && <AccountGate key={authIntent} intent={authIntent} onClose={()=>setAuthIntent(null)} onAuthenticated={finishAuthentication} onUnavailable={()=>{setAccount(null);setAccountLoading(false);}}/>}
        {showLegal && <Modal title="Pusat Bantuan CABUCI" onClose={() => setShowLegal(false)}><p className="text-sm">CABUCI merupakan platform iklan baris, bukan pihak jual beli atau penyedia pembayaran. Jangan membagikan data pribadi. Satu objek fisik tidak boleh memiliki iklan aktif ganda.</p><p className="text-xs text-slate-500">Hak pengguna dan kewajiban CABUCI berdasarkan hukum tetap berlaku.</p><button type="button" className={primary} onClick={() => setShowLegal(false)}>Mengerti</button></Modal>}
      </div>
    </div>
  );
}

import {openCabuciDetail} from './cabuci-business-detail';

import {FlexTop,useTopMaterial} from "./cabuci-flex-top7";
import {ready11} from './cabuci-business-detail';
