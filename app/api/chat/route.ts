import { NextRequest, NextResponse } from "next/server";

const rateWindow = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      action = "message", // message | offer | counter | accept | reject | reserve | review
      senderId = "user-btm",
      text = "",
      offerAmount = 0,
      hasAttachment = false,
    } = body;

    // Anti-spam rate limiter (maks 8 aksi per 30 detik)
    const now = Date.now();
    const history = (rateWindow.get(senderId) || []).filter((ts) => now - ts < 30_000);
    if (history.length >= 8) {
      return NextResponse.json({ error: "Anti-spam CABUCI: Terlalu banyak pesan beruntun. Tunggu beberapa detik." }, { status: 429 });
    }
    history.push(now);
    rateWindow.set(senderId, history);

    if (action === "message") {
      const clean = String(text).trim();
      if (!clean && !hasAttachment) {
        return NextResponse.json({ error: "Pesan atau lampiran foto wajib diisi." }, { status: 400 });
      }
      if (/(https?:\/\/|www\.|bit\.ly|tinyurl|t\.me\/|wa\.me\/)/i.test(clean)) {
        return NextResponse.json({ error: "Demi keamanan dari phishing, tautan eksternal diblokir di Smart Chat CABUCI." }, { status: 400 });
      }
      return NextResponse.json({ status: "sent", timestamp: now });
    }

    if (action === "offer" || action === "counter") {
      const price = Number(offerAmount || 0);
      if (price < 1000) {
        return NextResponse.json({ error: "Nominal penawaran minimal Rp 1.000." }, { status: 400 });
      }
      return NextResponse.json({
        status: action === "offer" ? "offer_submitted" : "counter_submitted",
        offerAmount: price,
        note: "Negosiasi murni tanpa pembayaran di CABUCI.",
      });
    }

    if (action === "accept" || action === "reject" || action === "reserve") {
      return NextResponse.json({
        status: action,
        listingAvailability: action === "reserve" ? "Reserved" : undefined,
        note:
          action === "reserve"
            ? "Barang ditandai Reserved (Booked). Lanjutkan COD langsung secara aman di Batam."
            : `Penawaran berstatus ${action.toUpperCase()}.`,
      });
    }

    if (action === "review") {
      const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
      return NextResponse.json({
        status: "verified_review_recorded",
        rating,
        policy: "Reputasi diperbarui berdasarkan interaksi sah terverifikasi. Laporan mentah tidak memberi penalti otomatis.",
      });
    }

    return NextResponse.json({ error: "Aksi chat tidak dikenali." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Gagal memproses Smart Chat CABUCI." }, { status: 400 });
  }
}
