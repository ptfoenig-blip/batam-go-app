import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const inFlightLocks = new Set<string>();

function normalizeTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  a.forEach((tok) => {
    if (b.has(tok)) inter += 1;
  });
  return inter / (a.size + b.size - inter);
}

export async function POST(req: NextRequest) {
  let lockKey = "";
  try {
    const body = await req.json();
    const {
      mode = "create",
      listingId,
      title = "",
      description = "",
      category = "",
      serialNumber = "",
      imageData = "",
      existingListings = [],
      thresholds = { review: 55, block: 85 },
    } = body;

    const exactImageHash = crypto.createHash("sha256").update(String(imageData).slice(0, 12000)).digest("hex");
    // Perceptual coarse signature (samples structural byte intervals)
    const perceptualSig = crypto
      .createHash("md5")
      .update(String(imageData).slice(0, 2048) + ":" + String(imageData).slice(-2048))
      .digest("hex");
    const serialHash = serialNumber.trim()
      ? crypto.createHash("sha256").update(serialNumber.trim().toUpperCase()).digest("hex")
      : "";

    lockKey = serialHash || exactImageHash;
    if (inFlightLocks.has(lockKey)) {
      return NextResponse.json({ error: "Concurrent publishing terdeteksi. Sedang memproses objek ini." }, { status: 409 });
    }
    inFlightLocks.add(lockKey);

    const newTokens = normalizeTokens(`${title} ${description}`);
    let highestScore = 0;
    let matchedListingId: string | null = null;
    const signals: string[] = [];

    for (const item of existingListings) {
      if (listingId && item.id === listingId) continue;
      if (item.availability === "Sold" || item.moderationStatus === "deleted") continue;

      let score = 0;
      const itemSignals: string[] = [];

      // 1. Serial / IMEI / Nomor Rangka match
      if (serialHash && item.serialHash && serialHash === item.serialHash) {
        score += 75;
        itemSignals.push("Nomor Seri / Rangka / IMEI Identik");
      }

      // 2. Exact image file hash match
      if (item.exactImageHash && item.exactImageHash === exactImageHash) {
        score += 65;
        itemSignals.push("Exact File Hash Foto Identik");
      } else if (item.perceptualSig && item.perceptualSig === perceptualSig) {
        // 3. Perceptual visual similarity (indication only, never auto-reject alone)
        score += 40;
        itemSignals.push("Kemiripan Perceptual Visual");
      }

      // 4. Attribute + description semantic overlap
      const existingTokens = normalizeTokens(`${item.title || ""} ${item.description || ""}`);
      const textSim = jaccardSimilarity(newTokens, existingTokens);
      if (item.category === category && textSim > 0.45) {
        const textScore = Math.round(textSim * 35);
        score += textScore;
        itemSignals.push(`Kemiripan Atribut & Deskripsi (${Math.round(textSim * 100)}%)`);
      }

      const capped = Math.min(100, score);
      if (capped > highestScore) {
        highestScore = capped;
        matchedListingId = item.id;
        signals.splice(0, signals.length, ...itemSignals);
      }
    }

    const dnaFingerprint = `DNA-${perceptualSig.slice(0, 8).toUpperCase()}-${exactImageHash.slice(0, 6).toUpperCase()}`;

    let decision: "PASS" | "REVIEW_QUEUE" | "DUPLICATE_HOLD" = "PASS";
    if (highestScore >= thresholds.block) {
      decision = "DUPLICATE_HOLD";
    } else if (highestScore >= thresholds.review) {
      decision = "REVIEW_QUEUE";
    }

    return NextResponse.json({
      mode,
      dnaFingerprint,
      exactImageHash,
      perceptualSig,
      serialHash,
      similarityScore: highestScore,
      matchedListingId,
      signals,
      decision,
      aiAdvisory:
        decision === "PASS"
          ? "Objek dinyatakan unik. Tidak ditemukan indikasi duplikasi lintas akun."
          : decision === "REVIEW_QUEUE"
          ? "Indikasi kemiripan terdeteksi. Masuk antrean tinjauan Admin (bukan penolakan otomatis)."
          : "Kemiripan sangat tinggi dengan listing aktif. Ditahan untuk tinjauan Admin / pengajuan banding.",
    });
  } catch {
    return NextResponse.json({ error: "Gagal memproses Object DNA." }, { status: 400 });
  } finally {
    if (lockKey) inFlightLocks.delete(lockKey);
  }
}
