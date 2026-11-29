import { AdItem } from "./data";

export const VALID_BATAM_AREAS = new Set([
  "Batam Center", "Nagoya", "Batu Aji", "Sekupang", "Tiban", "Bengkong",
  "Nongsa", "Baloi", "Lubuk Baja", "Sungai Panas", "Piayu", "Tanjung Uncang",
  "Batu Ampar", "Sagulung", "Belakang Padang", "Bulang", "Galang",
]);

const SYNONYMS: Record<string, string[]> = {
  kos: ["kost", "kontrakan", "kamar"],
  kost: ["kos", "kontrakan", "kamar"],
  motor: ["vario", "beat", "nmax", "aerox", "vespa"],
  hp: ["iphone", "samsung", "xiaomi", "oppo", "handphone"],
  iphone: ["hp", "apple"],
};

function levenshtein1(a: string, b: string): boolean {
  if (a === b || b.includes(a)) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let diffs = 0;
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; }
    else {
      diffs++;
      if (diffs > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
  }
  return true;
}

export function searchHyperlocalBatam(params: {
  ads: AdItem[];
  query: string;
  district: string;
  radiusKm: number; // 0 = Seluruh Batam, 1, 3, 5, 10
  category: string;
  condition: string;
  maxPrice: number;
  sortBy: "nearest" | "cheapest" | "expensive" | "newest";
  onlyFavorites: boolean;
  favorites: string[];
}): AdItem[] {
  const { ads, query, district, radiusKm, category, condition, maxPrice, sortBy, onlyFavorites, favorites } = params;
  const tokens = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  let nlMaxPrice = maxPrice;
  const searchTokens: string[] = [];

  for (const t of tokens) {
    const jt = t.match(/^(\d+(?:\.\d+)?)jt$/);
    const rb = t.match(/^(\d+)rb$/);
    if (jt) nlMaxPrice = Number(jt[1]) * 1_000_000;
    else if (rb) nlMaxPrice = Number(rb[1]) * 1_000;
    else if (!["di", "yang", "dibawah", "bawah", "sekitar", "dekat", "batam"].includes(t)) searchTokens.push(t);
  }

  return ads
    .filter((ad) => {
      if (!VALID_BATAM_AREAS.has(ad.district)) return false;
      if (ad.moderationStatus && ad.moderationStatus !== "approved") return false;
      if (ad.availability && !["Available", "Negotiation", "Reserved"].includes(ad.availability)) return false;
      if (onlyFavorites && !favorites.includes(ad.id)) return false;
      if (district !== "Semua Batam" && ad.district !== district) return false;
      if (category !== "semua" && ad.category !== category) return false;
      if (condition !== "semua" && ad.condition && ad.condition !== condition) return false;
      if (radiusKm > 0 && ad.distanceKm > radiusKm) return false;
      if (nlMaxPrice > 0 && ad.price > nlMaxPrice) return false;
      if (searchTokens.length === 0) return true;

      const words = `${ad.title} ${ad.description} ${ad.district} ${ad.category}`.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
      return searchTokens.every((tok) => {
        const candidates = [tok, ...(SYNONYMS[tok] || [])];
        return candidates.some((c) => words.some((w) => levenshtein1(c, w)));
      });
    })
    .sort((a, b) => {
      if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1;
      if (sortBy === "cheapest") return a.price - b.price;
      if (sortBy === "expensive") return b.price - a.price;
      if (sortBy === "newest") return Number(b.id) - Number(a.id);
      return a.distanceKm - b.distanceKm;
    });
}
