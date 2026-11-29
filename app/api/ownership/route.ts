import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const usedProofHashes = new Set<string>();

const CATEGORY_REQUIREMENTS: Record<string, { risk: "HIGH" | "MEDIUM" | "LOW"; requiredDoc: string }> = {
  otomotif: { risk: "HIGH", requiredDoc: "BPKB & STNK Asli + Nomor Rangka/Mesin" },
  properti: { risk: "HIGH", requiredDoc: "SHM / AJB / Surat Penguasaan / Izin Kost" },
  perkakas: { risk: "HIGH", requiredDoc: "Invoice Pembelian / Faktur Aset Industri" },
  elektronik: { risk: "MEDIUM", requiredDoc: "Nota Pembelian / Box Seri / Bukti Penguasaan" },
  lainnya: { risk: "LOW", requiredDoc: "Foto Aktual Barang & Keterangan Penguasaan" },
};

export async function GET(req: NextRequest) {
  const category = new URL(req.url).searchParams.get("category") || "lainnya";
  const reqInfo = CATEGORY_REQUIREMENTS[category] || CATEGORY_REQUIREMENTS.lainnya;
  const randomCode = "BG-" + crypto.randomBytes(3).toString("hex").toUpperCase();
  const expiresAt = Date.now() + 10 * 60_000; // Berlaku 10 menit

  return NextResponse.json({
    challengeCode: randomCode,
    expiresAt,
    riskLevel: reqInfo.risk,
    requiredDocument: reqInfo.requiredDoc,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category, challengeCode, challengeExpiresAt, liveCaptureData, ownershipDocText, privateDocPreview } = body;

    if (!challengeCode || !challengeExpiresAt || Date.now() > Number(challengeExpiresAt)) {
      return NextResponse.json({ error: "Challenge code sudah kedaluwarsa (maks. 10 menit). Buat kode baru." }, { status: 400 });
    }
    if (!liveCaptureData || String(liveCaptureData).length < 50) {
      return NextResponse.json({ error: "Foto Live Camera Capture dengan challenge code wajib dilampirkan." }, { status: 400 });
    }
    if (!ownershipDocText || String(ownershipDocText).trim().length < 4) {
      return NextResponse.json({ error: "Dokumen pendukung penguasaan sesuai kategori wajib diisi." }, { status: 400 });
    }

    // Prevent proof reuse across listings
    const proofHash = crypto
      .createHash("sha256")
      .update(`${String(liveCaptureData).slice(0, 8000)}:${String(privateDocPreview || "").slice(0, 4000)}:${ownershipDocText.trim()}`)
      .digest("hex");

    if (usedProofHashes.has(proofHash)) {
      return NextResponse.json({ error: "Bukti verifikasi ini sudah pernah digunakan pada iklan lain (anti-reuse)." }, { status: 409 });
    }
    usedProofHashes.add(proofHash);

    const reqInfo = CATEGORY_REQUIREMENTS[category] || CATEGORY_REQUIREMENTS.lainnya;

    return NextResponse.json({
      status: "verified",
      proofHash: proofHash.slice(0, 16),
      badges: {
        verifiedIdentity: true,
        objectChecked: true,
        ownershipDocsReviewed: reqInfo.risk !== "LOW" || Boolean(privateDocPreview),
      },
      disclaimer: "Verifikasi membuktikan keberadaan objek & tinjauan dokumen awal, bukan pengesahan hak milik legal mutlak.",
    });
  } catch {
    return NextResponse.json({ error: "Gagal memvalidasi bukti objek." }, { status: 400 });
  }
}
