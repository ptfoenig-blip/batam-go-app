"use client";
import SmartTicker from './cabuci-smart-ticker-v1521';
import {CabuciPushSettings} from './cabuci-push-settings';
import {CabuciSoundSettings,cabuciNotify,useCabuciSoundUnlock} from './cabuci-sonic';
import {CabuciForeground,useCabuciOpenThread} from './cabuci-foreground-v138';
import CabuciPopupDelivery from "./cabuci-popup-delivery-v145";
import CommercialSliderArt from "./cabuci-commercial-slider-v1521d4b";
import LiveMultimedia,{getMm} from "./cabuci-multimedia-live-v1521u2b2";
import type {MmLiveConfig} from "./cabuci-multimedia-live-v1521u2b2";

import {FeedCreative} from "./lib/cabuci-feed-creative-v1521b2";
import {DEFAULT_LAYOUT,validLayout,layoutCss} from "./lib/cabuci-layout-v1521b2";
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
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

type TabType = "home" | "favorites" | "radar" | "sell" | "chat" | "account";
type SmartSection = "radar" | "wanted";
type RadarItem = { id: string; keyword: string; district: string };
type ApiResult = Record<string, unknown>;

const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
// Graphic assets extracted from the supplied visual reference; no extra public files required.
const CABUCI_LOGO = "/cabuci-brand-v133/cabuci_logo-3acb0ccd7ac8.webp";
const CATS: { id: Category; label: string; icon: string }[] = [
  { id: "properti", label: "Properti", icon: "/cabuci-brand-v133/category-1-8c54fc53bce1.webp" },
  { id: "otomotif", label: "Otomotif", icon: "/cabuci-brand-v133/category-2-f27a424d193d.webp" },
  { id: "elektronik", label: "Elektronik", icon: "/cabuci-brand-v133/category-3-2b0459a42312.webp" },
  { id: "perkakas", label: "Perkakas", icon: "/cabuci-brand-v133/category-4-d2697bc4ab48.webp" },
  { id: "lainnya", label: "Lainnya", icon: "/cabuci-brand-v133/category-5-ec1131fbe4cb.webp" },
  { id: "semua", label: "Semua", icon: "/cabuci-brand-v133/category-6-1ba8f9ae5751.webp" },
];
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

Harga dan wilayah hanya simulasi. Foto stok Pexels, bukan foto objek penjual atau bukti lokasi. Sumber: ${photo.origin}`,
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

type MarketplaceItem = {
  id: string; title: string; price: number; category: Exclude<Category, "semua">;
  district: string; image: string; publishedAt: string;
};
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
    items.push({id: row.id, title: row.title, price: row.price_idr, category, district: DISTRICT_LABELS[district], image, publishedAt: row.published_at});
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
function useMarketplaceFeed(query: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<MarketplaceState>({key:"",items:[],cursor:null,loading:false,error:false});
  const request = useRef<AbortController | null>(null);
  const key = query === null ? "" : String(attempt) + ":" + query;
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
type FeedPromo = { mm?:MmLiveConfig|null; slider?: Campaign["slider"]; id: string; format: PromoFormat; theme: string; title: string; description: string; cta: string; target: PromoTarget; image: string; priority: number; placement: Campaign["placement"]; relevanceWeight:number; frequencyCap:number };
function asPromo(c: Campaign): FeedPromo {
  const target: PromoTarget = c.target === "sell" || c.target === "radar" || c.target === "favorites" || c.target === "spotlight" ? { tab: c.target } : { tab: "home", category: c.target };
  return { mm:getMm(c), slider:c.slider, id:c.id, format:c.format === "top" ? "strip" : c.format, theme:c.theme, title:c.title, description:c.description, cta:c.cta, target, image:campaignImage(c), priority:c.priority, placement:c.placement, relevanceWeight:audienceWeight(c), frequencyCap:c.frequency_cap??0 };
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
  return <aside ref={visibilityRef} className={`cabuci-feed-promo cabuci-feed-${promo.format} cabuci-theme-${promo.theme}`} aria-label={`Promo CABUCI: ${promo.title}`}>
    <button type="button" onClick={() => {trackAd(promo.id,"click",context);onActivate(promo.target);}} className="cabuci-feed-promo-button">
      <FeedCreative promo={promo} imageNode={promo.mm ? <LiveMultimedia key={promo.mm.snapshot} id={promo.id} placement="commercial_feed" config={promo.mm} context={context} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" fallback={promo.image?<img src={promo.image} alt={promo.title} className="cabuci-slider-image" loading="lazy"/>:undefined}/> : promo.slider ? <CommercialSliderArt key={promo.slider.version} id={promo.id} config={promo.slider} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" fallback={promo.image}/> : promo.image ? <Photo key={promo.image} src={promo.image} alt={promo.title} className="cabuci-feed-promo-art cabuci-custom-promo-art" /> : undefined} />
    </button>
  </aside>;
}

type IconName = "home" | "heart" | "plus" | "chat" | "user" | "search" | "bell" | "cart" | "close" | "pin" | "radar" | "wanted";
const TABS: { id: TabType; label: string; icon: IconName }[] = [
  { id: "home", label: "Beranda", icon: "home" },
  { id: "favorites", label: "Favorit", icon: "heart" },
  { id: "sell", label: "Pasang iklan", icon: "plus" },
  { id: "chat", label: "Pesan", icon: "chat" },
  { id: "account", label: "Profil", icon: "user" },
];
function UIIcon({ name, filled = false }: { name: IconName; filled?: boolean }) {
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
function Photo({ src, alt, className, fast = false }: { src: string; alt: string; className?: string; fast?: boolean }) {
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
  function shareUrl() {const url = new URL("/",window.location.origin);url.searchParams.set("listing",id);return url.href;}
  async function copyLink() {
    const url = shareUrl();setLink(url);
    try {await navigator.clipboard.writeText(url);setShareNote("Link disalin.");}
    catch {setShareNote("Pilih dan salin link di bawah.");}
  }
  async function shareListing() {
    if (!detail) return;
    if (typeof navigator.share !== "function") {await copyLink();return;}
    try {await navigator.share({title:(STAGING_TEST_IDS.has(id)?"Uji coba · ":"")+detail.title,text:fmtRp(detail.price)+" · "+detail.district,url:shareUrl()});}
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
      {STAGING_TEST_IDS.has(id) && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Iklan uji coba. Barang tidak untuk dijual.</p>}
      <section className="space-y-2 border-t border-slate-200 pt-3"><h4 className="font-bold text-sm">Deskripsi barang</h4><p className="whitespace-pre-wrap break-words text-sm text-slate-700">{detail.description}</p></section>
      <div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} aria-pressed={favorite} onClick={onFavorite}>{favorite?"Hapus favorit":"Simpan favorit"}</button><button type="button" className={secondary} onClick={()=>void copyLink()}>Salin link</button></div>
      <button type="button" className={primary} onClick={()=>onChat(detail)}>Chat penjual</button>
      <button type="button" className={secondary} onClick={()=>void shareListing()}>Bagikan iklan</button>
      {shareNote && <p role="status" className="text-xs text-slate-600">{shareNote}</p>}
      {link && <input readOnly aria-label="Link iklan" value={link} onFocus={e=>e.currentTarget.select()} className={field}/>}
    </>}
  </Modal>;
}

const CABUCI_CSS = `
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

const CABUCI_MOBILE_CSS = CABUCI_CSS.replace(/@media\s*\(min-width:\s*(?:768|900|1024|1280|1600)px\)/g, "@media not all");


type Account = { id: string; email: string; profile_registered: boolean };
type Result = { ok?: boolean; account?: Account; remote_logout_confirmed?: boolean };
function validAccount(a: unknown): a is Account {
  if (!a || typeof a !== "object") return false;
  const x = a as Partial<Account>;
  return typeof x.id === "string" && typeof x.email === "string" && typeof x.profile_registered === "boolean";
}
async function accountRequest(body: Record<string, string>, signal?: AbortSignal) {
  const r = await fetch("/api/cabuci-account-auth", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", cache: "no-store", body: JSON.stringify(body), signal });
  const data: Result = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok && data.ok === true, data };
}
function remaining(until: number) { return Math.max(0, Math.ceil((until - Date.now()) / 1000)); }
function formatTime(seconds: number) { return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`; }



// V13.1 STEP 05E.1: actual inbox metadata only. No fake messages or direct database access.
// CABUCI_SMART_INBOX_V136
type ChatInboxRow = { thread_id:string; listing_id:string; my_role:'buyer'|'seller'; updated_at:string; blocked:boolean; unread_count:number; title?:string|null; price_idr?:number|null; last_message?:string|null };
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
type ChatThreadRef = Pick<ChatInboxRow,'thread_id'|'listing_id'|'my_role'>;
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
function RichChatSafety({consent=false}:{consent?:boolean}){
  return <aside className="rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-xs leading-relaxed text-amber-950" aria-label="Panduan keamanan CABUCI"><div className="flex items-start gap-2"><svg className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg><div className="min-w-0 flex-1"><p className="font-bold">Tips Aman CABUCI</p><p>Periksa barang sebelum membayar. Jangan bagikan OTP atau data pribadi. CABUCI tidak menyediakan pembayaran.</p><details className="mt-1"><summary className="cursor-pointer font-semibold text-blue-700">Baca panduan keamanan</summary><div className="mt-2 space-y-1"><p>Gunakan chat CABUCI. Jangan bagikan nomor telepon, email, alamat pribadi, rekening atau tautan eksternal.</p><p>Kesepakatan dan pembayaran dilakukan oleh pengguna. Hak pengguna dan kewajiban CABUCI menurut hukum tetap berlaku.</p>{consent&&<p>Konfirmasi untuk melanjutkan akses percakapan ini.</p>}</div></details></div></div></aside>;
}
const RICH_CHAT_WALLPAPER = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27 viewBox=%270 0 160 160%27%3E%3Cg fill=%27none%27 stroke=%27%230e7490%27 stroke-width=%271.6%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27 opacity=%27.10%27%3E%3Cpath d=%27M12 35l15-13 15 13v17H12zM22 52V40h10v12M100 15h22v29h-22zM108 39h6M76 90h33l6 9v12H70V99zM76 111a5 5 0 1 0 10 0m15 0a5 5 0 1 0 10 0M18 108l9-9 8 8-9 9-8 16-8-8zM122 136h24v17h-24zM134 136v17m-15-17h30v-6h-30z%27/%3E%3Ccircle cx=%2760%27 cy=%2755%27 r=%273%27/%3E%3Ccircle cx=%2748%27 cy=%2785%27 r=%272%27/%3E%3C/g%3E%3C/svg%3E")';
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
  const [richEmoji,setRichEmoji]=useState(false);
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
  function validBlock(d:any){return d?.ok===true&&d.thread_id===thread.thread_id&&typeof d.blocked==='boolean'&&typeof d.blocked_by_me==='boolean'&&(!d.blocked_by_me||d.blocked);}
  async function refreshBlock(signal:AbortSignal){
    try{
      const r=await chatAction({action:'block_state',thread_id:thread.thread_id},signal);
      if(signal.aborted||!alive.current)return null;
      if(deny(r.status))return null;
      if(!r.ok||!validBlock(r.data))throw new Error('block state');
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
  function richInsert(text:string){if(!richCanCompose)return;setDraft(prev=>prev.trim()?prev: text.slice(0,2000));setRichOffer(false);setRichEmoji(false);composer.current?.focus();}
  if(typeof document==='undefined')return null;
  return createPortal(<div className="fixed inset-0 z-[60] flex justify-center overflow-hidden overscroll-none bg-slate-100" style={viewportBox?{top:viewportBox.top,left:viewportBox.left,width:viewportBox.width,height:viewportBox.height,right:'auto',bottom:'auto'}:{height:'100dvh'}}>
    <section ref={chatScreen} role="dialog" aria-modal="true" aria-label="Percakapan" className="flex h-full min-h-0 w-full max-w-md flex-col overflow-hidden bg-white shadow-sm" style={{paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
    <div className="flex shrink-0 items-center gap-2 border-b border-cyan-100 bg-gradient-to-r from-cyan-50 via-white to-indigo-50 px-3 py-2"><button type="button" aria-label="Kembali ke Pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-slate-800 hover:bg-slate-100" onClick={onBack}>←</button><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><span className="grid h-5 w-5 place-items-center"><UIIcon name="chat"/></span></div><div className="min-w-0 flex-1"><h2 className="truncate font-extrabold text-slate-900">{label}</h2><p className="text-xs text-slate-500">Pengguna CABUCI</p></div>{ack&&!closed&&<button type="button" aria-label="Muat ulang pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-40" onClick={refresh} disabled={busy}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/></svg></button>}{ack&&!closed&&<button type="button" aria-label="Opsi percakapan" className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-xl text-slate-700 hover:bg-slate-100 disabled:opacity-40" disabled={busy} onClick={()=>{setError('');setModerationError('');setModeration('menu');}}>⋮</button>}</div>
    {ack&&!closed&&shownListing&&<div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-3 py-2"><Photo key={shownListing.id} src={'/api/cabuci-marketplace-photo?listing_id='+encodeURIComponent(shownListing.id)+'&position=1&size=thumb'} alt="Foto barang" className="h-14 w-14 shrink-0 rounded-lg object-cover"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{shownListing.title}</p><p className="text-sm font-bold text-blue-700">{fmtRp(shownListing.price)}</p><p className="truncate text-xs text-slate-500">{shownListing.district} · {shownListing.category}</p></div>{thread.my_role==='buyer'&&richCanCompose&&<button type="button" className="shrink-0 rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-40" disabled={!!draft.trim()} onClick={()=>{setRichOffer(v=>!v);setRichEmoji(false);}}>Nego harga</button>}</div>}
    {error&&<p role="alert" className="mx-3 my-1 shrink-0 rounded-xl bg-slate-50 p-2 text-sm text-slate-600">{error}</p>}
    {closed?<button type="button" className={primary} onClick={onBack}>Kembali ke Pesan</button>:!ack?<div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-cyan-50/50 p-3" style={{backgroundImage:RICH_CHAT_WALLPAPER}}><RichChatSafety/>{needsConsent?<><ChatPrivacyText/><button type="button" className={primary} disabled={busy} onClick={()=>void accept(true)}>{busy?'Memproses…':'Setuju & lanjutkan'}</button></>:<div className="rounded-xl bg-white p-3 text-center text-sm text-slate-600">{busy||!error?'Membuka percakapan…':<button type="button" className={secondary} onClick={()=>void accept(false)}>Coba lagi</button>}</div>}</div>:<>
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#edf5f7] p-3" style={{backgroundImage:RICH_CHAT_WALLPAPER}} aria-label="Isi percakapan">
        <RichChatSafety/>
        {richCanCompose&&ack&&<RichChatSponsorSlot threadId={thread.thread_id} ack={ack} onTarget={onSponsorTarget}/>}
        {older!==null&&<button type="button" className={`${secondary} w-full`} disabled={busy} onClick={()=>{setError('');void run(signal=>readPage(ack,signal,older));}}>Pesan sebelumnya</button>}
        {!ready?<p role="status" className="py-8 text-center text-sm text-slate-500">{busy?'Memuat pesan…':'Pesan belum dapat dimuat.'}</p>:messages.length===0?<p className="py-3 text-center text-xs text-slate-500">Mulai percakapan Anda.</p>:messages.map(m=><div key={m.message_no} className={`flex ${m.is_mine?'justify-end':'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.is_mine?'bg-blue-600 text-white shadow-sm':'border border-slate-200 bg-white text-slate-900 shadow-sm'}`}>{m.reply_to_no!=null&&<div className={'mb-1.5 rounded-lg border-l-2 px-2 py-1.5 text-xs '+(m.is_mine?'border-blue-200 bg-blue-700/70 text-white':'border-cyan-600 bg-slate-100 text-slate-700')}><p className="font-semibold">Balasan pesan</p><p className="line-clamp-2 break-words">{m.reply_preview??'Pesan sebelumnya'}</p></div>}{m.voice_id&&m.voice_duration_ms&&ack&&richCanCompose?<CabuciPrivateChatVoice key={m.voice_id+ack.ack_id} thread={thread.thread_id} ack={ack.ack_id} voice={m.voice_id} duration={m.voice_duration_ms}/>:m.photo_id&&ack&&richCanCompose?<CabuciPrivateChatPhoto key={m.photo_id+ack.ack_id} thread={thread.thread_id} ack={ack.ack_id} photo={m.photo_id}/>:<p className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{m.body}</p>}{richCanCompose&&<button type="button" disabled={busy} aria-label="Balas pesan ini" className={'mt-1 mr-2 text-xs font-semibold '+(m.is_mine?'text-blue-100':'text-blue-700')} onClick={()=>{setReplyTarget(m);composer.current?.focus();}}>↩ Balas</button>}<p className={`mt-1 text-right text-[10px] ${m.is_mine?'text-blue-100':'text-slate-500'}`}>{new Date(m.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'})}{m.is_mine&&<span role="img" aria-label={m.message_no<=peerRead?'Dibaca':'Terkirim'} title={m.message_no<=peerRead?'Dibaca':'Terkirim'} className={`ml-1 inline-block text-xs font-bold ${m.message_no<=peerRead?'text-cyan-200':'text-blue-100'}`}>{m.message_no<=peerRead?'✓✓':'✓'}</span>}</p>{!m.is_mine&&<button type="button" className="mt-1 text-xs text-slate-500 underline" disabled={busy} onClick={()=>startReport(m.message_no)}>Laporkan</button>}</div></div>)}
        {richCanCompose&&messages.length<=2&&!draft.trim()&&!richOffer&&<div className="rounded-2xl border border-cyan-100 bg-white/95 p-3 shadow-sm"><h3 className="mb-2 text-sm font-extrabold text-slate-800">{thread.my_role==='buyer'?'Anda mungkin ingin bertanya':'Balasan cepat'}</h3><div className="space-y-1.5">{richQuestions.map(text=><button key={text} type="button" className="flex w-full items-center justify-between gap-2 rounded-lg border border-cyan-100 px-3 py-2 text-left text-xs font-semibold text-cyan-800" onClick={()=>richInsert(text)}>{text}<span aria-hidden="true">›</span></button>)}</div></div>}
        <div ref={bottom}/>
      </div>
      {!block?<p className="text-center text-sm text-slate-500">Status chat belum dapat diperiksa. Muat ulang.</p>:block.blocked?<div className="space-y-2 text-center"><p className="text-sm text-slate-500">{block.blocked_by_me?'Anda memblokir pengguna ini.':'Pengiriman pesan tidak tersedia.'}</p>{block.blocked_by_me&&<button type="button" className={secondary} disabled={busy} onClick={()=>{setModerationError('');setModeration('unblock');}}>Buka blokir</button>}</div>:<div className="shrink-0 space-y-2 border-t border-slate-100 bg-white px-3 py-2">{richCanCompose&&!draft.trim()&&<div className="flex gap-1.5 overflow-x-auto whitespace-nowrap pb-1" aria-label="Aksi cepat">{thread.my_role==='buyer'&&<button type="button" className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700" onClick={()=>{setRichOffer(v=>!v);setRichEmoji(false);}}>Nego harga</button>}{(thread.my_role==='buyer'?['Minta foto','Tanya lokasi']:['Masih tersedia','Harga nego']).map((label,i)=><button key={label} type="button" className="shrink-0 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700" onClick={()=>richInsert(thread.my_role==='buyer'?(i===0?'Bisa kirim foto detail barang?':'Di mana lokasi umum barangnya?'):(i===0?'Barang masih tersedia.':'Harga masih bisa dibicarakan.'))}>{label}</button>)}</div>}
      {richCanCompose&&richOffer&&!draft.trim()&&thread.my_role==='buyer'&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-blue-900">Ajukan penawaran</h3><button type="button" aria-label="Tutup penawaran" className="h-8 w-8 rounded-full bg-white text-slate-700" onClick={()=>setRichOffer(false)}>×</button></div><label className="block text-xs text-slate-600" htmlFor="cabuci-chat-offer">Nominal rupiah</label><input id="cabuci-chat-offer" inputMode="numeric" maxLength={15} className={`${field} !text-base`} placeholder="Contoh: 150000" value={richOfferValue} onChange={e=>setRichOfferValue(e.target.value.replace(/[^0-9]/g,''))}/><button type="button" className={primary} disabled={!/^\d{1,15}$/.test(richOfferValue)||Number(richOfferValue)<1||!Number.isSafeInteger(Number(richOfferValue))} onClick={()=>richInsert('Saya ingin menawar '+fmtRp(Number(richOfferValue))+'. Apakah bisa?')}>Siapkan pesan penawaran</button><p className="text-xs text-slate-600">Negosiasi saja, bukan pembayaran.</p></div>}
      {richCanCompose&&richEmoji&&<div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 p-2" aria-label="Emoji cepat">{['😊','👍','🙏','🤝','✅','🙂','👋','🙌'].map(e=><button type="button" key={e} className="grid h-10 w-10 place-items-center rounded-lg bg-slate-50 text-xl" aria-label={'Tambahkan emoji '+e} onClick={()=>{setDraft(v=>v.length+e.length<=2000?v+e:v);setRichEmoji(false);composer.current?.focus();}}>{e}</button>)}</div>}{richCanCompose&&peerTypingUntil>Date.now()&&<p role="status" className="px-1 text-xs font-medium text-cyan-700">{thread.my_role==='buyer'?'Penjual':'Pembeli'} sedang mengetik…</p>}
      {richCanCompose&&replyTarget&&<div className="flex items-center gap-2 rounded-xl border-l-4 border-blue-500 bg-blue-50 px-3 py-2"><div className="min-w-0 flex-1"><p className="text-xs font-bold text-blue-700">Membalas pesan</p><p className="truncate text-xs text-slate-700">{replyTarget.body}</p></div><button type="button" disabled={busy} aria-label="Batalkan balasan" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600" onClick={()=>setReplyTarget(null)}>×</button></div>}
      {richCanCompose&&photoDraft&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><p className="truncate text-sm font-semibold text-blue-900">{photoDraft.file.name}</p><p className="text-xs text-slate-600">Foto akan dikompresi. Jangan kirim dokumen identitas atau data pribadi.</p><div className="flex gap-2"><button type="button" disabled={busy} className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={sendPhoto}>{busy?'Memproses…':'Kirim foto'}</button><button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-600" onClick={()=>setPhotoDraft(null)}>Batal</button></div></div>}
      {richCanCompose&&voiceDraft&&<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><p className="text-sm font-semibold text-blue-900">Pesan suara siap dikirim</p><p className="text-xs text-slate-600">Jangan menyebutkan data pribadi atau finansial.</p><div className="flex gap-2"><button type="button" disabled={busy} className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={sendVoice}>{busy?'Memproses…':'Kirim suara'}</button><button type="button" disabled={busy} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-600" onClick={()=>setVoiceDraft(null)}>Batal</button></div></div>}
      <form onSubmit={send} className="flex items-end gap-2">{richCanCompose&&!photoDraft&&!voiceDraft&&<CabuciVoiceRecorder key={thread.thread_id} disabled={busy} onRecorded={blob=>{setError('');setVoiceDraft({blob,id:crypto.randomUUID(),client:crypto.randomUUID()});}} onError={setError}/>}<input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Pilih foto" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(!f||!richCanCompose||busy)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size<1||f.size>4000000){setError('Gunakan JPEG, PNG, atau WebP maksimal 4 MB.');return;}setError('');setPhotoDraft({file:f,id:crypto.randomUUID(),client:crypto.randomUUID()});}}/><button type="button" disabled={!richCanCompose||busy||!!photoDraft||!!voiceDraft} aria-label="Lampirkan foto" className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-cyan-700 disabled:opacity-40" onClick={()=>photoInput.current?.click()}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg></button><button type="button" aria-label="Emoji cepat" aria-expanded={richEmoji} className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-xl text-cyan-700 disabled:opacity-40" disabled={!richCanCompose} onClick={()=>{setRichEmoji(v=>!v);setRichOffer(false);}}>☺</button><textarea ref={composer} aria-label="Tulis pesan" placeholder="Tulis pesan…" rows={1} maxLength={2000} inputMode="text" autoCapitalize="sentences" autoCorrect="on" spellCheck enterKeyHint="enter" className={`${field} min-w-0 resize-none !text-base min-h-[44px] max-h-[120px] overflow-y-hidden`} value={draft} disabled={!ready} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&ready&&draft.trim())e.currentTarget.form?.requestSubmit();}}}/><button type="submit" aria-label="Kirim pesan" onMouseDown={e=>{if(document.activeElement===composer.current)e.preventDefault();}} className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-xl bg-blue-600 px-3 text-white disabled:opacity-50" disabled={busy||!ready||!draft.trim()}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/></svg></button></form></div>}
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
  useEffect(()=>{if(account)void open(false);},[account?.id]);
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
  const visibleRows=rows.filter(t=>(inboxFilter==='all'||(inboxFilter==='unread'?t.unread_count>0:t.my_role===inboxFilter))&&(!inboxSearch.trim()||[t.title??'',t.last_message??''].join(' ').toLocaleLowerCase('id-ID').includes(inboxSearch.trim().toLocaleLowerCase('id-ID'))));
  if(selectedThread)return <ChatConversation key={selectedThread.thread_id} thread={selectedThread} accountId={accountId} onSponsorTarget={onSponsorTarget} onExpired={onExpired} onBack={()=>{setSelectedThread(null);refresh();}}/>;
  return <section className={panel} aria-label="Pesan">
    <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-extrabold">Pesan</h2><button type="button" className={secondary} disabled={loading} onClick={refresh}>Muat ulang</button></div>
    <div className="space-y-2"><input aria-label="Cari percakapan yang dimuat" placeholder="Cari barang atau pesan…" maxLength={120} value={inboxSearch} onChange={e=>setInboxSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm"/><div className="flex flex-wrap gap-1.5">{(['all','unread','buyer','seller'] as const).map(v=><button key={v} type="button" aria-pressed={inboxFilter===v} onClick={()=>setInboxFilter(v)} className={'rounded-full px-3 py-2 text-xs font-semibold '+(inboxFilter===v?'bg-blue-600 text-white':'bg-slate-100 text-slate-700')}>{v==='all'?'Semua':v==='unread'?'Belum dibaca':v==='buyer'?'Membeli':'Menjual'}</button>)}</div>{next&&(inboxSearch.trim()||inboxFilter!=='all')&&<p className="text-xs text-slate-500">Filter pada pesan yang sudah dimuat. Muat lainnya untuk memperluas hasil.</p>}</div>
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
        {typeof t.title==='string'&&t.title?<Image unoptimized loading="lazy" src={'/api/cabuci-marketplace-photo?listing_id='+encodeURIComponent(t.listing_id)+'&position=1&size=thumb'} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"/>:<div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-100 text-blue-600"><span className="h-6 w-6"><UIIcon name="chat"/></span></div>}
        <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="truncate text-xs font-semibold text-slate-600">{t.my_role==='buyer'?'Penjual':'Pembeli'}</span><span className="ml-auto shrink-0 text-[10px] text-slate-500">{new Date(t.updated_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'})}</span></div><p className="truncate text-sm font-bold">{typeof t.title==='string'&&t.title?t.title:'Percakapan barang'}</p>{typeof t.price_idr==='number'&&Number.isSafeInteger(t.price_idr)&&<p className="truncate text-xs font-semibold text-blue-700">{fmtRp(t.price_idr)}</p>}<p className={'truncate text-xs '+(t.unread_count>0?'font-semibold text-slate-900':'text-slate-500')}>{t.blocked?'Diblokir':typeof t.last_message==='string'&&t.last_message?t.last_message:'Buka percakapan'}</p></div>{t.unread_count>0&&<span aria-label={`${t.unread_count} pesan belum dibaca`} className="rounded-full bg-blue-600 px-2 py-1 text-xs font-bold text-white">{t.unread_count>99?'99+':t.unread_count}</span>}</button>)}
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
const ACCOUNT_ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
function AccountGate({intent,onClose,onAuthenticated,onUnavailable}:{intent:AccountIntent;onClose:()=>void;onAuthenticated:(account:Account)=>void;onUnavailable:()=>void}) {
  const [stage,setStage]=useState<"loading"|"email"|"otp"|"success"|"unavailable">("loading");
  const [email,setEmail]=useState(""); const [otp,setOtp]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [resendAt,setResendAt]=useState(0); const [expiresAt,setExpiresAt]=useState(0); const [clock,setClock]=useState(0);
  const [verified,setVerified]=useState<Account|null>(null);
  const locked=useRef(false); const requestController=useRef<AbortController|null>(null);
  const otpInput=useRef<HTMLInputElement>(null); const nextButton=useRef<HTMLButtonElement>(null);
  const complete=useRef(onAuthenticated); complete.current=onAuthenticated;
  const unavailable=useRef(onUnavailable); unavailable.current=onUnavailable;
  useEffect(()=>{
    if(window.location.origin!==ACCOUNT_ORIGIN){setStage("unavailable");return;}
    const c=new AbortController();requestController.current=c;
    void accountRequest({action:"session"},c.signal).then(r=>{
      if(c.signal.aborted)return;
      if(r.ok&&validAccount(r.data.account)){complete.current(r.data.account);return;}
      unavailable.current();
      if(r.status===401||r.status===403){setStage("email");if(r.status===403)setError("Akun tidak dapat digunakan.");}
      else setStage("unavailable");
    }).catch(()=>{if(!c.signal.aborted){unavailable.current();setStage("unavailable");}});
    return ()=>{c.abort();requestController.current?.abort();};
  },[]);
  useEffect(()=>{if(stage!=="email"&&stage!=="otp")return;const t=window.setInterval(()=>setClock(Date.now()),250);return()=>window.clearInterval(t);},[stage]);
  useEffect(()=>{if(stage==="otp")otpInput.current?.focus();if(stage==="success")nextButton.current?.focus();},[stage]);
  const resendSeconds=Math.max(0,Math.ceil((resendAt-clock)/1000));
  const expirySeconds=Math.max(0,Math.ceil((expiresAt-clock)/1000));
  function close(){if(!locked.current&&stage!=="success")onClose();}
  async function send(e?:FormEvent<HTMLFormElement>){
    e?.preventDefault();if(locked.current||remaining(resendAt)>0)return;
    const address=email.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>254){setError("Masukkan alamat email yang valid.");return;}
    const c=new AbortController();requestController.current=c;locked.current=true;setBusy(true);setError("");const started=Date.now();
    try{const r=await accountRequest({action:"request_otp",email:address},c.signal);if(c.signal.aborted)return;
      if(r.status===429){setResendAt(Date.now()+60000);setClock(Date.now());setError("Tunggu sebelum meminta kode lagi.");return;}
      if(!r.ok){setError("Kode belum dapat dikirim. Coba lagi nanti.");return;}
      setEmail(address);setOtp("");setResendAt(started+60000);setExpiresAt(started+300000);setClock(Date.now());setStage("otp");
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
  return <Modal success={stage==="success"} title={stage==="success"?"Verifikasi Email Berhasil":stage==="otp"?"Verifikasi email":"Masuk ke CABUCI"} onClose={close}>
    {stage==="loading"&&<p role="status" className="text-sm text-slate-600">Memuat akun…</p>}
    {stage==="unavailable"&&<><p className="text-sm text-slate-600">Layanan belum tersedia. Silakan coba kembali.</p><button type="button" className={primary} onClick={close}>Kembali</button></>}
    {error&&stage!=="success"&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {stage==="email"&&<form onSubmit={send} className="space-y-3"><p className="text-sm text-slate-600">{purpose}</p><label className="block text-sm font-semibold">Email<input className={`${field} mt-1`} type="email" autoComplete="email" required maxLength={254} value={email} disabled={busy} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com"/></label><button type="submit" className={primary} disabled={busy||resendSeconds>0}>{busy?"Mengirim…":"Kirim kode"}</button></form>}
    {stage==="otp"&&<form onSubmit={verify} className="space-y-3"><p className="text-sm text-slate-600">Masukkan kode verifikasi untuk <span className="font-semibold break-all">{email}</span>.</p><label className="block text-sm font-semibold">Kode verifikasi<input ref={otpInput} className={`${field} mt-1 text-center text-xl tracking-[0.3em]`} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} disabled={busy||expirySeconds===0} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))}/></label><p className="text-center text-sm text-slate-600 tabular-nums">{expirySeconds>0?`Kode berlaku ${formatTime(expirySeconds)}`:"Kode kedaluwarsa"}</p><button type="submit" className={primary} disabled={busy||otp.length!==6||expirySeconds===0}>{busy?"Memproses…":"Verifikasi"}</button><button type="button" className={`${secondary} w-full`} disabled={busy||resendSeconds>0} onClick={()=>void send()}>{"Kirim ulang kode"}</button></form>}
    {stage==="success"&&verified&&<div className="space-y-3 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-700" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6"/></svg></div><h2 className="font-extrabold text-lg">Verifikasi Email Berhasil</h2><p className="text-sm text-slate-600">Anda sudah masuk ke CABUCI.</p><button ref={nextButton} type="button" className={primary} onClick={()=>onAuthenticated(verified)}>Lanjutkan</button></div>}
  </Modal>;
}

// V13.1 — private Seller Studio, read-only inventory.
type StudioStatus = "draft" | "published" | "held" | "sold" | "withdrawn";
type StudioCursor = {before_at:string;before_id:string};
type StudioRow = {id:string;title:string;price:number|null;status:StudioStatus;category:string;district:string;photoCount:number;image:string|null;description:string;categoryId:string;districtId:string;updatedAt:string};
const STUDIO_STATUS: Record<StudioStatus,string> = {draft:"Draf",published:"Tayang",held:"Ditahan",sold:"Terjual",withdrawn:"Ditarik"};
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
function StudioManageDialog({row,action,accountId,onClose,onRefresh,onSuccess}:{row:StudioRow;action:StudioAction;accountId:string;onClose:()=>void;onRefresh:()=>void;onSuccess:(message:string)=>void}){
  const [title,setTitle]=useState(row.title),[description,setDescription]=useState(row.description),[price,setPrice]=useState(row.price===null?"":String(row.price)),[category,setCategory]=useState(row.categoryId),[district,setDistrict]=useState(row.districtId);
  const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[reload,setReload]=useState(false);
  const lock=useRef(false),controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const edit=action==="edit",sold=action==="sold";
  const label=edit?"Simpan perubahan":sold?"Tandai terjual":"Tarik iklan";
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
      onSuccess(edit?"Perubahan iklan tersimpan.":sold?"Iklan ditandai terjual.":"Iklan berhasil ditarik.");
    }catch{setError("Perubahan belum dapat dipastikan. Muat ulang iklan.");setReload(true);}finally{window.clearTimeout(timer);lock.current=false;setBusy(false);}
  }
  return <Modal title={edit?"Edit iklan":label} onClose={()=>{if(!lock.current)onClose();}}><form className="space-y-3" onSubmit={submit}>
    {edit?<><label className="block text-sm font-semibold">Judul<input className={field} value={title} onChange={e=>setTitle(e.target.value)} minLength={3} maxLength={160} required disabled={busy||reload}/></label>
    <label className="block text-sm font-semibold">Harga (Rp)<input className={field} value={price} inputMode="numeric" onChange={e=>setPrice(e.target.value.replace(/\D/g,"").slice(0,15))} required disabled={busy||reload}/></label>
    <label className="block text-sm font-semibold">Kategori<select className={field} value={category} onChange={e=>setCategory(e.target.value)} required disabled={busy||reload}><option value="">Pilih kategori</option>{CATS.filter(c=>c.id!=="semua").map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
    <label className="block text-sm font-semibold">Lokasi<select className={field} value={district} onChange={e=>setDistrict(e.target.value)} required disabled={busy||reload}><option value="">Pilih lokasi</option>{SELLER_DISTRICT_TARGETS.map(d=><option key={d} value={d}>{DISTRICT_LABELS[d]}</option>)}</select></label>
    <label className="block text-sm font-semibold">Deskripsi<textarea className={field} rows={4} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} required disabled={busy||reload}/></label><p className="text-xs text-slate-500">Foto yang sudah tersimpan tidak berubah.</p></>:<><p className="break-words font-bold">{row.title}</p><p className="text-sm text-slate-600">{sold?"Barang akan ditandai terjual dan tidak lagi tampil di marketplace.":"Iklan tidak lagi tampil di marketplace. Data dan foto tetap tersimpan."} Pengaktifan kembali belum tersedia.</p></>}
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy||reload}/>Saya mengonfirmasi {edit?"perubahan ini":sold?"barang sudah terjual":"penarikan iklan ini"}.</label>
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

// CABUCI V15.2.1 C3: preview-only package selection; never creates reservations or payments.
// Private sandbox status: no checkout, public badge, ranking or payment changes.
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
    {(status==='active'||status==='inactive')&&<a href="/promotion-feed-preview" className="mt-2 block rounded-lg border border-blue-200 bg-blue-50 p-2 text-center font-bold text-blue-700">Lihat preview urutan iklan</a>}
  </div>;
}

function CabuciPilotPromotionV1521C3({listingId}:{listingId:string}){
  const [visible,setVisible]=useState(false);
  const [opened,setOpened]=useState(false);
  const [retry,setRetry]=useState(0);
  const [selected,setSelected]=useState<'daily'|'weekly'|'monthly'>('daily');
  const [state,setState]=useState<'loading'|'ready'|'error'|'auth'|'ineligible'>('loading');
  const [amounts,setAmounts]=useState<Record<string,number>>({});
  const plans=[{code:'daily',name:'Sundul Harian',duration:'24 jam',amount:5000,accent:'text-amber-700'},{code:'weekly',name:'Prioritas Mingguan',duration:'7 hari',amount:35000,accent:'text-blue-700'},{code:'monthly',name:'Prioritas Bulanan',duration:'1 bulan kalender',amount:125000,accent:'text-amber-700'}] as const;
  useEffect(()=>{
    setVisible(window.location.origin==='https://batam-go-app-git-staging-batam-go.vercel.app'&&listingId==='30bead5a-3dcc-42e7-9b5e-1352f257cf27');
  },[listingId]);
  useEffect(()=>{
    if(!visible||!opened)return;
    const c=new AbortController();let active=true;
    setState('loading');setAmounts({});
    const timer=window.setTimeout(()=>c.abort(),15000);
    void(async()=>{try{
      const replies=await Promise.all((['daily','weekly','monthly'] as const).map(async code=>{
        const q=new URLSearchParams({listing_id:listingId,plan:code});
        const r=await fetch('/api/cabuci-promotion-eligibility?'+q.toString(),{credentials:'same-origin',cache:'no-store',signal:c.signal});
        if(r.status===401||r.status===403)return {code,auth:false,data:null};
        if(!r.ok)throw Error('unavailable');
        return {code,auth:true,data:await r.json()};
      }));
      if(!active)return;
      if(replies.some(r=>!r.auth||r.data?.authenticated===false)){setState('auth');return;}
      if(replies.some(r=>r.data?.ok===true&&r.data?.authenticated===true&&r.data?.eligible===false)){setState('ineligible');return;}
      const prices:Record<string,number>={};
      const expected:Record<string,number>={daily:5000,weekly:35000,monthly:125000};
      for(const r of replies){const v=r.data;if(v?.ok!==true||v.scope!=='preview'||v.authenticated!==true||v.eligible!==true||v.plan!==r.code||v.price_idr!==expected[r.code]||v.checkout_enabled!==false||v.payment_authorized!==false)throw Error('unavailable');prices[r.code]=v.price_idr;}
      if(active){setAmounts(prices);setState('ready');}
    }catch{if(active)setState('error');}finally{window.clearTimeout(timer);}})();
    return()=>{active=false;window.clearTimeout(timer);c.abort();};
  },[visible,opened,listingId,retry]);
  if(!visible)return null;
  return <div className="space-y-2">
    <CabuciPilotEntitlementV1521D3A listingId={listingId}/>
    <button type="button" className="w-full rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700" aria-expanded={opened} onClick={()=>{setOpened(v=>!v);setSelected('daily');setState('loading');setAmounts({});}}> {opened?'Tutup pilihan promosi':'Promosikan'} </button>
    {opened&&<div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-slate-800">
      <h4 className="text-sm font-extrabold">Pilih paket promosi</h4>
      <p className="text-xs text-slate-500">Promosi untuk meningkatkan visibilitas iklan Anda.</p>
      {state==='loading'&&<p role="status" className="text-sm text-slate-500">Memeriksa ketersediaan paket…</p>}
      {state==='auth'&&<p role="alert" className="text-sm">Silakan masuk kembali.</p>}
      {state==='ineligible'&&<p role="status" className="text-sm">Promosi belum tersedia untuk iklan ini.</p>}
      {state==='error'&&<><p role="alert" className="text-sm">Paket belum dapat dimuat.</p><button type="button" className="text-sm font-semibold text-blue-700" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></>}
      {state==='ready'&&<>
        <div role="group" aria-label="Paket promosi" className="space-y-2">{plans.map(p=><button type="button" key={p.code} aria-pressed={selected===p.code} onClick={()=>setSelected(p.code)} className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left ${selected===p.code?'border-blue-600 bg-blue-50':'border-slate-200 bg-white'}`}><span className="min-w-0"><span className={'block text-sm font-bold '+p.accent}>{p.name}</span><span className="block text-xs text-slate-500">{p.duration}</span></span><span className="shrink-0 text-right text-sm font-bold">{fmtRp(amounts[p.code])}{selected===p.code&&<span className="block text-xs font-normal text-blue-700">Dipilih</span>}</span></button>)}</div>
        <p className="text-xs text-slate-600">Total pilihan: <strong>{fmtRp(amounts[selected])}</strong></p>
        <button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-500">Pembayaran belum tersedia</button>
      </>}
    </div>}
  </div>;
}

function SellerStudioPanel({accountId,onOpen,onSignIn,onChanged}:{accountId:string;onOpen:(id:string)=>void;onSignIn:()=>void;onChanged:()=>void}){
  const [expanded,setExpanded]=useState(false);
  const [status,setStatus]=useState<StudioStatus|"">("");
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
  function toggle(){reset();setStatus("");setManageNotice("");setExpanded(v=>!v);}
  function refreshManagement(message=""){setResumeId(null);setManage(null);setManageNotice(message);reset();setAttempt(n=>n+1);onChanged();}
  return <section className="space-y-3 rounded-2xl border border-slate-200 p-3">
    <button type="button" className="flex w-full items-center justify-between gap-2 text-left" aria-expanded={expanded} onClick={toggle}><span className="font-extrabold text-slate-800">Iklan Saya</span><span className="text-xs font-semibold text-blue-700">{expanded?"Tutup":"Lihat iklan →"}</span></button>
    {expanded&&<>
      {manageNotice&&<p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{manageNotice}</p>}
      <div className="flex flex-wrap gap-2" aria-label="Filter status iklan">{(["","published","draft","sold","withdrawn","held"] as const).map(s=><button key={s||"all"} type="button" aria-pressed={status===s} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status===s?"bg-blue-600 text-white":"bg-slate-100 text-slate-700"}`} onClick={()=>{if(s===status)return;reset();setStatus(s);}}>{s?STUDIO_STATUS[s]:"Semua"}</button>)}</div>
      {state==="loading"&&<p role="status" className="py-4 text-center text-sm text-slate-500">Memuat iklan Anda…</p>}
      {state==="auth"&&<><p role="status" className="text-sm text-slate-600">Silakan masuk kembali untuk melihat iklan Anda.</p><button type="button" className={primary} onClick={()=>{toggle();onSignIn();}}>Masuk kembali</button></>}
      {state==="error"&&<><p role="alert" className="text-sm text-slate-600">Iklan belum dapat dimuat.</p><button type="button" className={secondary} onClick={()=>{setResult(null);setState("loading");setAttempt(n=>n+1);}}>Coba lagi</button></>}
      {state==="ready"&&result&&<>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>{result.items.length} iklan · Halaman {pages.length}</span><button type="button" className="font-semibold text-blue-700" onClick={()=>{setResult(null);setState("loading");setPages([null]);setAttempt(n=>n+1);}}>Muat ulang</button></div>
        {!result.items.length&&<p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">Belum ada iklan pada status ini.</p>}
        {result.items.map(row=><article key={row.id} className="space-y-2 rounded-xl border border-slate-200 p-3"><div className="flex items-start gap-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{/* CABUCI_PRIVATE_DRAFT_THUMB_V133 */}{row.status==="draft"&&row.photoCount>0?<Photo key={row.id+":draft:"+row.updatedAt} src={"/api/cabuci-seller-draft?listing_id="+encodeURIComponent(row.id)+"&position=1&size=thumb"} alt={row.title} className="h-full w-full object-cover"/>:row.image?<Photo key={row.image} src={row.image} alt={row.title} className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-xs text-slate-500">{row.photoCount} foto</div>}</div><div className="min-w-0 flex-1 space-y-1"><h3 className="break-words text-sm font-bold">{row.title}</h3><p className="text-sm font-extrabold text-blue-700">{row.price===null?"Harga belum diisi":fmtRp(row.price)}</p><p className="break-words text-xs text-slate-500">{[row.district,row.category].filter(Boolean).join(" · ")}</p><p className={`text-xs font-semibold ${row.status==="published"?"text-green-700":"text-slate-600"}`}>{STUDIO_STATUS[row.status]} · {row.photoCount} foto</p></div></div>{row.status==="published"&&<button type="button" className={`${secondary} w-full`} onClick={()=>onOpen(row.id)}>Lihat iklan</button>}{row.status==="published"&&<CabuciPilotPromotionV1521C3 key={accountId+":"+row.id} listingId={row.id}/>}{row.status==="draft"&&<button type="button" className={primary} onClick={()=>setResumeId(row.id)}>Lanjutkan draf</button>}{(row.status==="draft"||row.status==="published")&&<div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} onClick={()=>setManage({row,action:"edit"})}>{row.status==="draft"?"Edit draf":"Edit iklan"}</button>{row.status==="published"&&<button type="button" className={secondary} onClick={()=>setManage({row,action:"sold"})}>Tandai terjual</button>}<button type="button" className={secondary} onClick={()=>setManage({row,action:"withdraw"})}>Tarik iklan</button></div>}</article>)}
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
    const url = new URL(window.location.href);url.searchParams.set("listing",ad.id);
    window.history.pushState(null,"",url.href);setLiveDetailId(ad.id);
  }
  function closeLiveDetail() {
    const url = new URL(window.location.href);url.searchParams.delete("listing");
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
  function clearSellDraft(){
    sellAbortRef.current?.abort();
    sellAbortRef.current = null;
    sellPublishRef.current = false;
    sellJobRef.current = null;
    setSellLocked(false);
    setSellSaved(false);
    setSellPublished(false);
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
    const liveTimer=location.origin==='https://batam-go-app-git-staging-batam-go.vercel.app'?window.setInterval(()=>{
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
      setAccountUnavailable(!r.ok&&r.status!==401&&r.status!==403);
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
  const marketplace = useMarketplaceFeed(feedQuery);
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
  const eligibleCampaigns=useMemo(()=>{if(!campaigns.length)return [];const counts=readCapCounts();return campaigns.filter(c=>matchesAudience(c,audienceContext)&&(!(c.frequency_cap??0)||(counts[c.id]??0)<(c.frequency_cap??0)));},[campaigns,audienceContext,feedSeed,showFeedPromos]);
  const feedCampaigns = useMemo(()=>eligibleCampaigns.filter(c=>c.format!=="top").map(asPromo),[eligibleCampaigns]);
  const topCampaign = useMemo(()=>chooseCampaigns(eligibleCampaigns.filter(c=>c.format==="top").map(c=>({...c,relevanceWeight:audienceWeight(c)})), 1, feedRandom(feedSeed ^ 0x35a827))[0], [eligibleCampaigns,feedSeed]);
  const topVisibilityRef=useAdVisibility<HTMLButtonElement>(topCampaign?.id,Boolean(showFeedPromos&&topCampaign&&(topCampaign.id==="top-original"||topCampaign.image_hash||topCampaign.slider||getMm(topCampaign))),audienceContext,topCampaign?.frequency_cap??0);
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
  function activateFeedPromo(target: PromoTarget) {
    if (busy) return;
    if (target.tab === "spotlight") { if (spot) openListing(spot); else tell("Belum ada iklan pilihan."); return; }
    if (target.tab === "home") { setSelectedCategory(target.category); setSearchQuery(""); changeTab("home"); window.scrollTo({ top: 0, behavior: "auto" }); }
    else changeTab(target.tab);
  }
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
  async function publishSavedListing() {     if (sellPublishRef.current || sellPublishing || sellPublished) return;      if (busy !== null || sellSavingRef.current) {       setSellPublishMessage("Penyimpanan masih berlangsung.");       return;     }      if (!sellSaved || !sellConfirmed) {       setSellPublishMessage("Periksa dan konfirmasi informasi iklan terlebih dahulu.");       return;     }      const job = sellJobRef.current;      if (!job || !account || !sellAuthorized ||         job.owner !== account.id ||         draftOwnerRef.current !== job.owner) {       setSellPublishMessage("Sesi draf tidak tersedia. Silakan masuk kembali.");       return;     }      if (previews.length < 1 || previews.length > 5 ||         sellUploaded !== previews.length ||         job.photoIds.length !== previews.length) {       setSellPublishMessage("Pastikan seluruh foto telah berhasil disimpan.");       return;     }      const controller = new AbortController();      sellPublishRef.current = true;     sellAbortRef.current = controller;     setSellPublishing(true);     setSellPublishMessage("Menerbitkan iklan...");      const stillCurrent = () =>       !controller.signal.aborted &&       sellJobRef.current === job &&       draftOwnerRef.current === job.owner;      const timer = setTimeout(() => controller.abort(), 30000);      try {       const response = await fetch("/api/cabuci-listing-publish", {         method: "POST",         credentials: "same-origin",         cache: "no-store",         signal: controller.signal,         headers: {"Content-Type": "application/json"},         body: JSON.stringify({           action: "publish",           listing_id: job.listingId,           confirm: true         })       });        const data = await response.json().catch(() => null);        if (!stillCurrent()) return;        if (response.status === 401) {         setSellPublishMessage("Sesi masuk telah berakhir. Silakan masuk kembali.");         return;       }        if (!response.ok || data?.ok !== true ||           data?.listing_id !== job.listingId ||           data?.status !== "published") {         setSellPublishMessage(           typeof data?.error === "string"             ? data.error             : "Penerbitan belum terkonfirmasi. Silakan coba lagi."         );         return;       }        setSellPublished(true);if(data.changed===true)cabuciNotify('publish','publish:'+job.owner+':'+job.listingId);       setSellPublishMessage("Iklan berhasil diterbitkan!");      } catch {       if (sellJobRef.current === job &&           draftOwnerRef.current === job.owner) {         setSellPublishMessage(           "Status penerbitan belum terkonfirmasi. Silakan coba lagi."         );       }     } finally {       clearTimeout(timer);        if (sellAbortRef.current === controller) {         sellAbortRef.current = null;         sellPublishRef.current = false;          if (sellJobRef.current === job &&             draftOwnerRef.current === job.owner) {           setSellPublishing(false);         }       }     }   }    function publishAd(e: FormEvent<HTMLFormElement>) {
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

    if (title.length < 3 || !description) {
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
        <style>{desktopView ? CABUCI_CSS : CABUCI_MOBILE_CSS}</style>{activeTab==="home"&&<style>{layoutCss(homeLayout)}</style>}
        {account&&!accountLoading&&!logoutBusy&&<CabuciForeground key={account.id} accountId={account.id} onOpen={()=>changeTab("chat")} onOpenRadar={()=>changeTab("radar")}/>}
        <header className="cabuci-header">
          <div className="cabuci-brand-row">
            <label className="cabuci-location-pill" aria-label="Pilih lokasi pencarian">
              <UIIcon name="pin" />
              <select value={selectedDistrict} onChange={(e) => { setSelectedDistrict(e.target.value); changeTab("home"); }}>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <em>▾</em>
            </label>
          </div>
          <div className="cabuci-search-row">
          <div className="cabuci-search">
            <input aria-label="Cari iklan" type="search" maxLength={120} value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); changeTab("home"); }} placeholder="Cari di Sini..." />
            <button type="button" aria-label={searchQuery ? "Hapus pencarian" : "Cari"} onClick={() => { if (searchQuery) setSearchQuery(""); else changeTab("home"); }}><UIIcon name={searchQuery ? "close" : "search"} /></button>
          </div>
          <CabuciNotificationBell key={accountLoading||logoutBusy?"loading":account?.id??"guest"} accountId={accountLoading||logoutBusy?null:account?.id??null} loading={accountLoading||logoutBusy} disabled={busy!==null||!!authIntent||!!gate} onLogin={()=>beginAuthentication("account")} onMessages={()=>changeTab("chat")} onRadar={()=>changeTab("radar")}/>
          <button type="button" className="cabuci-header-action" aria-label="Koleksi iklan tersimpan (bukan keranjang transaksi)" onClick={() => changeTab("favorites")}><UIIcon name="cart" /></button>
          </div>
        </header>
        <main className="cabuci-main flex-1" data-cabuci-tab={activeTab}>
          <div id="cabuci-ticker-search" style={{display:"contents"}}/>
          <SmartTicker eligible={activeTab==="home"&&!onlyFavorites&&!searchQuery.trim()&&!selectedAd&&liveDetailId===null&&!listingChat&&!openedListingChat&&!gate&&!authIntent&&!showLegal&&!busy&&!accountLoading&&!logoutBusy} category={audienceContext.category} district={audienceContext.district} onTarget={target=>{if(target==="none")return;activateFeedPromo(target==="sell"||target==="radar"||target==="favorites"?{tab:target}:{tab:"home",category:target});}}/>
          {notice && <div role="status" className={`rounded-xl p-3 text-sm ${notice.error ? "bg-red-50 text-red-800" : "bg-blue-50 text-blue-800"}`}><div className="flex justify-between gap-2"><span>{notice.text}</span><button type="button" aria-label="Tutup pemberitahuan" onClick={() => setNotice(null)}>✕</button></div></div>}
          {(activeTab === "home" || activeTab === "favorites") && <>
            {homeLayout.order.map(block=><Fragment key={block}>{block==="categories"?(activeTab === "home" && <section className="cabuci-categories" aria-label="Kategori iklan">{CATS.map((c) =>
              <button type="button" key={c.id} aria-pressed={selectedCategory === c.id} onClick={() => setSelectedCategory(c.id)} className={`cabuci-category ${selectedCategory === c.id && c.id !== "semua" ? "cabuci-category-active" : ""}`}>
                <Photo src={c.icon} alt="" className="cabuci-category-art" /><span>{c.label}</span>
              </button>)}
            </section>):block==="banner"?(showFeedPromos && topCampaign && (topCampaign.id === "top-original" && !topCampaign.image_hash && !topCampaign.slider && !getMm(topCampaign) ?
              <button ref={topVisibilityRef} type="button" className="cabuci-promo" onClick={() => {trackAd(topCampaign.id,"click",audienceContext);activateFeedPromo(asPromo(topCampaign).target);}} aria-label="Jelajahi iklan lokal CABUCI">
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
              </button> : (topCampaign.image_hash || topCampaign.slider || getMm(topCampaign)) ?
              <button ref={topVisibilityRef} type="button" className="cabuci-promo" onClick={()=>{trackAd(topCampaign.id,"click",audienceContext);activateFeedPromo(asPromo(topCampaign).target);}} aria-label={`${topCampaign.title} — ${topCampaign.cta}`}>
                {getMm(topCampaign) ? <LiveMultimedia key={getMm(topCampaign)!.snapshot} id={topCampaign.id} placement="commercial_feed" config={getMm(topCampaign)!} context={audienceContext} alt={topCampaign.title} className="cabuci-top-custom-art" fallback={topCampaign.image_hash?<img src={campaignImage(topCampaign)} alt={topCampaign.title} className="cabuci-slider-image" loading="lazy"/>:undefined}/> : topCampaign.slider ? <CommercialSliderArt key={topCampaign.slider.version} id={topCampaign.id} config={topCampaign.slider} alt={topCampaign.title} className="cabuci-top-custom-art" fallback={campaignImage(topCampaign)} top/> : <Photo key={campaignImage(topCampaign)} src={campaignImage(topCampaign)} alt={topCampaign.title} className="cabuci-top-custom-art" />}
                <span className="cabuci-promo-note">PROMO CABUCI</span>
              </button> : <FeedPromoCard promo={asPromo(topCampaign)} onActivate={activateFeedPromo} context={audienceContext} />)):(activeTab === "home" && <section className="cabuci-discovery-v142" aria-label="Temukan lebih cepat">
              <h2>Temukan lebih cepat</h2>
              <div className="cabuci-discovery-modes" role="group" aria-label="Radar dan Wanted">
                <button type="button" onClick={()=>changeTab("radar","radar")} disabled={busy!==null} className="cabuci-discovery-mode"><UIIcon name="radar"/><span><strong>Radar</strong><small>Pantau incaran</small></span></button>
                <button type="button" onClick={()=>changeTab("radar","wanted")} disabled={busy!==null} className="cabuci-discovery-mode"><UIIcon name="wanted"/><span><strong>Wanted</strong><small>Barang dicari</small></span></button>
              </div>
            </section>)}{block==="categories"&&<div id="cabuci-ticker-category" style={{display:"contents"}}/>}{block==="banner"&&<div id="cabuci-ticker-banner" style={{display:"contents"}}/>}</Fragment>)}
            {activeTab === "favorites" && <h2 className="cabuci-section-title">Favorit</h2>}
            {activeTab === "home" && <h2 className="cabuci-feed-title-v144">Iklan di Batam</h2>}
            {selectedDistrict !== "Semua Batam" && <button type="button" className={secondary} onClick={() => setSelectedDistrict("Semua Batam")}>{selectedDistrict} · Hapus filter ×</button>}
            {marketplace.loading && !marketplace.items.length && <p role="status" className="text-xs text-slate-500">Memuat iklan terbaru…</p>}
            {invalidDistrict && <p role="status" className="text-xs text-slate-500">Pilih kecamatan untuk melihat iklan aktual.</p>}
            {filteredAds.length === 0 ? <p className={panel}>{marketplace.loading ? "Memuat barang…" : marketplace.error ? "Barang belum dapat dimuat." : onlyFavorites && marketplace.cursor ? "Belum ada favorit pada halaman ini. Muat barang lainnya." : "Belum ada barang yang sesuai. Coba pencarian lain."}</p> : <div className={`cabuci-listings${activeTab === "home" ? " cabuci-listings-v143" : ""}`} aria-label={onlyFavorites ? "Iklan favorit" : "Iklan di Batam"}>{homeFeed.map((entry, entryIndex) => {
              if (entry.kind === "promo") return <FeedPromoCard key={`promo:${entry.promo.id}`} promo={entry.promo} onActivate={activateFeedPromo} context={audienceContext} />;
              const ad = entry.ad;
              return <article key={`listing:${ad.id}`} className={`cabuci-listing${activeTab === "home" && compactWidths[entryIndex] ? " cabuci-listing-third-v143" : ""}`}>
              <button type="button" className="cabuci-listing-open" onClick={() => openListing(ad)}>
                <div className="cabuci-listing-media"><Photo key={ad.image} src={/* CABUCI_LIVE_THUMBS_V133 */ CABUCI_DEMO_THUMBS_V133[ad.image] ?? (ad.image.startsWith("/api/cabuci-marketplace-photo?") ? ad.image + "&size=thumb" : ad.image)} alt={ad.title} className="cabuci-listing-photo" fast={entryIndex < 2} />{isDemoListing(ad) ? <span className="cabuci-demo-tag" title={`Lokasi simulasi: ${ad.district}`}>Contoh</span> : STAGING_TEST_IDS.has(ad.id) ? <span className="cabuci-demo-tag">Uji coba</span> : null}</div>
                <div className="cabuci-listing-copy"><h3 title={ad.title}>{ad.title}</h3><p title={fmtRp(ad.price)}>{compactRp(ad.price)}</p>{!isDemoListing(ad) && <span className="cabuci-listing-location">{ad.district}</span>}</div>
              </button>
              <button type="button" aria-label={`Favorit ${ad.title}`} aria-pressed={favorites.includes(ad.id)} onClick={() => toggleFavorite(ad.id)} className={`cabuci-heart ${favorites.includes(ad.id) ? "cabuci-heart-active" : ""}`}><UIIcon name="heart" filled={favorites.includes(ad.id)} /></button>
            </article>; })}</div>}
            {filteredAds.some(isDemoListing) && <p className="cabuci-catalog-note">Iklan berlabel Contoh adalah ilustrasi, bukan barang yang dijual.</p>}
            {marketplace.error && <div role="status" className="space-y-2"><p className="text-xs text-slate-600">Iklan aktual belum dapat dimuat.</p><button type="button" className={`${secondary} w-full`} onClick={() => marketplace.cursor ? void marketplace.more() : marketplace.retry()}>Coba lagi</button></div>}
            {!marketplace.error && marketplace.cursor && <button type="button" className={`${secondary} w-full`} disabled={marketplace.loading} onClick={() => void marketplace.more()}>{marketplace.loading ? "Memuat…" : "Muat lebih banyak"}</button>}
          </>}
          {activeTab === "radar" && <CabuciRadarWanted tab={smartSection} setTab={setSmartSection} accountId={accountLoading||logoutBusy?null:account?.id??null} onLogin={()=>beginAuthentication("account")} onOpen={id=>{if(!marketplaceUuid(id))return;const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}>{accountLoading||logoutBusy?<section className={panel}><p role="status" className="text-sm text-slate-500">Memuat akun…</p></section>:account?<CabuciRadar key={account.id} accountId={account.id} onOpen={id=>{if(!marketplaceUuid(id))return;const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}/>:<section className={panel}><h2 className="font-extrabold">CABUCI Radar</h2><p className="text-sm">Masuk untuk menyimpan barang incaran di akun Anda.</p><button type="button" className={primary} onClick={()=>beginAuthentication("account")}>Masuk</button></section>}</CabuciRadarWanted>}
          {activeTab === "sell" && sellAuthorized && <form onSubmit={publishAd} className={panel}>
            <div className="rounded-2xl bg-gradient-to-r from-teal-400 via-sky-500 to-violet-500 p-4 text-white">
              <h2 className="text-xl font-extrabold">Barangmu, peluangmu!</h2>
              <p className="mt-1 text-sm">Jual barang dengan mudah bersama CABUCI.</p>
            </div>
            <p className="text-xs text-slate-500">Gunakan informasi yang benar dan foto asli barang. Jangan sertakan informasi pribadi.</p>
            <fieldset disabled={busy !== null || sellLocked} className="space-y-3">
              <label className="block text-xs">Judul<input required maxLength={70} className={field} value={newTitle} onChange={(e) => { setNewTitle(e.target.value); }} /></label>
              <label className="block text-xs">Harga (Rp)<input required inputMode="numeric" pattern="[0-9]+" maxLength={15} className={field} value={newPrice} onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ""))} /></label>
              <label className="block text-xs">Kategori<select className={field} value={newCategory} onChange={(e) => { setNewCategory(e.target.value as Exclude<Category, "semua">); }}>{CATS.filter((c) => c.id !== "semua").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
              <label className="block text-xs">Lokasi<select required className={field} value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)}><option value="">Pilih kecamatan</option>{SELLER_DISTRICT_TARGETS.map(d => <option key={d} value={d}>{DISTRICT_LABELS[d]}</option>)}</select></label>
              <label className="block text-xs">Deskripsi<textarea required maxLength={2000} rows={4} className={field} value={newDesc} onChange={(e) => { setNewDesc(e.target.value); }} /></label>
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
                aria-label="Preview iklan"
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
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={sellConfirmed}
                        disabled={sellPublishing}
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
                        !sellConfirmed ||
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
          {activeTab === "chat" && (accountLoading ? <section className={panel}><p role="status" className="py-8 text-center text-sm text-slate-500">Memuat pesan…</p></section> : account ? openedListingChat&&openedListingChat.accountId===account.id ? <ChatConversation key={account.id+':'+openedListingChat.thread.thread_id} thread={openedListingChat.thread} accountId={account.id} initialAck={openedListingChat.ack} listing={openedListingChat.listing} onSponsorTarget={category=>activateFeedPromo({tab:"home",category})} onBack={()=>setOpenedListingChat(null)} onExpired={()=>{setOpenedListingChat(null);setAccount(null);setAccountLoading(false);setAccountUnavailable(false);setActiveTab("home");setGate("chat-login");}}/> : <ChatInbox key={account.id} accountId={account.id} onSponsorTarget={category=>activateFeedPromo({tab:"home",category})} onExplore={()=>changeTab("home")} onExpired={()=>{setAccount(null);setAccountLoading(false);setAccountUnavailable(false);setActiveTab("home");setGate("chat-login");}}/> : null)}
          {activeTab === "account" && <section className={panel}><div className="cabuci-profile-brand"><Photo src={CABUCI_LOGO} alt="Logo CABUCI" className="cabuci-profile-logo" /></div><h2 className="font-extrabold">{account?"Akun saya":"Mode Tamu"}</h2>{accountLoading?<p role="status" className="text-sm text-slate-500">Memuat akun…</p>:account?<><div className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">Email akun</p><p className="text-sm font-semibold break-all">{account.email}</p></div>{!logoutBusy&&!authIntent&&<SellerStudioPanel key={account.id} accountId={account.id} onChanged={()=>marketplace.retry()} onSignIn={()=>beginAuthentication("account")} onOpen={id=>{const url=new URL(window.location.href);url.searchParams.set("listing",id);window.history.pushState(null,"",url.href);setLiveDetailId(id);}}/>}<button type="button" className={primary} disabled={logoutBusy} onClick={()=>void logoutAccount()}>{logoutBusy?"Memproses…":"Keluar"}</button></>:<><p className="text-sm">{accountUnavailable?"Layanan akun belum tersedia.":"Jelajahi CABUCI tanpa registrasi."}</p><button type="button" className={primary} onClick={()=>beginAuthentication("account")}>Masuk</button></>}<label className="block text-xs">Lokasi pencarian<select className={field} value={selectedDistrict} onChange={e=>setSelectedDistrict(e.target.value)}>{DISTRICTS.map(d=><option key={d} value={d}>{d}</option>)}</select></label><button type="button" className={secondary} onClick={()=>{setSelectedCategory("semua");setSearchQuery("");changeTab("home");}}>Lihat iklan di lokasi ini</button><CabuciSoundSettings/>{account&&!accountLoading&&!logoutBusy&&<CabuciPushSettings key={account.id} accountId={account.id}/>}<button type="button" className={secondary} disabled={accountLoading||logoutBusy} onClick={()=>{if(!account){beginAuthentication("account");return;}setShowCommercialInquiry(v=>!v);}}> {showCommercialInquiry&&account?"Tutup iklan bisnis":"Pasang Iklan Bisnis"}</button>{account&&!accountLoading&&!logoutBusy&&showCommercialInquiry&&!authIntent&&<CommercialInquiry key={account.id} accountId={account.id}/>}<button type="button" className={secondary} onClick={()=>setShowLegal(true)}>Pusat bantuan & ketentuan</button></section>}
        </main>
        <nav aria-label="Navigasi utama" className="cabuci-nav">{TABS.map((t) => <button type="button" key={t.id} aria-label={t.label} aria-current={activeTab === t.id ? "page" : undefined} onClick={() => changeTab(t.id)} disabled={busy !== null} className={`cabuci-nav-item ${t.id === "sell" ? "cabuci-nav-sell" : ""} ${activeTab === t.id ? "cabuci-nav-active" : ""}`}>
          <span className={t.id === "sell" ? "cabuci-sell-circle" : "cabuci-nav-icon"}><UIIcon name={t.icon} /></span>{t.id !== "sell" && <span>{t.label}</span>}
        </button>)}</nav>
        <CabuciPopupDelivery eligible={activeTab==="home"&&!onlyFavorites&&!searchQuery.trim()&&!selectedAd&&liveDetailId===null&&!listingChat&&!openedListingChat&&!gate&&!authIntent&&!showLegal&&!busy&&!accountLoading&&!logoutBusy&&!marketplace.loading} context={audienceContext} onTarget={target=>activateFeedPromo(target==="sell"||target==="radar"||target==="favorites"||target==="spotlight"?{tab:target}:{tab:"home",category:target})}/>
        {listingChat&&<ListingChatStart key={listingChat.id} listing={listingChat} onClose={()=>setListingChat(null)} onOpened={(a,thread,ack)=>{setAccount(a);setAccountLoading(false);setAccountUnavailable(false);setOpenedListingChat({accountId:a.id,thread,ack,listing:listingChat});setListingChat(null);setGate(null);setNotice(null);setOnlyFavorites(false);setActiveTab("chat");window.scrollTo({top:0,behavior:"auto"});}}/>}
        {liveDetailId!==null && <LiveDetailModal key={liveDetailId} id={liveDetailId} favorite={favorites.includes(liveDetailId)} onFavorite={()=>toggleFavorite(liveDetailId)} onClose={closeLiveDetail} onChat={detail=>{closeLiveDetail();setListingChat({id:detail.id,title:detail.title,price:detail.price,district:detail.district,category:detail.category});}}/> }
        {selectedAd && <Modal title="Detail iklan" onClose={() => setSelectedAd(null)}><Photo key={selectedAd.image} src={selectedAd.image} alt={selectedAd.title} className="h-52 w-full rounded-xl object-cover" />{isDemoListing(selectedAd) && Array.isArray(selectedAd.images) && <div className="grid grid-cols-4 gap-2">{listingImages(selectedAd).filter(src => imageKey(src) !== imageKey(selectedAd.image)).slice(0, 3).map((src, i) => <Photo key={i} src={src} alt={`Foto ${i + 1}`} className="h-16 w-full rounded-lg object-cover" />)}</div>}<h3 className="font-bold">{selectedAd.title}</h3><p className="text-lg font-extrabold text-blue-700">{fmtRp(selectedAd.price)}</p><p className="text-xs text-slate-500">{selectedAd.district} · {CATS.find(c => c.id === selectedAd.category)?.label ?? selectedAd.category}{isDemoListing(selectedAd) ? " · Contoh" : ""}</p>{isDemoListing(selectedAd) ? <><p className="whitespace-pre-wrap break-words text-sm">{selectedAd.description}</p><p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Contoh katalog, bukan barang yang ditawarkan penjual. Chat tidak tersedia.</p></> : <><p className="text-sm text-slate-600">{STAGING_TEST_IDS.has(selectedAd.id) ? "Iklan pengujian. Barang ini tidak untuk dijual." : "Detail lengkap dan fitur kontak belum tersedia."}</p></>}<button type="button" className={secondary} onClick={() => toggleFavorite(selectedAd.id)}>{favorites.includes(selectedAd.id) ? "Hapus favorit" : "Simpan favorit"}</button></Modal>}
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
