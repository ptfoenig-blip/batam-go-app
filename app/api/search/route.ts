import { NextRequest, NextResponse } from "next/server";

const ALLOWED_BATAM_DISTRICTS = new Set([
  "Batam Center", "Nagoya", "Batu Aji", "Sekupang", "Tiban", "Bengkong",
  "Nongsa", "Baloi", "Lubuk Baja", "Sungai Panas", "Piayu", "Tanjung Uncang",
  "Batu Ampar", "Sagulung", "Belakang Padang", "Bulang", "Galang",
]);

const SYNONYM_MAP: Record<string, string[]> = {
  kos: ["kost", "kontrakan", "kamar", "indekos"],
  kost: ["kos", "kontrakan", "kamar"],
  motor: ["vario", "beat", "nmax", "aerox", "vespa", "sepeda motor"],
  hp: ["iphone", "samsung", "xiaomi", "oppo", "handphone", "ponsel"],
  iphone: ["hp", "apple", "ios"],
  bor: ["perkakas", "gerinda", "mesin", "alat"],
};

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return dp[a.length];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      listings = [],
      query = "",
      district = "Semua Batam",
      radiusKm = 0, // 0 = Seluruh Batam, atau 1, 3, 5, 10
      category = "semua",
      condition = "semua",
      minPrice = 0,
      maxPrice = 0,
      sortBy = "nearest", // nearest | cheapest | expensive | newest
    } = body;

    // Parse natural language hints (e.g. "kost nagoya dibawah 2jt")
    const rawTokens = String(query).toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
    let inferredMaxPrice = Number(maxPrice || 0);
    const cleanedTokens: string[] = [];

    for (const tok of rawTokens) {
      const jtMatch = tok.match(/^(\d+(?:\.\d+)?)jt$/);
      const rbMatch = tok.match(/^(\d+)rb$/);
      if (jtMatch) {
        inferredMaxPrice = Number(jtMatch[1]) * 1_000_000;
      } else if (rbMatch) {
        inferredMaxPrice = Number(rbMatch[1]) * 1_000;
      } else if (!["di", "yang", "murah", "dibawah", "bawah", "sekitar", "dekat", "batam"].includes(tok)) {
        cleanedTokens.push(tok);
      }
    }

    const results = listings.filter((ad: Record<string, unknown>) => {
      // Enforce Batam-only operational boundary
      if (!ALLOWED_BATAM_DISTRICTS.has(String(ad.district || ""))) return false;
      if (ad.moderationStatus && ad.moderationStatus !== "approved") return false;
      if (ad.availability && !["Available", "Negotiation", "Reserved"].includes(String(ad.availability))) return false;
      if (district !== "Semua Batam" && ad.district !== district) return false;
      if (category !== "semua" && ad.category !== category) return false;
      if (condition !== "semua" && ad.condition && ad.condition !== condition) return false;

      const dist = Number(ad.distanceKm || 0);
      if (Number(radiusKm) > 0 && dist > Number(radiusKm)) return false;

      const price = Number(ad.price || 0);
      if (Number(minPrice) > 0 && price < Number(minPrice)) return false;
      if (inferredMaxPrice > 0 && price > inferredMaxPrice) return false;

      if (cleanedTokens.length === 0) return true;

      const haystackWords = `${ad.title || ""} ${ad.description || ""} ${ad.district || ""} ${ad.category || ""}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

      return cleanedTokens.every((qTok) => {
        const expanded = [qTok, ...(SYNONYM_MAP[qTok] || [])];
        return expanded.some((term) =>
          haystackWords.some((hw) => hw.includes(term) || (term.length >= 4 && editDistance(term, hw) <= 1))
        );
      });
    });

    results.sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
      if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1;
      if (sortBy === "cheapest") return Number(a.price || 0) - Number(b.price || 0);
      if (sortBy === "expensive") return Number(b.price || 0) - Number(a.price || 0);
      if (sortBy === "newest") return Number(b.id || 0) - Number(a.id || 0);
      return Number(a.distanceKm || 0) - Number(b.distanceKm || 0);
    });

    return NextResponse.json({
      count: results.length,
      inferredMaxPrice,
      results,
      privacyNote: "Jarak dihitung berdasarkan titik pusat kecamatan Batam (tanpa koordinat rumah penjual).",
    });
  } catch {
    return NextResponse.json({ error: "Gagal memproses pencarian hyperlocal." }, { status: 400 });
  }
}
