"use client";

import React, { useState, useEffect, useMemo } from "react";
import { INITIAL_ADS, BATAM_DISTRICTS, AdItem, Category } from "./data";

type TabType = "home" | "radar" | "sell" | "chat" | "account";
type ChatMsg = { sender: "buyer" | "seller"; text: string; time: string };
type RadarItem = { id: string; keyword: string; category: Category; district: string; maxBudget: number };

const BANNED_WORDS = ["judi", "slot", "gacor", "narkoba", "sabu", "senpi", "pistol", "bodong", "curian", "ilegal", "porn", "bokep"];
const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");

export default function BatamGoApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [ads, setAds] = useState<AdItem[]>(INITIAL_ADS);
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAd, setSelectedAd] = useState<AdItem | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [chatAd, setChatAd] = useState<AdItem | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [blockedWaList, setBlockedWaList] = useState<string[]>([]);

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

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
    setFavorites(next);
    try { localStorage.setItem("batamgo_fav_v1", JSON.stringify(next)); } catch {}
  };

  const filteredAds = useMemo(() => {
    return ads
      .filter((ad) => {
        if (ad.moderationStatus && ad.moderationStatus !== "approved") return false;
        if (ad.availability && !["Available", "Negotiation", "Reserved"].includes(ad.availability)) return false;
        if (onlyFavorites && !favorites.includes(ad.id)) return false;
        if (selectedDistrict !== "Semua Batam" && ad.district !== selectedDistrict) return false;
        if (selectedCategory !== "semua" && ad.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return ad.title.toLowerCase().includes(q) || ad.district.toLowerCase().includes(q) || ad.description.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => (a.isPriority === b.isPriority ? a.distanceKm - b.distanceKm : a.isPriority ? -1 : 1));
  }, [ads, selectedCategory, selectedDistrict, searchQuery, onlyFavorites, favorites]);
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

  const CATEGORIES: { id: Category; label: string; icon: string }[] = [
    { id: "semua", label: "Semua", icon: "✨" },
    { id: "properti", label: "Properti", icon: "🏠" },
    { id: "otomotif", label: "Otomotif", icon: "🚗" },
    { id: "elektronik", label: "Elektronik", icon: "📱" },
    { id: "perkakas", label: "Perkakas", icon: "🛠️" },
    { id: "lainnya", label: "Lainnya", icon: "📦" },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md bg-slate-50 min-h-screen flex flex-col shadow-xl relative pb-20">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 pt-3 pb-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#0194F3] text-white font-black text-xs flex items-center justify-center shadow-sm">BG</div>
              <div>
                <h1 className="text-sm font-black tracking-tight text-slate-900 leading-none">BATAM GO</h1>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Think Local. Trade Smarter.</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setOnlyFavorites(!onlyFavorites)} aria-label="Favorit" className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${onlyFavorites ? "bg-rose-50 border-rose-200 text-rose-600" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
                {onlyFavorites ? "❤️" : "🤍"} {favorites.length}
              </button>
              <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} aria-label="Pilih Lokasi Batam" className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-2.5 py-1.5 max-w-[135px] truncate">
                {BATAM_DISTRICTS.map((d) => <option key={d} value={d}>📍 {d}</option>)}
              </select>
            </div>
          </div>
          <div className="relative">
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari motor FTZ, kost, iPhone, perkakas di Batam..." className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2.5 pl-9 pr-8 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0194F3] outline-none" />
            <span className="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
            {searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-3 top-2.5 text-slate-400 text-xs font-bold">✕</button>}
          </div>
        </header>

        <main className="flex-1">
          {activeTab === "home" && (
            <div className="p-3.5 space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => setActiveTab("sell")} className="bg-gradient-to-br from-[#0194F3] to-blue-600 text-white p-3 rounded-2xl text-left shadow-sm active:scale-[0.98] transition">
                  <div className="text-base mb-1">📸</div>
                  <div className="font-extrabold text-xs">Snap & Sell</div>
                  <div className="text-[10px] text-blue-100">Foto barang, langsung jual</div>
                </button>
                <button onClick={() => setActiveTab("radar")} className="bg-white border border-slate-200 p-3 rounded-2xl text-left shadow-sm active:scale-[0.98] transition">
                  <div className="text-base mb-1">🧭</div>
                  <div className="font-extrabold text-xs text-slate-900">Batam Radar</div>
                  <div className="text-[10px] text-slate-500">Temukan kebutuhanmu ({radars.length})</div>
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {CATEGORIES.map((c) => (
                  <button key={c.id} onClick={() => setSelectedCategory(c.id)} className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${selectedCategory === c.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"}`}>
                    {c.icon} {c.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold text-slate-800">{onlyFavorites ? "Iklan Favorit Anda" : "Tersedia di Batam"}</h2>
                <span className="text-[11px] text-slate-500 font-semibold">{filteredAds.length} barang</span>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {.map((n) => (
                    <div key={n} className="bg-white rounded-2xl p-2.5 border border-slate-100 space-y-2 animate-pulse">
                      <div className="h-28 bg-slate-200 rounded-xl" />
                      <div className="h-3 bg-slate-200 rounded w-3/4" />
                      <div className="h-4 bg-slate-200 rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ) : filteredAds.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center border border-slate-200 space-y-2.5">
                  <div className="text-2xl">🔎</div>
                  <div className="font-extrabold text-sm text-slate-800">Belum Ada Barang Cocok</div>
                  <p className="text-xs text-slate-500">Titipkan pencarianmu di <b>Batam Radar</b> agar sistem langsung memberi kabar saat barang tersedia.</p>
                  <div className="flex gap-2 justify-center pt-1">
                    <button onClick={() => { setSearchQuery(""); setSelectedCategory("semua"); setSelectedDistrict("Semua Batam"); setOnlyFavorites(false); }} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700">Reset Filter</button>
                    <button onClick={() => { setRadarKeyword(searchQuery); setActiveTab("radar"); }} className="px-3 py-2 rounded-xl bg-[#0194F3] text-white text-xs font-bold">🧭 Pasang Radar</button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredAds.map((ad) => {
                    const isFav = favorites.includes(ad.id);
                    const avail = ad.availability || "Available";
                    return (
                      <div key={ad.id} onClick={() => { setSelectedAd(ad); setActiveImgIdx(0); }} className={`bg-white rounded-2xl overflow-hidden border shadow-sm cursor-pointer flex flex-col transition active:scale-[0.99] ${ad.isPriority ? "border-amber-400 ring-1 ring-amber-200" : "border-slate-200"}`}>
                        <div className="relative h-32 bg-slate-100">
                          <img src={ad.image} alt={ad.title} loading="lazy" className="w-full h-full object-cover" />
                          <button onClick={(e) => toggleFavorite(ad.id, e)} aria-label="Simpan Favorit" className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center text-xs shadow">
                            {isFav ? "❤️" : "🤍"}
                          </button>
                          {ad.isPriority && <span className="absolute top-2 left-2 bg-amber-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-md shadow-sm">⚡ PRIORITAS</span>}
                          {!ad.isPriority && ad.badge && <span className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-md">{ad.badge}</span>}
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                          <div>
                            <div className="font-black text-sm text-[#FF5722] leading-tight">{fmtRp(ad.price)}<span className="text-[10px] font-normal text-slate-500">{ad.priceUnit || ""}</span></div>
                            <h3 className="text-xs font-bold text-slate-800 line-clamp-2 mt-0.5 leading-snug">{ad.title}</h3>
                          </div>
                          <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                            <span className="truncate">{ad.district} · {ad.distanceKm} km</span>
                            <span className={`font-bold px-1.5 rounded ${avail === "Available" ? "text-emerald-700 bg-emerald-50" : "text-amber-700 bg-amber-50"}`}>{avail}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
                  <p className="text-xs text-slate-600 leading-relaxed">Sesuai kebijakan <b>BATAM GO</b> & <b>UU PDP</b>, penjual wajib terverifikasi satu kali sebelum menayangkan iklan.</p>
                  {verifyStatus === "Pending" ? (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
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
