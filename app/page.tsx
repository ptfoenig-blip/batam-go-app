"use client";

import React, { useState, useEffect, useMemo } from "react";
import { INITIAL_ADS, BATAM_DISTRICTS, AdItem, Category } from "./data";
import { searchHyperlocalBatam } from "./hyperlocal";
type TabType = "home" | "radar" | "sell" | "chat" | "account";
type ChatMsg = { sender: "buyer" | "seller"; text: string; time: string; image?: string; offer?: { amount: number; status: "pending" | "countered" | "accepted" | "rejected" | "reserved" } };
type RadarItem = { id: string; keyword: string; category: Category; district: string; maxBudget: number };

const BANNED_WORDS = ["judi", "slot", "gacor", "narkoba", "sabu", "senpi", "pistol", "bodong", "curian", "ilegal", "porn", "bokep"];
const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");

export default function BatamGoApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [ads, setAds] = useState<AdItem[]>(INITIAL_ADS);
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [searchQuery, setSearchQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState<number>(0);
  const [sortBy, setSortBy] = useState<"nearest" | "cheapest" | "expensive" | "newest">("nearest");
  const [filterCondition, setFilterCondition] = useState("semua");
  const [savedSearches, setSavedSearches] = useState<string[]>(["Kost Batam Center", "Honda Vario FTZ"]);

  const [selectedAd, setSelectedAd] = useState<AdItem | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [chatAd, setChatAd] = useState<AdItem | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [blockedWaList, setBlockedWaList] = useState<string[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [offerInput, setOfferInput] = useState("");
  const [chatImgPreview, setChatImgPreview] = useState("");
  const [sellerReputation, setSellerReputation] = useState({ score: 4.9, responseRate: "98% (< 5 mnt)", accountAge: "14 Bulan", verifiedReviews: 24 });

  const [radars, setRadars] = useState<RadarItem[]>([
    { id: "r1", keyword: "Kost AC Batam Center", category: "properti", district: "Batam Center", maxBudget: 2000000 },
  ]);
  const [radarKeyword, setRadarKeyword] = useState("");
  const [radarDistrict, setRadarDistrict] = useState("Semua Batam");
  const [radarBudget, setRadarBudget] = useState("");

  const [verifyStatus, setVerifyStatus] = useState<"Unverified" | "Pending" | "Verified" | "Rejected" | "Suspended">("Unverified");
  const [regContact, setRegContact] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [kycDocType, setKycDocType] = useState("KTP Domisili Batam");
  const [pdpConsent, setPdpConsent] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState<Exclude<Category, "semua">>("properti");
  const [newDistrict, setNewDistrict] = useState("Batam Center");
  const [newDesc, setNewDesc] = useState("");
  const [ftzStatus, setFtzStatus] = useState("Resmi Nasional / Non-FTZ");
  const [customTag, setCustomTag] = useState("");
  const [newCondition, setNewCondition] = useState<"Baru" | "Bekas Mulus" | "Bekas Normal">("Bekas Mulus");
  const [ownershipProof, setOwnershipProof] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [expiryDays, setExpiryDays] = useState("30");
  const [serialNumber, setSerialNumber] = useState("");
  const [challengeCode, setChallengeCode] = useState("");
  const [challengeExpiresAt, setChallengeExpiresAt] = useState(0);
  const [liveCapturePreview, setLiveCapturePreview] = useState("");
  const [privateDocFile, setPrivateDocFile] = useState("");
  const [dnaHoldInfo, setDnaHoldInfo] = useState<{ score: number; signals: string[]; dnaFingerprint: string } | null>(null);
  const [appealText, setAppealText] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPriceNote, setAiPriceNote] = useState("");
  const [aiConfirmed, setAiConfirmed] = useState(true);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [promoModal, setPromoModal] = useState<{ ad: AdItem; type: string; price: number } | null>(null);
  const [reportModal, setReportModal] = useState<AdItem | null>(null);
  const [reportReason, setReportReason] = useState("Indikasi Penipuan / Iklan Fiktif");
  const [showLegal, setShowLegal] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("batamgo_ads_v3");
      if (saved) setAds(JSON.parse(saved));
      const savedChats = localStorage.getItem("batamgo_chats_v1");
      if (savedChats) setChats(JSON.parse(savedChats));
      const savedFav = localStorage.getItem("batamgo_fav_v1");
      if (savedFav) setFavorites(JSON.parse(savedFav));
      const savedBlocked = localStorage.getItem("batamgo_blocked_wa_v1");
      if (savedBlocked) setBlockedWaList(JSON.parse(savedBlocked));
    } catch {}
    const t = setTimeout(() => setIsLoading(false), 300);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setSpotlightIdx((i) => (i + 1) % 3), 4000);
    return () => clearInterval(timer);
  }, []);

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
    setFavorites(next);
    try { localStorage.setItem("batamgo_fav_v1", JSON.stringify(next)); } catch {}
  };

    const filteredAds = useMemo(
    () => searchHyperlocalBatam({ ads, query: searchQuery, district: selectedDistrict, radiusKm, category: selectedCategory, condition: filterCondition, maxPrice: 0, sortBy, onlyFavorites, favorites }),
    [ads, searchQuery, selectedDistrict, radiusKm, selectedCategory, filterCondition, sortBy, onlyFavorites, favorites]
  );
    const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files).slice(0, 4 - previews.length) : [];
    for (const f of files) {
      const dataUrl = await new Promise<string>((res) => {
        const u = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas");
          const sc = Math.min(1, 480 / img.width);
          c.width = img.width * sc;
          c.height = img.height * sc;
          c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u);
          res(c.toDataURL("image/jpeg", 0.65));
        };
        img.onerror = () => { URL.revokeObjectURL(u); res(""); };
        img.src = u;
      });
      if (dataUrl) setPreviews((p) => [...p, dataUrl].slice(0, 4));
    }
  };

  const publishAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyStatus !== "Verified") { alert(`Status identitas Anda: ${verifyStatus}. Harap verifikasi terlebih dahulu.`); return; }
    if (!agreedTerms) { alert("Anda wajib mencentang persetujuan Syarat & Ketentuan BATAM GO."); return; }
    const foundBanned = BANNED_WORDS.find((w) => `${newTitle} ${newDesc}`.toLowerCase().includes(w));
    if (foundBanned) { alert(`⚠️ Iklan ditolak karena mengandung kata terlarang ("${foundBanned}").`); return; }
    const price = Number(newPrice.replace(/\D/g, "") || "0");
    if (!newTitle.trim() || price < 1000 || !newDesc.trim()) return;
    if (!ownershipProof.trim()) { alert("Bukti penguasaan objek wajib diisi."); return; }
    if (!aiConfirmed) { alert("Harap periksa dan centang konfirmasi hasil draf AI terlebih dahulu."); return; }
    const ownRes = await fetch("/api/ownership", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: newCategory, challengeCode, challengeExpiresAt, liveCaptureData: liveCapturePreview, ownershipDocText: ownershipProof, privateDocPreview: privateDocFile }),
    });
    const ownData = await ownRes.json();
    if (!ownRes.ok) { alert(ownData.error || "Bukti penguasaan objek wajib dilengkapi."); return; }

    const dnaRes = await fetch("/api/object-dna", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: editingAdId ? "edit" : "create", listingId: editingAdId, title: newTitle, description: newDesc, category: newCategory, serialNumber, imageData: previews.at(0) || "/kost.jpg", existingListings: ads }),
    });
    const dnaData = await dnaRes.json();
    if (!dnaRes.ok) { alert(dnaData.error || "Gagal cek Object DNA."); return; }
    if (dnaData.decision === "DUPLICATE_HOLD") {
      setDnaHoldInfo({ score: dnaData.similarityScore, signals: dnaData.signals, dnaFingerprint: dnaData.dnaFingerprint });
      alert(`⚠️ OBJECT DNA (${dnaData.similarityScore}%): ${dnaData.aiAdvisory}`);
      return;
    }

    const imgs = previews.length ? previews : ["/kost.jpg"];
    const isFtzCat = newCategory === "otomotif" || newCategory === "elektronik";
    const badge = customTag || (isFtzCat ? (ftzStatus.includes("Khusus") ? "KHUSUS FTZ BATAM" : "RESMI NON-FTZ") : "TERVERIFIKASI");
    const item: AdItem = {
      id: editingAdId || Date.now().toString(), title: newTitle.trim().slice(0, 70), price,
      priceUnit: newCategory === "properti" && newTitle.toLowerCase().includes("kost") ? "/ bln" : undefined,
      category: newCategory, district: newDistrict, distanceKm: 0.5, badge,
      sellerName: "Penjual Batam", isVerified: true,
      whatsapp: regContact ? `62${regContact.replace(/\D/g, "").replace(/^0/, "")}` : "6281270009999",
      description: newDesc.trim().slice(0, 600), image: imgs.at(0) || "/kost.jpg", images: imgs, views: 1, waClicks: 0,
      condition: newCondition, ownershipProof: ownershipProof.trim(), quantity: Math.max(1, Number(newQuantity || "1")),
      moderationStatus: "approved", availability: "Available",
      expiresAt: new Date(Date.now() + Number(expiryDays || "30") * 86_400_000).toLocaleDateString("id-ID"),
      dnaFingerprint: dnaData.dnaFingerprint, exactImageHash: dnaData.exactImageHash, perceptualSig: dnaData.perceptualSig, serialHash: dnaData.serialHash, dnaStatus: dnaData.decision,
      objectChecked: ownData.badges?.objectChecked, ownershipDocsReviewed: ownData.badges?.ownershipDocsReviewed, privateProofHash: ownData.proofHash,
    };
    const next = editingAdId ? ads.map((a) => (a.id === editingAdId ? item : a)) : [item, ...ads];
    setAds(next);
    try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
    setEditingAdId(null); setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); setPreviews([]); setAgreedTerms(false); setActiveTab("home");
  };

  const sendMsg = (txt?: string) => {
    const content = (txt ?? chatInput).trim();
    if (!content || !chatAd) return;
    if (/(https?:\/\/|www\.|bit\.ly|tinyurl|t\.me\/)/i.test(content)) { alert("⚠️ Demi keamanan dari phishing, tautan luar diblokir di chat."); return; }
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const prev = chats[chatAd.id] || [];
    const updated: Record<string, ChatMsg[]> = { ...chats, [chatAd.id]: [...prev, { sender: "buyer", text: content, time }] };
    setChats(updated);
    setChatInput("");
    try { localStorage.setItem("batamgo_chats_v1", JSON.stringify(updated)); } catch {}
  };
  const handleOfferAction = async (action: "offer" | "counter" | "accept" | "reject" | "reserve", amount?: number) => {
    if (!chatAd) return;
    const price = amount ?? Number(offerInput.replace(/\D/g, "") || "0");
    const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, offerAmount: price }) });
    const data = await res.json();
    if (!res.ok) { alert(data.error || "Gagal memproses penawaran."); return; }
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const labelMap = {
      offer: `💰 Mengajukan Penawaran: ${fmtRp(price)}`,
      counter: `🔄 Penawaran Balik (Counter): ${fmtRp(price)}`,
      accept: `✅ Penawaran Disetujui (${fmtRp(price)})`,
      reject: `❌ Penawaran Ditolak`,
      reserve: `🔒 Barang Dikunci (Reserved) — Lanjut COD Batam tanpa transfer di CABUCI`,
    };
    const statusMap = { offer: "pending", counter: "countered", accept: "accepted", reject: "rejected", reserve: "reserved" } as const;
    const prev = chats[chatAd.id] || [];
    const updated = { ...chats, [chatAd.id]: [...prev, { sender: "buyer" as const, text: labelMap[action], time, offer: { amount: price, status: statusMap[action] } }] };
    setChats(updated);
    setOfferInput("");
    if (action === "reserve") {
      const nextAds = ads.map((a) => (a.id === chatAd.id ? { ...a, availability: "Reserved" as const } : a));
      setAds(nextAds);
      try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(nextAds)); } catch {}
    }
    try { localStorage.setItem("batamgo_chats_v1", JSON.stringify(updated)); } catch {}
  };

  const CATEGORIES: { id: Category; label: string; icon: string }[] = [
    { id: "semua", label: "Semua", icon: "✨" },
    { id: "properti", label: "Properti", icon: "🏠" },
    { id: "otomotif", label: "Otomotif", icon: "🚗" },
    { id: "elektronik", label: "Elektronik", icon: "📱" },
    { id: "perkakas", label: "Perkakas", icon: "🛠️" },
    { id: "lainnya", label: "Lainnya", icon: "📦" },
  ];
    const CAT_ICONS: Record<Category, { bg: string; icon: string }> = {
    semua: { bg: "bg-violet-100 text-violet-700", icon: "💠" },
    properti: { bg: "bg-emerald-100 text-emerald-700", icon: "🏠" },
    otomotif: { bg: "bg-sky-100 text-sky-700", icon: "🛵" },
    elektronik: { bg: "bg-indigo-100 text-indigo-700", icon: "📱" },
    perkakas: { bg: "bg-amber-100 text-amber-700", icon: "🛠️" },
    lainnya: { bg: "bg-rose-100 text-rose-700", icon: "🎁" },
  };

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md bg-[#F5F7FA] min-h-screen flex flex-col shadow-xl relative pb-24">
        {/* CURVED HERO HEADER (TRAVELOKA & SHOPEE STYLE) */}
        <header className="bg-gradient-to-br from-[#6D28D9] via-[#9333EA] to-[#FF5722] px-4 pt-3.5 pb-8 rounded-b-[28px] shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="bg-white/95 backdrop-blur px-3 py-1 rounded-2xl shadow-sm">
              <img src="/logo-cabuci.png" alt="CABUCI Batam" className="h-10 w-auto object-contain select-none" />
            </div>
            <div className="flex items-center gap-2">
              <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} aria-label="Pilih Lokasi Batam" className="bg-white/20 backdrop-blur text-white border border-white/30 text-xs font-bold rounded-full px-3 py-1.5 max-w-[145px] truncate outline-none">
                {BATAM_DISTRICTS.map((d) => <option key={d} value={d} className="text-slate-900">📍 {d}</option>)}
              </select>
              <button onClick={() => setOnlyFavorites(!onlyFavorites)} aria-label="Favorit" className="w-8 h-8 rounded-full bg-white/20 backdrop-blur border border-white/30 text-white flex items-center justify-center text-xs font-bold">
                {onlyFavorites ? "❤️" : "🤍"}
              </button>
            </div>
          </div>

          {/* SEARCH BAR WITH INTEGRATED CAMERA SNAP & SELL ICON */}
          <div className="relative flex items-center bg-white rounded-2xl shadow-md px-3.5 py-2.5">
            <span className="text-slate-400 text-sm mr-2">🔍</span>
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari mobil, kost, HP, perkakas di Batam..." className="flex-1 text-xs text-slate-800 placeholder-slate-400 bg-transparent outline-none" />
            {searchQuery && <button onClick={() => setSearchQuery("")} className="text-slate-400 text-xs font-bold mr-2">✕</button>}
            <button onClick={() => setActiveTab("sell")} title="Snap & Sell (Foto Barang)" className="pl-2.5 border-l border-slate-200 text-purple-600 text-base leading-none">📷</button>
          </div>
        </header>

        <main className="flex-1">
          {activeTab === "home" && (
            <div className="px-3.5 space-y-4" onContextMenu={(e) => e.preventDefault()}>
              {/* FLOATING CATEGORY & QUICK ACTION CARD (TRAVELOKA & OLX STYLE) */}
              <div className="-mt-5 bg-white rounded-2xl p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.06)] border border-slate-100 space-y-3">
                <div className="grid grid-cols-3 gap-y-3 gap-x-2">
                  {CATEGORIES.map((c) => {
                    const active = selectedCategory === c.id;
                    const st = CAT_ICONS[c.id];
                    return (
                      <button key={c.id} onClick={() => setSelectedCategory(c.id)} className="flex flex-col items-center gap-1.5 group">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-transform group-active:scale-95 ${active ? "bg-gradient-to-br from-[#7C3AED] to-[#FF5722] text-white shadow-md ring-2 ring-purple-200" : `${st.bg}`}`}>
                          {st.icon}
                        </div>
                        <span className={`text-[11px] font-bold tracking-tight ${active ? "text-purple-700" : "text-slate-700"}`}>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button onClick={() => setActiveTab("sell")} className="py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF5722] font-extrabold text-[11px] flex items-center justify-center gap-1.5 transition">
                    <span>📸</span><span>Snap &amp; Sell AI</span>
                  </button>
                  <button onClick={() => setActiveTab("radar")} className="py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0194F3] font-extrabold text-[11px] flex items-center justify-center gap-1.5 transition">
                    <span>🧭</span><span>Cabuci Radar ({radars.length})</span>
                  </button>
                </div>
              </div>

              {/* OLX-STYLE FEATURED SPOTLIGHT BANNER WITH DOTS */}
              {ads.filter((a) => a.isPriority).length > 0 && (() => {
                const prios = ads.filter((a) => a.isPriority);
                const spot = prios[spotlightIdx % prios.length];
                return (
                  <div className="space-y-1.5">
                    <div key={spot.id} onClick={() => { setSelectedAd(spot); setActiveImgIdx(0); }} className="bg-gradient-to-r from-[#1E1B4B] via-[#4C1D95] to-[#7C2D12] rounded-2xl p-3 text-white flex items-center gap-3 shadow-md cursor-pointer transition-all duration-500">
                      <img src={spot.image} alt={spot.title} draggable={false} className="w-16 h-16 rounded-xl object-cover bg-white shrink-0 select-none pointer-events-none" />
                      <div className="flex-1 min-w-0">
                        <span className="inline-block bg-amber-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">⚡ Pilihan Batam</span>
                        <div className="font-bold text-xs truncate mt-1">{spot.title}</div>
                        <div className="font-black text-sm text-amber-300 mt-0.5">{fmtRp(spot.price)}{spot.priceUnit || ""}</div>
                      </div>
                    </div>
                    <div className="flex justify-center gap-1.5">
                      {prios.map((_, idx) => (
                        <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === spotlightIdx % prios.length ? "w-4 bg-purple-600" : "w-1.5 bg-slate-300"}`} />
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* OLX-STYLE POPULAR PRODUCT CARDS WITH YELLOW HIGHLIGHT RIBBON */}
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">{onlyFavorites ? "Iklan Tersimpan" : "Produk Terpopuler Batam"}</h2>
                <span className="text-[11px] font-bold text-purple-700">{filteredAds.length} iklan</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {filteredAds.map((ad) => {
                  const isFav = favorites.includes(ad.id);
                  return (
                    <div key={ad.id} onClick={() => { setSelectedAd(ad); setActiveImgIdx(0); }} className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm cursor-pointer flex flex-col transition">
                      <div className="relative h-28 bg-slate-100 select-none">
                        <img src={ad.image} alt={ad.title} loading="lazy" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                        <span className="absolute bottom-1.5 right-1.5 text-[8px] font-bold text-white/90 bg-slate-900/50 backdrop-blur px-1.5 py-0.5 rounded pointer-events-none">CABUCI</span>
                        <button onClick={(e) => toggleFavorite(ad.id, e)} aria-label="Favorit" className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center text-xs shadow-sm">
                          {isFav ? "❤️" : "🤍"}
                        </button>
                      </div>
                      {ad.isPriority && (
                        <div className="bg-[#FACC15] text-slate-950 text-[10px] font-extrabold px-2.5 py-0.5 flex items-center gap-1">
                          <span>⚡</span><span>Highlight</span>
                        </div>
                      )}
                      <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                        <div>
                          <div className="font-black text-sm text-slate-900 leading-tight">{fmtRp(ad.price)}<span className="text-[10px] font-normal text-slate-500">{ad.priceUnit || ""}</span></div>
                          <h3 className="text-xs font-medium text-slate-600 line-clamp-2 mt-0.5 leading-snug">{ad.title}</h3>
                        </div>
                        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate">{ad.district} · {ad.distanceKm} km</span>
                          <span className="text-emerald-600 font-bold">{ad.availability || "Available"}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

                     {activeTab === "home" && (
            <div className="p-3 space-y-3" onContextMenu={(e) => e.preventDefault()}>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setActiveTab("sell")} className="bg-gradient-to-r from-[#0194F3] to-blue-600 text-white px-3 py-2 rounded-xl flex items-center gap-2 text-left shadow-sm active:scale-[0.98] transition">
                  <span className="text-base">📸</span>
                  <div>
                    <div className="font-extrabold text-[11px] leading-tight">Snap & Sell</div>
                    <div className="text-[9px] text-blue-100">Jual cepat &lt; 60 dtk</div>
                  </div>
                </button>
                <button onClick={() => setActiveTab("radar")} className="bg-white border border-slate-200 px-3 py-2 rounded-xl flex items-center gap-2 text-left shadow-sm active:scale-[0.98] transition">
                  <span className="text-base">🧭</span>
                  <div>
                    <div className="font-extrabold text-[11px] text-slate-900 leading-tight">Cabuci Radar</div>
                    <div className="text-[9px] text-slate-500">{radars.length} radar aktif</div>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {CATEGORIES.map((c) => {
                  const active = selectedCategory === c.id;
                  return (
                    <button key={c.id} onClick={() => setSelectedCategory(c.id)} className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 ${active ? "bg-slate-900 text-white border-slate-900 shadow-sm" : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"}`}>
                      <span className="text-sm leading-none">{c.icon}</span>
                      <span className="text-[10px] font-extrabold tracking-tight">{c.label}</span>
                    </button>
                  );
                })}
              </div>

              {ads.filter((a) => a.isPriority).length > 0 && (() => {
                const prios = ads.filter((a) => a.isPriority);
                const spot = prios[spotlightIdx % prios.length];
                return (
                  <div key={spot.id} onClick={() => { setSelectedAd(spot); setActiveImgIdx(0); }} className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-2.5 flex items-center gap-2.5 cursor-pointer shadow-sm transition-all duration-500 scale-100 animate-[pulse_3s_ease-in-out_1]">
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-white border border-amber-200">
                      <img src={spot.image} alt={spot.title} draggable={false} className="w-full h-full object-cover select-none pointer-events-none" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-[7px] text-center font-bold">CABUCI</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-amber-400 text-slate-950 text-[8px] font-black px-1.5 py-0.5 rounded">⚡ SOROTAN PRIORITAS</span>
                        <span className="text-[9px] text-slate-500">{spot.district}</span>
                      </div>
                      <div className="font-extrabold text-xs text-slate-900 truncate mt-0.5">{spot.title}</div>
                      <div className="font-black text-xs text-[#FF5722]">{fmtRp(spot.price)}{spot.priceUnit || ""}</div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between pt-0.5">
                <h2 className="text-xs font-extrabold text-slate-800">{onlyFavorites ? "Favorit Anda" : "Tersedia di Batam"}</h2>
                <span className="text-[10px] text-slate-500 font-bold">{filteredAds.length} unit</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {filteredAds.map((ad) => {
                  const isFav = favorites.includes(ad.id);
                  const avail = ad.availability || "Available";
                  return (
                    <div key={ad.id} onClick={() => { setSelectedAd(ad); setActiveImgIdx(0); }} className={`bg-white rounded-xl overflow-hidden border shadow-sm cursor-pointer flex flex-col transition active:scale-[0.99] ${ad.isPriority ? "border-amber-400" : "border-slate-200"}`}>
                      <div className="relative h-24 bg-slate-100 select-none">
                        <img src={ad.image} alt={ad.title} loading="lazy" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                        <div className="absolute inset-0 bg-transparent" />
                        <span className="absolute bottom-1 right-1.5 text-[8px] font-black text-white/80 bg-black/40 px-1 rounded pointer-events-none">CABUCI</span>
                        <button onClick={(e) => toggleFavorite(ad.id, e)} aria-label="Favorit" className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-[10px] shadow">
                          {isFav ? "❤️" : "🤍"}
                        </button>
                        {ad.badge && <span className="absolute top-1.5 left-1.5 bg-slate-900/80 text-white text-[8px] font-bold px-1.5 py-0.5 rounded">{ad.badge}</span>}
                      </div>
                      <div className="p-2 flex-1 flex flex-col justify-between space-y-1">
                        <div>
                          <div className="font-black text-xs text-[#FF5722] leading-tight">{fmtRp(ad.price)}<span className="text-[9px] font-normal text-slate-500">{ad.priceUnit || ""}</span></div>
                          <h3 className="text-[11px] font-bold text-slate-800 line-clamp-2 mt-0.5 leading-snug">{ad.title}</h3>
                        </div>
                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500">
                          <span className="truncate">{ad.district} · {ad.distanceKm}km</span>
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-1 rounded">{avail}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "radar" && (
            <div className="p-4 space-y-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                <h2 className="font-extrabold text-sm text-slate-900">🧭 Batam Radar (Smart Wanted)</h2>
                <p className="text-xs text-slate-500">Daftarkan barang yang Anda cari. Sistem otomatis mencocokkan dengan iklan aktif di Batam.</p>
                <input type="text" value={radarKeyword} onChange={(e) => setRadarKeyword(e.target.value)} placeholder="Barang dicari (misal: Honda Vario 125 / Kulkas)" className="w-full border border-slate-300 rounded-xl p-2.5 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={radarDistrict} onChange={(e) => setRadarDistrict(e.target.value)} className="border border-slate-300 rounded-xl p-2 text-xs bg-white">
                    {BATAM_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="text" value={radarBudget} onChange={(e) => setRadarBudget(e.target.value)} placeholder="Budget Maks (Rp)" className="border border-slate-300 rounded-xl p-2 text-xs" />
                </div>
                <button onClick={() => { if (!radarKeyword.trim()) return; setRadars([{ id: Date.now().toString(), keyword: radarKeyword.trim(), category: "semua", district: radarDistrict, maxBudget: Number(radarBudget.replace(/\D/g, "") || "0") }, ...radars]); setRadarKeyword(""); setRadarBudget(""); }} className="w-full py-2.5 rounded-xl bg-[#0194F3] text-white font-bold text-xs">Aktifkan Radar Pencarian</button>
              </div>
              {radars.map((r) => {
                const matched = ads.filter((a) => a.title.toLowerCase().includes(r.keyword.toLowerCase()) && (!r.maxBudget || a.price <= r.maxBudget));
                return (
                  <div key={r.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-xs text-slate-900">{r.keyword}</div>
                        <div className="text-[11px] text-slate-500">{r.district} {r.maxBudget ? `• Maks ${fmtRp(r.maxBudget)}` : ""}</div>
                      </div>
                      <span className="bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">{matched.length} Instant Match</span>
                    </div>
                    {matched.length > 0 && (
                      <button onClick={() => { setSearchQuery(r.keyword); setActiveTab("home"); }} className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Lihat {matched.length} Barang Cocok</button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {activeTab === "sell" && (
            <div className="p-4">
              {verifyStatus !== "Verified" ? (
                <div className="bg-white p-5 rounded-2xl shadow-sm space-y-3 border border-blue-100">
                  <div className="flex justify-between items-center">
                    <h2 className="font-extrabold text-sm text-slate-800">🛡️ Verifikasi Identitas Penjual</h2>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">Status: {verifyStatus}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">Sesuai kebijakan <b>CABUCI</b> & <b>UU PDP</b>, penjual wajib terverifikasi satu kali sebelum menayangkan iklan.</p>
                  {verifyStatus === "Pending" ? (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                    <div className="font-bold">⏳ Pengajuan Sedang Ditinjau Tim Verifikasi CABUCI</div>
                      <button type="button" onClick={() => setVerifyStatus("Verified")} className="w-full py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs">✔️ Simulasi Approval Admin (Ubah ke Verified)</button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex gap-2">
                        <input type="text" value={regContact} onChange={(e) => setRegContact(e.target.value)} placeholder="0812xxxxxxxx / email" className="flex-1 border border-slate-300 rounded-xl p-2.5" />
                        <button type="button" onClick={async () => { const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request_otp", contact: regContact }) }); const d = await res.json(); if (!res.ok) return alert(d.error); setOtpSent(true); alert(`Kode OTP terkirim! (Kode uji coba: ${d.demoOtp})`); }} className="px-3 rounded-xl bg-[#0194F3] text-white font-bold">Kirim OTP</button>
                      </div>
                      {otpSent && (
                        <>
                          <input type="text" maxLength={6} value={otpInput} onChange={(e) => setOtpInput(e.target.value)} placeholder="Kode OTP (884210)" className="w-full border border-slate-300 rounded-xl p-2.5 font-bold tracking-widest" />
                          <select value={kycDocType} onChange={(e) => setKycDocType(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2.5 bg-white">
                            <option>KTP Domisili Batam</option><option>SIM A / SIM C</option><option>NIB / Surat Usaha UMKM Batam</option>
                          </select>
                          <label className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50 text-[11px] text-blue-900">
                            <input type="checkbox" checked={pdpConsent} onChange={(e) => setPdpConsent(e.target.checked)} className="mt-0.5" />
                            <span>Saya menyetujui pemrosesan data terenkripsi sesuai <b>UU PDP</b> BATAM GO.</span>
                          </label>
                          <button type="button" onClick={async () => { if (otpInput !== "884210") return alert("Gunakan OTP 884210."); const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit_kyc", contact: regContact, docType: kycDocType, consent: pdpConsent }) }); const d = await res.json(); if (!res.ok) return alert(d.error); setVerifyStatus("Pending"); }} className="w-full py-3 rounded-xl bg-[#FF5722] text-white font-bold">Ajukan Verifikasi</button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={publishAd} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <h2 className="text-base font-extrabold text-slate-900">{editingAdId ? "✏️ Edit Iklan" : "📸 Pasang Iklan"}</h2>
                    {editingAdId && <button type="button" onClick={() => setEditingAdId(null)} className="text-red-600 font-bold">Batal</button>}
                  </div>
                  <div>
                    <div className="flex justify-between mb-1"><span className="font-bold">Foto Aktual (Maks 4)</span><span className="text-[#0194F3] font-bold">{previews.length}/4</span></div>
                                        {previews.length < 4 && <input type="file" accept="image/*" multiple onChange={handleFiles} className="w-full border border-slate-300 rounded-xl p-2" />}
                  </div>
                 <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                 <div className="flex justify-between items-center">
                   <span className="font-bold text-purple-900">✨ SNAP & SELL — AI Listing Generator</span>
                   <button type="button" disabled={aiGenerating} onClick={async () => { setAiGenerating(true); try { const res = await fetch("/api/snap-sell", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: previews.length ? "foto-produk" : newTitle, hint: newTitle, existingListings: ads }) }); const data = await res.json(); if (res.ok && data.draft) { setNewCategory(data.draft.category); setNewTitle(data.draft.title); setNewDesc(data.draft.description); setAiPriceNote(data.priceEstimate?.message || ""); setAiConfirmed(false); } else { alert(data.error || "Mode manual aktif — silakan isi form secara manual."); } } catch { alert("AI tidak merespons — lanjutkan pengisian manual."); } finally { setAiGenerating(false); } }} className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px]">
                     {aiGenerating ? "Memproses..." : "✨ Isi Draf Otomatis"}
                   </button>
                 </div>
                 {aiPriceNote && <div className="text-[11px] text-purple-800 bg-white p-2 rounded-lg border border-purple-100">{aiPriceNote}</div>}
                 {!aiConfirmed && (
                   <label className="flex items-start gap-2 text-[11px] text-purple-950 font-semibold">
                     <input type="checkbox" checked={aiConfirmed} onChange={(e) => setAiConfirmed(e.target.checked)} className="mt-0.5" />
                     <span>Saya telah memeriksa & mengonfirmasi seluruh draf AI di bawah ini sesuai kondisi fisik asli barang.</span>
                   </label>
                 )}
               </div>
                   <div className="grid grid-cols-2 gap-2">
                    <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as Exclude<Category, "semua">)} className="border border-slate-300 rounded-xl p-2.5 bg-white"><option value="properti">Properti</option><option value="otomotif">Otomotif</option><option value="elektronik">Elektronik</option><option value="perkakas">Perkakas</option><option value="lainnya">Lainnya</option></select>
                    <select value={newCondition} onChange={(e) => setNewCondition(e.target.value as typeof newCondition)} className="border border-slate-300 rounded-xl p-2.5 bg-white"><option value="Bekas Mulus">Bekas Mulus</option><option value="Baru">Baru</option><option value="Bekas Normal">Bekas Normal</option></select>
                  </div>
                  {(newCategory === "otomotif" || newCategory === "elektronik") && (
                    <select value={ftzStatus} onChange={(e) => setFtzStatus(e.target.value)} className="w-full border border-blue-200 rounded-xl p-2.5 bg-blue-50 font-semibold"><option value="Resmi Nasional / Non-FTZ">Resmi Nasional / Non-FTZ</option><option value="Khusus Kawasan FTZ Batam">Khusus Kawasan FTZ Batam</option></select>
                  )}
                  <input type="text" required maxLength={70} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Judul Iklan (maks 70 karakter)" className="w-full border border-slate-300 rounded-xl p-2.5" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Harga (Rp)" className="border border-slate-300 rounded-xl p-2.5" />
                    <input type="number" min={1} value={newQuantity} onChange={(e) => setNewQuantity(e.target.value)} placeholder="Stok" className="border border-slate-300 rounded-xl p-2.5" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} className="border border-slate-300 rounded-xl p-2.5 bg-white">{BATAM_DISTRICTS.filter((d) => d !== "Semua Batam").map((d) => <option key={d} value={d}>{d}</option>)}</select>
                    <select value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} className="border border-slate-300 rounded-xl p-2.5 bg-white"><option value="14">Tayang 14 Hari</option><option value="30">Tayang 30 Hari</option><option value="60">Tayang 60 Hari</option></select>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-blue-900">📸 Live Object Verification</span>
                      <button type="button" onClick={async () => { const r = await fetch(`/api/ownership?category=${newCategory}`); const d = await r.json(); setChallengeCode(d.challengeCode); setChallengeExpiresAt(d.expiresAt); alert(`Kode: ${d.challengeCode} (10 menit). Wajib: ${d.requiredDocument}`); }} className="px-2.5 py-1 rounded-lg bg-[#0194F3] text-white font-bold text-[11px]">Buat Kode</button>
                    </div>
                    {challengeCode && <div className="p-1.5 rounded bg-white text-center font-mono font-black text-[#FF5722]">KODE: {challengeCode}</div>}
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="block font-bold mb-1">Foto Live *</span><input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.item(0); if (!f) return; const rd = new FileReader(); rd.onload = () => setLiveCapturePreview(String(rd.result || "")); rd.readAsDataURL(f); }} className="w-full text-[10px]" /></div>
                      <div><span className="block font-bold mb-1">Dokumen Privat</span><input type="file" accept="image/*,.pdf" onChange={(e) => { const f = e.target.files?.item(0); if (f) setPrivateDocFile(f.name); }} className="w-full text-[10px]" /></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required value={ownershipProof} onChange={(e) => setOwnershipProof(e.target.value)} placeholder="Bukti Penguasaan (STNK/SHM/Nota) *" className="border border-slate-300 rounded-xl p-2.5" />
                    <select value={customTag} onChange={(e) => setCustomTag(e.target.value)} className="border border-slate-300 rounded-xl p-2.5 bg-white"><option value="">Tag Otomatis</option><option value="MULUS 99%">MULUS 99%</option><option value="NEGO HALUS">NEGO HALUS</option><option value="SHM / LENGKAP">SHM / LENGKAP</option><option value="QUICK SALE / BU">QUICK SALE / BU</option></select>
                  </div>
                  <input type="text" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="Nomor Seri / Rangka / IMEI (Opsional - Object DNA)" className="w-full border border-slate-300 rounded-xl p-2.5" />
                  {dnaHoldInfo && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-1.5">
                      <div className="font-bold">⚠️ Object DNA Hold ({dnaHoldInfo.score}%) • {dnaHoldInfo.dnaFingerprint}</div>
                      <div className="flex gap-1"><input type="text" value={appealText} onChange={(e) => setAppealText(e.target.value)} placeholder="Alasan banding unit berbeda..." className="flex-1 border rounded p-1.5 bg-white" /><button type="button" onClick={() => { alert("Banding terkirim ke Admin!"); setDnaHoldInfo(null); }} className="px-2.5 rounded bg-red-600 text-white font-bold">Banding</button></div>
                    </div>
                  )}
                  <textarea rows={3} required maxLength={600} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Deskripsi lengkap barang..." className="w-full border border-slate-300 rounded-xl p-2.5" />
                  <label className="flex items-start gap-2 p-2.5 bg-amber-50 rounded-xl text-[11px] text-amber-900">
                    <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} className="mt-0.5" />
                    <span>Barang halal/legal sesuai hukum RI & FTZ Batam, serta menyetujui <b>Syarat & Ketentuan BATAM GO</b>.</span>
                  </label>
                  <button type="button" onClick={() => setShowPreviewModal(true)} className="w-full py-2.5 rounded-xl border border-[#0194F3] text-[#0194F3] font-bold">👁️ Preview Iklan</button>
                  <button type="submit" className="w-full py-3 rounded-xl bg-[#FF5722] text-white font-bold text-sm">Tayangkan Iklan</button>
                </form>
              )}
            </div>
          )}

          {activeTab === "chat" && (
            <div className="p-4 space-y-3">
              <h2 className="font-extrabold text-sm text-slate-900">💬 Chat & Negosiasi ({Object.keys(chats).length})</h2>
              {Object.keys(chats).length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-2">
                  <div className="text-2xl">💬</div>
                  <div className="font-bold text-xs text-slate-800">Belum Ada Percakapan</div>
                  <p className="text-[11px] text-slate-500">Buka iklan di <b>Home</b> lalu tekan tombol <b>Chat In-App</b> untuk mulai negosiasi aman di dalam aplikasi.</p>
                </div>
              ) : (
                Object.entries(chats).map(([id, msgs]) => {
                  const ad = ads.find((a) => a.id === id);
                  if (!ad) return null;
                  return (
                    <div key={id} onClick={() => setChatAd(ad)} className="bg-white p-3 rounded-2xl border border-slate-200 flex items-center gap-3 cursor-pointer">
                      <img src={ad.image} alt={ad.title} className="w-12 h-12 rounded-xl object-cover" />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs text-slate-900 truncate">{ad.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{msgs.at(-1)?.text}</div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0194F3]">{msgs.length} pesan</span>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "account" && (
            <div className="p-4 space-y-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-extrabold text-sm text-slate-900">Akun Warga Batam</div>
                  <div className="text-[11px] text-slate-500">Status KYC: <b>{verifyStatus}</b></div>
                </div>
                <button onClick={() => setShowLegal(true)} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">⚖️ Legal & S&K</button>
              </div>
              <h3 className="text-xs font-extrabold text-slate-800">Kelola Iklan Saya & Promosi</h3>
              {ads.slice(0, 5).map((ad) => {
                const avail = ad.availability || "Available";
                const mod = ad.moderationStatus || "approved";
                const updateAd = (patch: Partial<AdItem>) => {
                  const next = ads.map((item) => (item.id === ad.id ? { ...item, ...patch } : item));
                  setAds(next);
                  try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
                };
                return (
                  <div key={ad.id} className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex gap-2.5">
                      <img src={ad.image} alt={ad.title} className="w-14 h-14 rounded-xl object-cover" />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900 truncate">{ad.title}</div>
                        <div className="font-extrabold text-[#FF5722]">{fmtRp(ad.price)}</div>
                        <div className="text-[10px] text-slate-500">Status: {mod} • {avail}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-slate-600">Ketersediaan:</span>
                      <select value={avail} onChange={(e) => updateAd({ availability: e.target.value as AdItem["availability"] })} className="border border-slate-300 rounded-lg px-2 py-1 text-[11px] bg-white">
                        <option value="Available">Available</option><option value="Negotiation">Negotiation</option><option value="Reserved">Reserved</option><option value="Sold">Sold</option><option value="Expired">Expired</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                      <button onClick={() => { setEditingAdId(ad.id); setNewTitle(ad.title); setNewPrice(String(ad.price)); setNewDesc(ad.description); setNewCategory(ad.category); setNewDistrict(ad.district); setOwnershipProof(ad.ownershipProof || "Terlampir"); setVerifyStatus("Verified"); setActiveTab("sell"); }} className="py-1.5 rounded bg-slate-100">✏️ Edit</button>
                      <button onClick={() => updateAd({ moderationStatus: mod === "paused" ? "approved" : "paused" })} className="py-1.5 rounded bg-amber-50 text-amber-800">{mod === "paused" ? "▶️ Aktif" : "⏸️ Pause"}</button>
                      <button onClick={() => updateAd({ moderationStatus: "approved", availability: "Available" })} className="py-1.5 rounded bg-blue-50 text-[#0194F3]">🔄 Renew</button>
                      <button onClick={() => updateAd({ moderationStatus: mod === "deleted" ? "approved" : "deleted" })} className="py-1.5 rounded bg-red-50 text-red-600">{mod === "deleted" ? "♻️ Restore" : "🗑️ Hapus"}</button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button onClick={() => setPromoModal({ ad, type: "Sundul Iklan", price: 35000 + Math.floor(100 + Math.random() * 899) })} className="py-2 rounded-xl border border-[#0194F3] text-[#0194F3] text-[10px] font-bold">⬆️ Sundul 7Hr (35rb)</button>
                      <button onClick={() => setPromoModal({ ad, type: "Highlight Prioritas", price: 150000 + Math.floor(100 + Math.random() * 899) })} className="py-2 rounded-xl bg-[#FF5722] text-white text-[10px] font-bold">⚡ Highlight 30Hr (150rb)</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        <nav aria-label="Navigasi Utama" className="fixed bottom-0 w-full max-w-md bg-white border-t border-slate-200 grid grid-cols-5 py-2 z-30">
          {[
            { id: "home", label: "HOME", icon: "🏠" },
            { id: "radar", label: "RADAR", icon: "🧭" },
            { id: "sell", label: "JUAL", icon: "➕" },
            { id: "chat", label: "CHAT", icon: "💬" },
            { id: "account", label: "AKUN", icon: "👤" },
          ].map((t) => {
            const active = activeTab === t.id;
            return (
              <button key={t.id} onClick={() => setActiveTab(t.id as TabType)} className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold ${active ? "text-[#0194F3]" : "text-slate-500"}`}>
                <span className={`text-base ${t.id === "sell" ? "bg-[#FF5722] text-white w-8 h-8 rounded-full flex items-center justify-center -mt-3 shadow-md" : ""}`}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
        {selectedAd && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl max-h-[90vh] overflow-y-auto p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-extrabold text-slate-500">{selectedAd.district} • {selectedAd.distanceKm} km</span>
                <button onClick={() => setSelectedAd(null)} className="w-8 h-8 rounded-full bg-slate-100 font-bold text-slate-700">✕</button>
              </div>
              <img src={(selectedAd.images || [selectedAd.image])[activeImgIdx] || selectedAd.image} alt={selectedAd.title} className="w-full h-56 object-cover rounded-2xl" />
              <div>
                <div className="font-black text-xl text-[#FF5722]">{fmtRp(selectedAd.price)}{selectedAd.priceUnit || ""}</div>
                <h2 className="font-extrabold text-base text-slate-900 mt-0.5">{selectedAd.title}</h2>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700">✔️ Verified Identity</span>
                {selectedAd.objectChecked && <span className="px-2 py-1 rounded-lg bg-blue-50 text-[#0194F3]">📸 Object Checked</span>}
                {selectedAd.ownershipDocsReviewed && <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800">📄 Docs Reviewed</span>}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{selectedAd.description}</p>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[10px] text-slate-500">
                🛡️ Verifikasi membuktikan keberadaan objek & tinjauan dokumen awal, bukan pengesahan hak milik legal mutlak. Selalu COD di tempat ramai Batam.
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button onClick={() => { setChatAd(selectedAd); setSelectedAd(null); }} className="py-3 rounded-xl bg-[#0194F3] text-white font-bold text-xs">💬 Chat In-App</button>
                {blockedWaList.includes(selectedAd.whatsapp) ? (
                  <button disabled className="py-3 rounded-xl bg-slate-200 text-slate-500 font-bold text-xs">🚫 Kontak Diblokir</button>
                ) : (
                  <a href={`https://wa.me{selectedAd.whatsapp}?text=${encodeURIComponent(`Halo, saya tertarik iklan "${selectedAd.title}" di BATAM GO.`)}`} target="_blank" rel="noreferrer" className="py-3 rounded-xl bg-[#25D366] text-white font-bold text-xs text-center">📱 WhatsApp</a>
                )}
              </div>
              <button onClick={() => setReportModal(selectedAd)} className="w-full py-2 text-[11px] font-bold text-red-600">🚩 Laporkan Iklan Ini</button>
            </div>
          </div>
        )}
        {chatAd && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-4 space-y-2.5 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-2">
                <div className="min-w-0 pr-2">
                  <div className="font-bold text-xs truncate">💬 {chatAd.title}</div>
                  <div className="text-[10px] text-slate-500">⭐ {sellerReputation.score} • Respons {sellerReputation.responseRate} • Akun {sellerReputation.accountAge} ({sellerReputation.verifiedReviews} ulasan sah)</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => { setBlockedWaList([...blockedWaList, chatAd.whatsapp]); alert("Kontak penjual diblokir."); setChatAd(null); }} className="px-2 py-1 rounded bg-slate-100 text-[10px] font-bold text-slate-700">🚫 Blokir</button>
                  <button onClick={() => { setReportModal(chatAd); setChatAd(null); }} className="px-2 py-1 rounded bg-red-50 text-[10px] font-bold text-red-600">🚩 Lapor</button>
                  <button onClick={() => setChatAd(null)} className="font-bold text-slate-500 pl-1">✕</button>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900">
                🛡️ <b>Peringatan Keamanan CABUCI:</b> Jangan pernah transfer uang muka (DP) sebelum cek fisik barang & surat asli saat COD di Batam.
              </div>
              <div className="h-44 overflow-y-auto space-y-2 bg-slate-50 p-3 rounded-xl">
                {(chats[chatAd.id] || []).map((m, i) => (
                  <div key={i} className="bg-[#0194F3] text-white text-xs p-2.5 rounded-2xl ml-auto max-w-[85%] space-y-1">
                    {m.image && <img src={m.image} alt="Lampiran inspeksi" className="w-full h-28 object-cover rounded-lg" />}
                    <div>{m.text}</div>
                    {m.offer && m.offer.status === "pending" && (
                      <div className="flex gap-1 pt-1">
                        <button onClick={() => handleOfferAction("accept", m.offer?.amount)} className="px-2 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold">Accept</button>
                        <button onClick={() => handleOfferAction("counter", Math.round((m.offer?.amount || 0) * 1.05))} className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[10px] font-bold">Counter</button>
                        <button onClick={() => handleOfferAction("reject", m.offer?.amount)} className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-bold">Reject</button>
                      </div>
                    )}
                    {m.offer && m.offer.status === "accepted" && (
                      <button onClick={() => handleOfferAction("reserve", m.offer?.amount)} className="mt-1 w-full py-1 rounded bg-slate-900 text-white text-[10px] font-bold">🔒 Reserve Barang (Tanpa Transfer)</button>
                    )}
                    <div className="text-[9px] text-blue-100 text-right">{m.time}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5 items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
                <input type="text" value={offerInput} onChange={(e) => setOfferInput(e.target.value)} placeholder={`Tawar harga (Asli: ${fmtRp(chatAd.price)})`} className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <button onClick={() => handleOfferAction("offer")} className="px-3 py-1.5 rounded-lg bg-[#FF5722] text-white font-bold text-xs">Make Offer</button>
              </div>
              <div className="flex gap-1.5 overflow-x-auto text-[10px]">
                {["Barang masih tersedia?", "Bisa nego tipis?", "Bisa COD hari ini?"].map((q) => (
                  <button key={q} onClick={() => sendMsg(q)} className="px-2.5 py-1 rounded-full bg-slate-100 font-bold whitespace-nowrap">{q}</button>
                ))}
              </div>
              <div className="flex gap-1.5 items-center">
                <label className="px-2.5 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer" title="Lampirkan Foto Aman">
                  📷
                  <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.item(0); if (!f || !chatAd) return; const rd = new FileReader(); rd.onload = () => { const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }); const updated = { ...chats, [chatAd.id]: [...(chats[chatAd.id] || []), { sender: "buyer" as const, text: "📷 Lampiran foto inspeksi", image: String(rd.result || ""), time }] }; setChats(updated); }; rd.readAsDataURL(f); }} className="hidden" />
                </label>
                <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tulis pesan..." className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs" />
                <button onClick={() => sendMsg()} className="px-4 py-2 rounded-xl bg-[#0194F3] text-white font-bold text-xs">Kirim</button>
              </div>
            </div>
          </div>
        )}
      
        {showPreviewModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3">
              <div className="flex justify-between items-center"><h3 className="font-bold text-sm">👁️ Preview Iklan</h3><button onClick={() => setShowPreviewModal(false)} className="font-bold">✕</button></div>
              <img src={previews.at(0) || "/kost.jpg"} alt="Preview" className="w-full h-44 object-cover rounded-xl" />
              <div className="font-bold text-sm">{newTitle || "Judul Iklan Anda"}</div>
              <div className="font-black text-base text-[#FF5722]">{fmtRp(Number(newPrice.replace(/\D/g, "") || "0"))}</div>
              <button onClick={() => setShowPreviewModal(false)} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs">Tutup Preview</button>
            </div>
          </div>
        )}

        {promoModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-5 space-y-3 text-center">
              <div className="flex justify-between items-center"><h3 className="font-extrabold text-sm">{promoModal.type}</h3><button onClick={() => setPromoModal(null)} className="font-bold">✕</button></div>
              <img src="/qris.png" alt="QRIS Toko Bang Pardede" className="w-48 mx-auto rounded-xl border p-1" />
              <div className="font-black text-lg text-[#FF5722]">{fmtRp(promoModal.price)}</div>
              <button onClick={() => { const isHl = promoModal.type === "Highlight Prioritas"; const target = ads.find((a) => a.id === promoModal.ad.id); const others = ads.filter((a) => a.id !== promoModal.ad.id); const updated = target ? [{ ...target, isPriority: isHl, distanceKm: isHl ? target.distanceKm : 0.1 }, ...others] : ads; setAds(updated); try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(updated)); } catch {} setPromoModal(null); alert(`✅ Pembayaran ${fmtRp(promoModal.price)} diterima!`); }} className="w-full py-3 rounded-xl bg-[#25D366] text-white font-bold text-xs">✔️ Saya Sudah Transfer</button>
            </div>
          </div>
        )}

        {reportModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-5 space-y-3">
              <div className="flex justify-between items-center"><h3 className="font-extrabold text-sm">🚩 Laporkan Iklan</h3><button onClick={() => setReportModal(null)} className="font-bold">✕</button></div>
              <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full border rounded-xl p-2.5 text-xs bg-white"><option>Indikasi Penipuan / Iklan Fiktif</option><option>Barang Ilegal / Melanggar Aturan FTZ</option><option>Duplikasi Objek Lintas Akun</option></select>
               <button onClick={() => { alert("Laporan Anda telah diterima oleh Tim Keamanan & Moderasi CABUCI."); setReportModal(null); }} className="w-full py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs">Kirim Laporan</button>
            </div>
          </div>
        )}
     {showLegal && (
       <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
         <div className="bg-white w-full max-w-md rounded-t-3xl p-5 space-y-3 text-xs">
           <div className="flex justify-between items-center"><h3 className="font-extrabold text-sm">⚖️ Ketentuan Layanan & Pusat Bantuan</h3><button onClick={() => setShowLegal(false)} className="font-bold">✕</button></div>
           <p className="text-slate-600 leading-relaxed"><b>CABUCI</b> adalah platform direktori iklan baris digital hyperlocal wilayah Kota Batam (non-transaksional, tanpa layanan checkout, rekening bersama, maupun pengiriman). Seluruh transaksi dilakukan langsung secara sadar antar pengguna sesuai hukum RI & ketentuan FTZ Batam.</p>
           <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
             <b>Pusat Bantuan Resmi:</b> Gunakan tombol <i>Laporkan Iklan</i> pada halaman produk untuk penanganan moderasi 24/7 oleh Tim Keamanan CABUCI.
           </div>
           <button onClick={() => setShowLegal(false)} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold">Mengerti</button>
         </div>
       </div>
     )}
      </div>
    </div>
  );
}
