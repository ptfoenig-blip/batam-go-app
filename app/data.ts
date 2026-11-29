export type Category = "semua" | "properti" | "otomotif" | "elektronik" | "perkakas" | "lainnya";

export interface AdItem {
  id: string;
  title: string;
  price: number;
  priceUnit?: string;
  category: Exclude<Category, "semua">;
  district: string;
  distanceKm: number;
  badge?: string;
  isPriority?: boolean;
  sellerName: string;
  isVerified: boolean;
  whatsapp: string;
  description: string;
  image: string;
  images?: string[];
  views?: number;
  waClicks?: number;
  condition?: "Baru" | "Bekas Mulus" | "Bekas Normal";
  ownershipProof?: string;
  quantity?: number;
  moderationStatus?: "pending" | "approved" | "rejected" | "paused" | "deleted";
  availability?: "Available" | "Negotiation" | "Reserved" | "Sold" | "Expired";
  expiresAt?: string;
  dnaFingerprint?: string;
  exactImageHash?: string;
  perceptualSig?: string;
  serialHash?: string;
  dnaStatus?: "PASS" | "REVIEW_QUEUE" | "DUPLICATE_HOLD" | "APPEAL_SUBMITTED";
  objectChecked?: boolean;
  ownershipDocsReviewed?: boolean;
  privateProofHash?: string;
}

export const BATAM_DISTRICTS = [
  "Semua Batam", "Batam Center", "Nagoya", "Batu Aji", "Sekupang",
  "Tiban", "Bengkong", "Nongsa", "Sagulung", "Baloi", "Lubuk Baja",
];

export const INITIAL_ADS: AdItem[] = [
  { id: "1", title: "Honda Scoopy Prestige Hijau 2023 Pajak Hidup", price: 16800000, category: "otomotif", district: "Batam Center", distanceKm: 1.1, badge: "RESMI NON-FTZ", isPriority: true, sellerName: "Rizky Pratama", isVerified: true, whatsapp: "6281270001111", description: "Surat lengkap STNK BPKB faktur, pajak hidup panjang, mesin halus siap pakai di Batam.", image: "/scoopy.jpg", images: ["/scoopy.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true, ownershipDocsReviewed: true },
  { id: "2", title: "Kost Eksklusif AC WiFi Dekat Mega Mall & Ferry", price: 1500000, priceUnit: "/ bln", category: "properti", district: "Batam Center", distanceKm: 1.4, badge: "SHM / LENGKAP", isPriority: true, sellerName: "Ibu Ratna", isVerified: true, whatsapp: "6281270002222", description: "Kamar bersih AC, kamar mandi dalam, parkir motor aman, dekat terminal ferry Batam Center.", image: "/kost.jpg", images: ["/kost.jpg"], condition: "Baru", moderationStatus: "approved", availability: "Available", objectChecked: true, ownershipDocsReviewed: true },
  { id: "3", title: "iPhone 13 128GB Midnight Resmi iBox Fullset", price: 7450000, category: "elektronik", district: "Nagoya", distanceKm: 2.1, badge: "MULUS 99%", isPriority: true, sellerName: "Kevin Wijaya", isVerified: true, whatsapp: "6281270003333", description: "BH 89%, Face ID & True Tone normal, bebas reset, siap cek sepuasnya di Nagoya.", image: "/kost.jpg", images: ["/kost.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true },
  { id: "4", title: "Kulkas 1 Pintu Hisense 151L Hemat Listrik", price: 1150000, category: "elektronik", district: "Bengkong", distanceKm: 2.6, badge: "BU / PINDAHAN", sellerName: "Sari Indah", isVerified: true, whatsapp: "6281270004444", description: "Dingin cepat, rak lengkap, pemakaian terawat di Bengkong Indah.", image: "/kulkas.jpg", images: ["/kulkas.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true },
  { id: "5", title: "Mesin Bor Beton & Gerinda Set Bosch Original", price: 850000, category: "perkakas", district: "Batu Aji", distanceKm: 4.8, badge: "SIAP KERJA", sellerName: "Hendri Teknik", isVerified: true, whatsapp: "6281270005555", description: "Set bor & gerinda proyek galangan/bengkel, putaran kencang normal siap tes.", image: "/kost.jpg", images: ["/kost.jpg"], condition: "Bekas Normal", moderationStatus: "approved", availability: "Available", objectChecked: true },
  { id: "6", title: "Rumah Type 45 Renovasi Siap Huni Dekat Pantai", price: 365000000, category: "properti", district: "Nongsa", distanceKm: 6.2, badge: "SHM / LENGKAP", sellerName: "Budi Santoso", isVerified: true, whatsapp: "6281270006666", description: "2 kamar tidur, dapur luas, kanopi terpasang, lingkungan tenang dekat kawasan Nongsa.", image: "/kost.jpg", images: ["/kost.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true, ownershipDocsReviewed: true },
  { id: "7", title: "Yamaha NMAX 155 ABS 2022 Khusus FTZ Batam", price: 21500000, category: "otomotif", district: "Tiban", distanceKm: 3.9, badge: "KHUSUS FTZ BATAM", sellerName: "Andi Saputra", isVerified: true, whatsapp: "6281270007777", description: "Unit terawat servis rutin bengkel resmi, dokumen FTZ Batam lengkap.", image: "/scoopy.jpg", images: ["/scoopy.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true, ownershipDocsReviewed: true },
  { id: "8", title: "Sepeda Lipat Polygon Urbano 3 Mulus Jarang Pakai", price: 2350000, category: "lainnya", district: "Sekupang", distanceKm: 5.4, badge: "NEGO HALUS", sellerName: "Dina Marlina", isVerified: true, whatsapp: "6281270008888", description: "Lipatan normal, ban tebal, cocok gowes pagi area Sekupang & Tiban.", image: "/kost.jpg", images: ["/kost.jpg"], condition: "Bekas Mulus", moderationStatus: "approved", availability: "Available", objectChecked: true },
];
