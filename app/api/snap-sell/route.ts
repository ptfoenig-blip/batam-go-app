import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fileName = "", hint = "", existingListings = [] } = body;
    const raw = `${fileName} ${hint}`.toLowerCase();

    // Detect category & observable draft attributes without fabricating specs/authenticity
    let category: "properti" | "otomotif" | "elektronik" | "perkakas" | "lainnya" = "lainnya";
    let suggestedTitle = "Barang Siap Pakai Area Batam";
    let observableAttrs = "Kondisi fisik tampak terawat sesuai foto aktual.";

    if (/(motor|vario|beat|nmax|aerox|mobil|avanza|brio|vespa|helm)/.test(raw)) {
      category = "otomotif";
      suggestedTitle = "Unit Kendaraan / Otomotif Terawat Batam";
      observableAttrs = "Bodi dan kelengkapan luar tampak utuh pada foto. Harap cek langsung nomor rangka, STNK/BPKB, dan status FTZ saat COD.";
    } else if (/(iphone|samsung|hp|laptop|macbook|ipad|tv|kulkas|ac|kamera)/.test(raw)) {
      category = "elektronik";
      suggestedTitle = "Perangkat Elektronik Siap Pakai Batam";
      observableAttrs = "Unit fisik tampak bersih pada foto. Pembeli disarankan mengecek fungsi layar, baterai, dan IMEI/seri saat bertemu.";
    } else if (/(kost|rumah|ruko|kavling|apartemen|kamar|tanah)/.test(raw)) {
      category = "properti";
      suggestedTitle = "Hunian / Properti Strategis Batam";
      observableAttrs = "Tampak bangunan sesuai foto lokasi. Pastikan kelengkapan SHM/AJB/izin kost saat survei lokasi.";
    } else if (/(bor|gerinda|mesin|las|perkakas|genset|kompresor)/.test(raw)) {
      category = "perkakas";
      suggestedTitle = "Peralatan & Perkakas Kerja Batam";
      observableAttrs = "Unit alat tampak kokoh pada foto. Silakan uji nyala unit langsung di lokasi penjual.";
    }

    // Estimate price ONLY when >= 2 comparable active listings exist in CABUCI
    const comparables = Array.isArray(existingListings)
      ? existingListings.filter((item: Record<string, unknown>) => item.category === category && Number(item.price || 0) > 0)
      : [];

    let priceEstimate: { available: boolean; min?: number; max?: number; sampleCount: number; message: string };
    if (comparables.length >= 2) {
      const prices = comparables.map((c: Record<string, unknown>) => Number(c.price)).sort((a: number, b: number) => a - b);
      const min = prices[0];
      const max = prices[prices.length - 1];
      priceEstimate = {
        available: true,
        min,
        max,
        sampleCount: prices.length,
        message: `Referensi ${prices.length} iklan serupa di CABUCI: Rp ${min.toLocaleString("id-ID")} – Rp ${max.toLocaleString("id-ID")}`,
      };
    } else {
      priceEstimate = {
        available: false,
        sampleCount: comparables.length,
        message: "Data pembanding belum cukup (minimal 2 iklan serupa). Silakan tentukan harga secara manual.",
      };
    }

    return NextResponse.json({
      status: "draft_ready",
      advisory: "Draf AI bersifat saran awal. Wajib diperiksa dan dikonfirmasi penjual.",
      draft: {
        category,
        title: suggestedTitle,
        condition: "Bekas Mulus",
        description: `${observableAttrs}\n\nCatatan Penjual: [Lengkapi kelengkapan surat/aksesoris & lokasi COD di Batam]`,
      },
      priceEstimate,
    });
  } catch {
    return NextResponse.json({ error: "AI Snap & Sell sedang sibuk. Lanjutkan pengisian manual." }, { status: 503 });
  }
}
