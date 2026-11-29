"use client";
import React, { useState, useMemo, useEffect } from "react";
import { Category, AdItem, INITIAL_ADS, BATAM_DISTRICTS } from "./data";

interface ChatMsg { sender: "buyer" | "seller"; text: string; time: string; }

export default function BatamGoApp() {
  const [activeTab, setActiveTab] = useState<"home" | "nearby" | "sell" | "ads" | "account">("home");
  const [ads, setAds] = useState<AdItem[]>(INITIAL_ADS);
  const [selectedAd, setSelectedAd] = useState<AdItem | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [maxRadius, setMaxRadius] = useState(20);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("Indikasi Penipuan / Minta Transfer DP");
  const [reportNote, setReportNote] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [waNumber, setWaNumber] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<Exclude<Category, "semua">>("properti");
  const [newPrice, setNewPrice] = useState("");
  const [newDistrict, setNewDistrict] = useState("Batam Center");
  const [newDesc, setNewDesc] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [ftzStatus, setFtzStatus] = useState("Resmi Nasional / Non-FTZ");
  const [customTag, setCustomTag] = useState("");
  const [verifyStatus, setVerifyStatus] = useState<"Unverified" | "Pending" | "Verified" | "Rejected" | "Suspended">("Unverified");
  const [regContact, setRegContact] = useState("");
  const [kycDocType, setKycDocType] = useState("KTP Domisili Batam");
  const [pdpConsent, setPdpConsent] = useState(false);
  const [newCondition, setNewCondition] = useState<"Baru" | "Bekas Mulus" | "Bekas Normal">("Bekas Mulus");
  const [ownershipProof, setOwnershipProof] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [expiryDays, setExpiryDays] = useState("30");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [serialNumber, setSerialNumber] = useState("");
  const [dnaHoldInfo, setDnaHoldInfo] = useState<{ score: number; signals: string[]; dnaFingerprint: string } | null>(null);
  const [appealText, setAppealText] = useState("");
  const [challengeCode, setChallengeCode] = useState("");
  const [challengeExpiresAt, setChallengeExpiresAt] = useState(0);
  const [liveCapturePreview, setLiveCapturePreview] = useState("");
  const [privateDocFile, setPrivateDocFile] = useState("");
  const [showLegal, setShowLegal] = useState<"terms" | "privacy" | null>(null);
  const [lastMsgTime, setLastMsgTime] = useState(0);
  const BANNED_WORDS = Array.of("judi", "slot", "gacor", "narkoba", "sabu", "ganja", "senpi", "senjata api", "ilegal", "selundupan", "palsu", "ijazah palsu", "stnk palsu", "bokep", "porno");
  const COD_SPOTS = Array.of("Mega Mall Batam Center", "BCS Mall Baloi", "Kepri Mall Sukajadi", "SP Plaza Batu Aji");
  const [reports, setReports] = useState<Array<{ id: string; adId: string; adTitle: string; reason: string; note: string; time: string }>>(Array.of());
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [promoModal, setPromoModal] = useState<{ ad: AdItem; type: "Sundul Iklan" | "Highlight Prioritas"; price: number } | null>(null);
  const [showAngkutInfo, setShowAngkutInfo] = useState(false);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [banners, setBanners] = useState(Array.of(
    { id: "b1", tag: "MITRA UMKM BATAM", title: "🚚 Jasa Angkut & Pindahan Batam", desc: "Pick-up & Lori Box mulai Rp 100rb seluruh kecamatan", bg: "from-blue-600 to-cyan-500", action: "angkut" },
    { id: "b2", tag: "SPONSORED • OTOMOTIF", title: "🏍️ Bursa Motor & Mobil FTZ Batam", desc: "Cek unit resmi & aman COD di Batam Center", bg: "from-orange-500 to-amber-500", action: "otomotif" },
    { id: "b3", tag: "PASANG BANNER ANDA", title: "📢 Promosikan Usaha Anda di Sini!", desc: "Jangkau ribuan warga Batam setiap hari • PT. Mandiri Wahana Makmur", bg: "from-emerald-600 to-teal-500", action: "admin_ads" }
  ));
  const [newBannerTitle, setNewBannerTitle] = useState("");
  const [newBannerDesc, setNewBannerDesc] = useState("");

  useEffect(() => {
    try {
      const s = localStorage.getItem("batamgo_ads_v3");
      if (s) { const p = JSON.parse(s); if (Array.isArray(p) && p.length) setAds(p); }
      const c = localStorage.getItem("batamgo_chats_v1");
      if (c) setChats(JSON.parse(c));
    } catch {}
  }, []);
  useEffect(() => {
    const t = setInterval(() => setBannerIdx((i) => (i + 1) % banners.length), 3500);
    return () => clearInterval(t);
  }, [banners.length]);

  const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
  const fmtNum = (s: string) => { const d = s.replace(/\D/g, ""); return d ? Number(d).toLocaleString("id-ID") : ""; };

  const filteredAds = useMemo(() => ads.filter((ad) => {
    if (selectedCategory !== "semua" && ad.category !== selectedCategory) return false;
        if (ad.moderationStatus && ad.moderationStatus !== "approved") return false;
    if (ad.availability && !Array.of("Available", "Negotiation", "Reserved").includes(ad.availability)) return false;
    if (selectedDistrict !== "Semua Batam" && ad.district !== selectedDistrict) return false;
    if (ad.distanceKm > maxRadius) return false;
    if (minPrice && ad.price < Number(minPrice)) return false;
    if (maxPrice && ad.price > Number(maxPrice)) return false;
    if (searchQuery && !ad.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }).sort((a, b) => (a.isPriority === b.isPriority ? a.distanceKm - b.distanceKm : a.isPriority ? -1 : 1)), [ads, selectedCategory, selectedDistrict, maxRadius, minPrice, maxPrice, searchQuery]);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files).slice(0, 4 - previews.length) : [];
    for (const f of files) {
      const dataUrl = await new Promise<string>((res) => {
        const u = URL.createObjectURL(f); const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas"); const sc = Math.min(1, 480 / img.width);
          c.width = img.width * sc; c.height = img.height * sc;
          c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.65));
        };
        img.onerror = () => { URL.revokeObjectURL(u); res(""); };
        img.src = u;
      });
      if (dataUrl) setPreviews((p) => [...p, dataUrl].slice(0, 4));
    }
    e.target.value = "";
  };
  const publishAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyStatus !== "Verified") { alert(`Tidak dapat publish iklan! Status identitas Anda: ${verifyStatus}. Harap verifikasi terlebih dahulu.`); return; }
    if (!agreedTerms) { alert("Anda wajib mencentang persetujuan Syarat & Ketentuan BATAM GO terlebih dahulu."); return; }
    const foundBanned = BANNED_WORDS.find((w) => `${newTitle} ${newDesc}`.toLowerCase().includes(w));
    if (foundBanned) { alert(`⚠️ Iklan ditolak otomatis karena mengandung kata terlarang ("${foundBanned}").`); return; }
    const price = Number(newPrice.replace(/\D/g, "") || "0");
    if (!newTitle.trim() || price < 1000 || !newDesc.trim()) return;
    if (!ownershipProof.trim()) { alert("Bukti penguasaan objek wajib diisi (misal: BPKB/STNK, Nota Pembelian, atau Sertifikat)."); return; }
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
    const imgs = previews.length ? previews : Array.of("/kost.jpg");
    const isFtzCat = newCategory === "otomotif" || newCategory === "elektronik";
    const badge = customTag || (isFtzCat ? (ftzStatus.includes("Khusus") ? "KHUSUS FTZ BATAM" : "RESMI NON-FTZ") : "TERVERIFIKASI");
    const item: AdItem = {
      id: editingAdId || Date.now().toString(), title: newTitle.trim().slice(0, 70), price,
      priceUnit: newCategory === "properti" && newTitle.toLowerCase().includes("kost") ? "/ bln" : undefined,
      category: newCategory, district: newDistrict, distanceKm: 0.5, badge,
      sellerName: "Penjual Batam", isVerified: true,
      whatsapp: waNumber ? `62${waNumber.replace(/^0/, "")}` : "6281270009999",
      description: newDesc.trim().slice(0, 600), image: imgs.at(0) || "/kost.jpg", images: imgs, views: 1, waClicks: 0,
      condition: newCondition, ownershipProof: ownershipProof.trim(), quantity: Math.max(1, Number(newQuantity || "1")),
      moderationStatus: "approved", availability: "Available",
      expiresAt: new Date(Date.now() + Number(expiryDays || "30") * 86_400_000).toLocaleDateString("id-ID"),
      dnaFingerprint: dnaData.dnaFingerprint, exactImageHash: dnaData.exactImageHash, perceptualSig: dnaData.perceptualSig, serialHash: dnaData.serialHash, dnaStatus: dnaData.decision,
         objectChecked: ownData.badges?.objectChecked, ownershipDocsReviewed: ownData.badges?.ownershipDocsReviewed, privateProofHash: ownData.proofHash,
    };
    const next = editingAdId ? ads.map((a) => (a.id === editingAdId ? item : a)) : Array.of(item, ...ads);
    setAds(next);
    try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
    setEditingAdId(null); setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); setPreviews(Array.of()); setAgreedTerms(false); setActiveTab("home");
    };
  const sendMsg = (txt?: string) => {
    if (!selectedAd) return;
    if (Date.now() - lastMsgTime < 1500) { alert("Tunggu sebentar sebelum mengirim pesan berikutnya."); return; }
    const t = (txt ?? chatInput).trim(); if (!t) return;
    if (/https?:\/\/|www\.|\.apk|\.exe/i.test(t)) { alert("🛡️ Demi keamanan dari phishing, pengiriman tautan eksternal dilarang di dalam chat."); return; }
    setLastMsgTime(Date.now());
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const next = { ...chats, [selectedAd.id]: Array.of(...(chats[selectedAd.id] || Array.of()), { sender: "buyer" as const, text: t, time }) };
    setChats(next); if (!txt) setChatInput("");
    try { localStorage.setItem("batamgo_chats_v1", JSON.stringify(next)); } catch {}
  };

  const shareAd = (ad: AdItem) => {
    const shareText = `🔥 *${ad.title}*\n💰 Harga: *${fmtRp(ad.price)}*\n📍 Lokasi: ${ad.district}, Batam\n\nCek detail & chat aman di *BATAM GO*:\nhttps://vercel.app`;
    window.open(`https://wa.me{encodeURIComponent(shareText)}`, "_blank");
  };

  const photos = selectedAd ? (selectedAd.images?.length ? selectedAd.images : [selectedAd.image]) : [];
  const msgs = selectedAd ? chats[selectedAd.id] || [] : [];

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center select-none">
      <div className="w-full max-w-md bg-[#F4F6F9] min-h-screen pb-24 relative shadow-xl overflow-x-hidden">
        {selectedAd ? (
          <div className="bg-white min-h-screen pb-28">
            <div className="relative">
              <img src={photos.at(photoIdx) || selectedAd.image} alt={selectedAd.title} className="w-full h-72 object-cover" />
              <button onClick={() => { setSelectedAd(null); setPhotoIdx(0); }} className="absolute top-4 left-4 bg-white/90 px-3 py-1.5 rounded-full text-sm font-bold shadow text-gray-800">← Kembali</button>
              <button onClick={() => setShowReport(true)} className="absolute top-4 right-4 bg-white/90 px-3 py-1.5 rounded-full text-xs font-bold shadow text-red-600">🚩 Laporkan</button>
              <span className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2.5 py-1 rounded-full">{photoIdx + 1}/{photos.length} Foto</span>
            </div>
            {photos.length > 1 && <div className="flex gap-2 px-4 pt-3 overflow-x-auto">{photos.map((s, i) => <img key={i} src={s} alt="Thumb" onClick={() => setPhotoIdx(i)} className={`w-14 h-14 object-cover rounded-lg cursor-pointer border-2 ${photoIdx === i ? "border-[#0194F3]" : "border-transparent opacity-70"}`} />)}</div>}
            <div className="p-4">
              {selectedAd.badge && <span className="inline-block bg-orange-100 text-[#FF5722] text-[11px] font-bold px-2 py-0.5 rounded mb-1">{selectedAd.badge}</span>}
              <div className="text-2xl font-extrabold text-gray-900">{fmtRp(selectedAd.price)} {selectedAd.priceUnit && <span className="text-sm font-normal text-gray-500">{selectedAd.priceUnit}</span>}</div>
              <h1 className="text-lg font-semibold text-gray-800 mt-1">{selectedAd.title}</h1>
              <p className="text-xs text-gray-500 mt-2">📍 {selectedAd.district} • <span className="text-[#0194F3] font-semibold">{selectedAd.distanceKm} km dari Anda</span></p>
              <div className="mt-4 p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0194F3] text-white flex items-center justify-center font-bold">{selectedAd.sellerName.charAt(0)}</div>
                  <div><div className="text-sm font-bold text-gray-800">{selectedAd.sellerName} {selectedAd.isVerified && <span className="text-xs text-[#0194F3]">✔️</span>}</div><div className="text-[11px] text-gray-500">Terverifikasi Keamanan Admin</div></div>
                </div>
                <span className="text-[10px] font-bold bg-blue-50 text-[#0194F3] px-2 py-1 rounded-lg">🔒 Privasi Terjaga</span>
              </div>
              <div className="mt-5"><h2 className="text-sm font-bold text-gray-800 mb-1.5">Deskripsi</h2><p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line select-text">{selectedAd.description}</p></div>
              <div className="mt-5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed"><b>⚠️ Disclaimer Keamanan BATAM GO:</b> Seluruh komunikasi dan transaksi yang dilakukan secara langsung di luar sistem maupun tanpa sepengetahuan admin sepenuhnya menjadi tanggung jawab masing-masing pihak. Hindari transfer uang muka (DP) sebelum cek fisik barang (COD).</div>
            </div>
            <div className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-200 p-3 flex gap-2.5 z-30">
              <button onClick={() => setShowReport(true)} className="px-3.5 py-3 rounded-xl border border-red-200 text-red-600 font-bold text-xs">🚩 Laporkan</button>
              <button onClick={() => shareAd(selectedAd)} className="px-3 py-3 rounded-xl border border-blue-200 text-[#0194F3] font-bold text-xs">📤 Share</button>
              <button onClick={() => setShowChat(true)} className="flex-1 py-3 rounded-xl bg-[#0194F3] text-white font-bold text-sm shadow-sm">💬 Hubungi Penjual (Chat)</button>
            </div>
            {showChat && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl flex flex-col max-h-[85vh]">
                  <div className="p-4 border-b border-gray-100 flex justify-between items-center"><div><h3 className="font-bold text-sm text-gray-800">💬 Chat dengan {selectedAd.sellerName}</h3><p className="text-[11px] text-gray-500 truncate max-w-[240px]">{selectedAd.title}</p></div><button onClick={() => setShowChat(false)} className="text-gray-400 text-sm font-bold px-2">✕</button></div>
                  <div className="bg-amber-50 px-4 py-2 text-[11px] text-amber-800 border-b border-amber-100">🛡️ <b>Tips Aman:</b> Nomor WhatsApp penjual dirahasiakan demi keamanan. Gunakan chat ini & lakukan COD di tempat ramai.</div>
                  <div className="p-4 overflow-y-auto flex-1 space-y-2.5 min-h-[160px] bg-gray-50">
                    {msgs.length === 0 ? <p className="text-center text-xs text-gray-400 my-8">Mulai obrolan dengan penjual di bawah ini...</p> : msgs.map((m, i) => <div key={i} className={`flex flex-col ${m.sender === "buyer" ? "items-end" : "items-start"}`}><div className={`px-3.5 py-2 rounded-2xl text-xs max-w-[80%] ${m.sender === "buyer" ? "bg-[#0194F3] text-white rounded-br-none" : "bg-white text-gray-800 border border-gray-200 rounded-bl-none"}`}>{m.text}</div><span className="text-[9px] text-gray-400 mt-0.5 px-1">{m.time}</span></div>)}
                  </div>
                  <div className="px-3 pt-2 flex gap-1.5 overflow-x-auto bg-white">
                    <button type="button" onClick={() => sendMsg("Halo, apakah barang ini masih tersedia?")} className="text-[11px] bg-blue-50 text-[#0194F3] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">Masih tersedia?</button>
                    <button type="button" onClick={() => sendMsg("Bisa ketemuan / COD di daerah mana ya?")} className="text-[11px] bg-blue-50 text-[#0194F3] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">Bisa COD di mana?</button>
                    <button type="button" onClick={() => sendMsg("Apakah harganya masih bisa nego?")} className="text-[11px] bg-blue-50 text-[#0194F3] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">Boleh nego?</button> 
                    {COD_SPOTS.map((spot) => <button key={spot} type="button" onClick={() => sendMsg(`Bisa COD aman di ${spot}?`)} className="text-[11px] bg-emerald-50 text-emerald-700 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">📍 COD {spot}</button>)}
                  </div>
                  <div className="p-3 bg-white border-t border-gray-100 flex gap-2"><input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMsg()} placeholder="Tulis pesan ke penjual..." className="flex-1 border border-gray-300 rounded-xl px-3 py-2.5 text-xs text-gray-900 outline-none" /><button type="button" onClick={() => sendMsg()} className="bg-[#0194F3] text-white font-bold text-xs px-4 rounded-xl">Kirim</button></div>
                </div>
              </div>
            )}
            {showReport && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                             <form onSubmit={(e) => { e.preventDefault(); const r = { id: Date.now().toString(), adId: selectedAd.id, adTitle: selectedAd.title, reason: reportReason, note: reportNote, time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) }; setReports((prev) => Array.of(r, ...prev)); setShowReport(false); setReportNote(""); alert("Laporan tersimpan & diteruskan ke Panel Admin PT. Mandiri Wahana Makmur."); }} className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-gray-800">🚩 Laporkan Iklan Mencurigakan</h3><button type="button" onClick={() => setShowReport(false)} className="text-gray-400 text-sm font-bold">✕</button></div>
                  <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900"><option value="Indikasi Penipuan / Minta Transfer DP">Indikasi Penipuan / Minta Transfer DP</option><option value="Barang Palsu / Terlarang">Barang Palsu / Terlarang</option><option value="Harga Tidak Masuk Akal">Harga Tidak Masuk Akal</option><option value="Spam / Iklan Duplikat">Spam / Iklan Duplikat</option></select>
                  <textarea rows={3} value={reportNote} onChange={(e) => setReportNote(e.target.value)} placeholder="Keterangan tambahan (opsional)..." className="w-full border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900" />
                  <button type="submit" className="w-full py-3 rounded-xl bg-red-600 text-white font-bold text-xs">Kirim Laporan ke Admin</button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div>
            {(activeTab === "home" || activeTab === "nearby") && (
              <div>
                <div className="bg-[#0194F3] text-white p-4 pt-5 rounded-b-2xl shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1 font-black text-xl tracking-tight"><span>BATAM</span><span className="bg-[#FF5722] text-white px-1.5 py-0.5 rounded text-sm">GO</span></div>
                    <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} className="bg-white/20 text-white text-xs font-semibold px-2.5 py-1.5 rounded-full outline-none max-w-[180px] truncate">{BATAM_DISTRICTS.map((d) => <option key={d} value={d} className="text-gray-800">📍 {d}</option>)}</select>
                  </div>
                  <div className="bg-white rounded-xl flex items-center px-3 py-2.5 shadow-sm"><span className="text-gray-400 mr-2">🔍</span><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari kost, motor FTZ, kulkas di Batam..." className="w-full text-sm text-gray-800 outline-none" /></div>
                </div>
                             {banners.length > 0 && (() => {
               const b = banners.at(bannerIdx % banners.length) || banners.at(0)!;
               const handleBannerClick = () => {
                 if (b.action === "angkut") setShowAngkutInfo(true);
                 else if (b.action === "otomotif") setSelectedCategory("otomotif");
                 else window.open(`https://wa.me{encodeURIComponent("Halo Admin PT. Mandiri Wahana Makmur, saya tertarik pasang Banner Iklan di aplikasi BATAM GO.")}`, "_blank");
               };
               return (
                 <div className="mx-3 mt-3">
                   <div onClick={handleBannerClick} className={`bg-gradient-to-r ${b.bg} text-white p-3.5 rounded-2xl shadow-sm cursor-pointer transition-all`}>
                     <div className="flex justify-between items-center mb-1">
                       <span className="text-[9px] font-extrabold bg-black/25 px-2 py-0.5 rounded-full tracking-wider">{b.tag}</span>
                       <span className="text-[10px] font-bold bg-white text-gray-900 px-2 py-0.5 rounded-lg">Lihat ›</span>
                     </div>
                     <div className="text-sm font-extrabold leading-snug">{b.title}</div>
                     <div className="text-[11px] text-white/90 mt-0.5">{b.desc}</div>
                   </div>
                   <div className="flex justify-center gap-1.5 mt-1.5">
                     {banners.map((item, idx) => (
                       <button key={item.id} onClick={() => setBannerIdx(idx)} className={`h-1.5 rounded-full transition-all ${idx === bannerIdx % banners.length ? "w-5 bg-[#0194F3]" : "w-1.5 bg-gray-300"}`} />
                     ))}
                   </div>
                 </div>
               );
             })()}
                <div className="bg-white mx-3 mt-3 p-3 rounded-xl shadow-sm grid grid-cols-5 gap-1 text-center">
                  {(["properti", "otomotif", "elektronik", "perkakas", "lainnya"] as const).map((cat) => (
                    <button key={cat} onClick={() => setSelectedCategory(selectedCategory === cat ? "semua" : cat)} className={`flex flex-col items-center p-1.5 rounded-xl ${selectedCategory === cat ? "bg-blue-50 ring-1 ring-[#0194F3]" : ""}`}>
                      <span className="text-xl mb-1">{cat === "properti" ? "🏠" : cat === "otomotif" ? "🏍️" : cat === "elektronik" ? "📺" : cat === "perkakas" ? "🛠️" : "📦"}</span>
                      <span className="text-[10px] font-semibold text-gray-700 capitalize">{cat}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 px-3 mt-3 overflow-x-auto">
                  <button onClick={() => setShowFilter(true)} className="bg-white border border-blue-200 text-[#0194F3] text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap shadow-sm">📍 Radius &lt; {maxRadius} km ▾</button>
                  <button onClick={() => setShowFilter(true)} className="bg-white border border-gray-200 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-full whitespace-nowrap shadow-sm">💰 {minPrice || maxPrice ? "Harga Difilter" : "Range Harga"} ▾</button>
                  {selectedCategory !== "semua" && <button onClick={() => setSelectedCategory("semua")} className="bg-orange-100 text-[#FF5722] text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap">✕ Reset</button>}
                </div>
                <div className="px-3 mt-3">
                  <h2 className="text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">⚡ Terdekat di Sekitarmu ({filteredAds.length})</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {filteredAds.map((ad) => (
                      <div key={ad.id} onClick={() => { setSelectedAd(ad); setPhotoIdx(0); }} className={`bg-white rounded-xl overflow-hidden shadow-sm border cursor-pointer flex flex-col justify-between ${ad.isPriority ? "border-amber-400 ring-1 ring-amber-300" : "border-gray-100"}`}>
                        <div>
                          <div className="relative aspect-square bg-gray-200">
                            <img src={ad.image} alt={ad.title} className="w-full h-full object-cover" />
                            {ad.isPriority ? <span className="absolute top-1.5 left-1.5 bg-amber-400 text-gray-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded">⚡ PRIORITAS</span> : ad.badge && <span className="absolute top-1.5 left-1.5 bg-[#0194F3] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">{ad.badge}</span>}
                            {ad.images && ad.images.length > 1 && <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">📷 {ad.images.length}</span>}
                          </div>
                          <div className="p-2.5"><h3 className="text-xs font-medium text-gray-800 line-clamp-2 leading-snug">{ad.title}</h3><div className="text-sm font-extrabold text-gray-900 mt-1">{fmtRp(ad.price)}{ad.priceUnit && <span className="text-[10px] font-normal text-gray-500">{ad.priceUnit}</span>}</div></div>
                        </div>
                        <div className="px-2.5 pb-2.5 pt-1 border-t border-gray-50 text-[10px] text-gray-500"><span className="truncate block">📍 {ad.distanceKm}km • {ad.district.split(",")}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {activeTab === "sell" && (
              <div className="p-4">
                                {verifyStatus !== "Verified" ? (
                  <div className="bg-white p-5 rounded-2xl shadow-sm space-y-3 border border-blue-100">
                    <div className="flex justify-between items-center">
                      <h2 className="font-extrabold text-sm text-gray-800">🛡️ Verifikasi Identitas Penjual</h2>
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${verifyStatus === "Pending" ? "bg-amber-100 text-amber-800" : verifyStatus === "Suspended" || verifyStatus === "Rejected" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}>Status: {verifyStatus}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">Sesuai kebijakan keamanan <b>BATAM GO</b> & <b>UU PDP</b>, penjual wajib terverifikasi satu kali sebelum menayangkan iklan. NIK & nomor HP privat Anda dienkripsi dan tidak pernah ditampilkan ke publik.</p>
                    {verifyStatus === "Pending" ? (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                        <div className="font-bold">⏳ Pengajuan Sedang Ditinjau Admin PT. Mandiri Wahana Makmur</div>
                        <button type="button" onClick={() => { setVerifyStatus("Verified"); setIsVerified(true); }} className="w-full py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs">✔️ Simulasi Approval Admin (Ubah ke Verified)</button>
                      </div>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Nomor WhatsApp / Email Aktif</label>
                          <div className="flex gap-2">
                            <input type="text" value={regContact} onChange={(e) => setRegContact(e.target.value)} placeholder="0812xxxxxxxx / email@domain.com" className="flex-1 border border-gray-300 rounded-xl p-2.5 text-gray-900" />
                            <button type="button" onClick={async () => { const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request_otp", contact: regContact }) }); const d = await res.json(); if (!res.ok) return alert(d.error); setOtpSent(true); alert(`Kode OTP terkirim! (Kode uji coba: ${d.demoOtp})`); }} className="px-3 rounded-xl bg-[#0194F3] text-white font-bold">Kirim OTP</button>
                          </div>
                        </div>
                        {otpSent && (
                          <>
                            <div>
                              <label className="block font-bold text-gray-700 mb-1">Kode OTP 6 Digit</label>
                              <input type="text" maxLength={6} value={otpInput} onChange={(e) => setOtpInput(e.target.value)} placeholder="Masukkan 884210" className="w-full border border-gray-300 rounded-xl p-2.5 text-gray-900 tracking-widest font-bold" />
                            </div>
                            <div>
                              <label className="block font-bold text-gray-700 mb-1">Jenis Identitas (Terenkripsi SHA-256)</label>
                              <select value={kycDocType} onChange={(e) => setKycDocType(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 bg-white text-gray-900">
                                <option>KTP Domisili Batam</option>
                                <option>SIM A / SIM C</option>
                                <option>NIB / Surat Usaha UMKM Batam</option>
                              </select>
                            </div>
                            <label className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50 text-[11px] text-blue-900 cursor-pointer">
                              <input type="checkbox" checked={pdpConsent} onChange={(e) => setPdpConsent(e.target.checked)} className="mt-0.5 accent-[#0194F3]" />
                              <span>Saya menyetujui pemrosesan data terenkripsi sesuai <b>UU Pelindungan Data Pribadi (UU PDP)</b> & kebijakan retensi BATAM GO.</span>
                            </label>
                            <button type="button" onClick={async () => { if (otpInput !== "884210") return alert("Kode OTP salah! Gunakan 884210."); const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit_kyc", contact: regContact, docType: kycDocType, consent: pdpConsent }) }); const d = await res.json(); if (!res.ok) return alert(d.error); setVerifyStatus("Pending"); }} className="w-full py-3 rounded-xl bg-[#FF5722] text-white font-bold">Ajukan Verifikasi Identitas</button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ) : (

                                    <form onSubmit={publishAd} className="bg-white p-5 rounded-2xl shadow-sm space-y-3">
                    <div className="flex justify-between items-center">
                      <h2 className="text-lg font-extrabold text-gray-800">{editingAdId ? "✏️ Edit Iklan" : "Pasang Iklan Baru"}</h2>
                      {editingAdId && <button type="button" onClick={() => { setEditingAdId(null); setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); }} className="text-xs font-bold text-red-600">Batal Edit</button>}
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-gray-700">Foto Produk (Maks. 4 Foto)</label><span className="text-[11px] font-bold text-[#0194F3]">{previews.length}/4 Foto</span></div>
                      {previews.length < 4 && <input type="file" accept="image/*" multiple onChange={handleFiles} className="w-full border border-gray-300 rounded-xl p-2 text-xs bg-white text-gray-900" />}
                      {previews.length > 0 && <div className="grid grid-cols-4 gap-2 mt-2">{previews.map((s, i) => <div key={i} className="relative aspect-square"><img src={s} alt="Prev" className="w-full h-full object-cover rounded-xl border border-gray-200" /><button type="button" onClick={() => setPreviews((p) => p.filter((_, idx) => idx !== i))} className="absolute -top-1.5 -right-1.5 bg-red-600 text-white w-5 h-5 rounded-full text-[10px] font-bold shadow">✕</button></div>)}</div>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Kategori</label><select value={newCategory} onChange={(e) => setNewCategory(e.target.value as Exclude<Category, "semua">)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900"><option value="properti">Properti</option><option value="otomotif">Otomotif</option><option value="elektronik">Elektronik</option><option value="perkakas">Perkakas</option><option value="lainnya">Lainnya</option></select></div>
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Kondisi Barang</label><select value={newCondition} onChange={(e) => setNewCondition(e.target.value as typeof newCondition)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900"><option value="Bekas Mulus">Bekas Mulus</option><option value="Baru">Baru</option><option value="Bekas Normal">Bekas Normal</option></select></div>
                    </div>
                    {(newCategory === "otomotif" || newCategory === "elektronik") && (
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Status Kepabeanan FTZ Batam</label><select value={ftzStatus} onChange={(e) => setFtzStatus(e.target.value)} className="w-full border border-blue-200 rounded-xl p-2.5 text-xs font-semibold bg-blue-50 text-gray-900"><option value="Resmi Nasional / Non-FTZ">Resmi Nasional / Non-FTZ (Bisa Keluar Batam)</option><option value="Khusus Kawasan FTZ Batam">Khusus Kawasan FTZ Batam (Hanya Pakai di Batam)</option></select></div>
                    )}
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-gray-700">Judul Iklan</label><span className="text-[11px] text-gray-400">{newTitle.length}/70</span></div><input type="text" required maxLength={70} value={newTitle} onChange={(e) => setNewTitle(e.target.value.slice(0, 70))} placeholder="Contoh: Kost AC Sukajadi Dekat Kepri Mall" className="w-full border border-gray-300 rounded-xl p-2.5 text-sm text-gray-900" /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Harga (Rp)</label><input type="text" required value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="1500000" className="w-full border border-gray-300 rounded-xl p-2.5 text-sm text-gray-900" /></div>
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Stok / Quantity</label><input type="number" min={1} value={newQuantity} onChange={(e) => setNewQuantity(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 text-sm text-gray-900" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Lokasi Kecamatan</label><select value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900">{BATAM_DISTRICTS.filter((d) => d !== "Semua Batam").map((d) => <option key={d} value={d}>{d}</option>)}</select></div>
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Auto-Expiry Tayang</label><select value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900"><option value="14">14 Hari</option><option value="30">30 Hari (Default)</option><option value="60">60 Hari</option></select></div>
                    </div>
                                        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-blue-900">📸 Live Object Verification (Challenge Code)</span>
                        <button type="button" onClick={async () => { const r = await fetch(`/api/ownership?category=${newCategory}`); const d = await r.json(); setChallengeCode(d.challengeCode); setChallengeExpiresAt(d.expiresAt); alert(`Kode Tantangan: ${d.challengeCode} (Berlaku 10 menit). Wajib: ${d.requiredDocument}`); }} className="px-2.5 py-1 rounded-lg bg-[#0194F3] text-white font-bold text-[11px]">Buat Kode Tantangan</button>
                      </div>
                      {challengeCode && <div className="p-2 rounded-lg bg-white border border-blue-200 font-mono text-center font-black text-sm text-[#FF5722]">KODE: {challengeCode} <span className="block text-[10px] font-sans font-normal text-gray-500">Tulis di kertas & foto bersama barang (berlaku 10 menit)</span></div>}
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className="block font-bold text-gray-700 mb-1">Foto Live Kamera *</label><input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => setLiveCapturePreview(String(rd.result || "")); rd.readAsDataURL(f); }} className="w-full border border-gray-300 rounded-lg p-1.5 bg-white text-[10px]" /></div>
                        <div><label className="block font-bold text-gray-700 mb-1">Dokumen Privat (STNK/SHM/Nota)</label><input type="file" accept="image/*,.pdf" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; setPrivateDocFile(f.name + ":" + f.size); }} className="w-full border border-gray-300 rounded-lg p-1.5 bg-white text-[10px]" /></div>
                      </div>
                      <p className="text-[10px] text-blue-800">🔒 Dokumen disimpan terenkripsi privat (tidak tampil ke publik) & tidak dapat dipakai ulang.</p>
                    </div>
                 <div className="grid grid-cols-2 gap-2">
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Bukti Penguasaan Objek *</label><input type="text" required value={ownershipProof} onChange={(e) => setOwnershipProof(e.target.value)} placeholder="BPKB/STNK, Nota, SHM" className="w-full border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900" /></div>
                      <div><label className="block text-xs font-bold text-gray-700 mb-1">Tag Label Foto</label><select value={customTag} onChange={(e) => setCustomTag(e.target.value)} className="w-full border border-gray-300 rounded-xl p-2.5 text-xs bg-white text-gray-900"><option value="">Otomatis (FTZ/Verified)</option><option value="MULUS 99%">MULUS 99%</option><option value="NEGO HALUS">NEGO HALUS</option><option value="SHM / LENGKAP">SHM / LENGKAP</option><option value="QUICK SALE / BU">QUICK SALE / BU</option></select></div>
                    </div>
                     <div><label className="block text-xs font-bold text-gray-700 mb-1">Nomor Seri / Rangka / IMEI (Opsional — Anti-Duplikat Object DNA)</label><input type="text" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="Isi jika barang memiliki nomor seri/rangka unik" className="w-full border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900" /></div>
                    {dnaHoldInfo && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-2">
                        <div className="font-bold">⚠️ Object DNA Hold ({dnaHoldInfo.score}% kemiripan) • ID: {dnaHoldInfo.dnaFingerprint}</div>
                        <p className="text-[11px]">Sinyal: {dnaHoldInfo.signals.join(", ")}. Jika barang fisik Anda berbeda unit, ajukan banding ke Admin:</p>
                        <div className="flex gap-1.5">
                          <input type="text" value={appealText} onChange={(e) => setAppealText(e.target.value)} placeholder="Jelaskan nomor seri/bukti unit berbeda..." className="flex-1 border border-red-300 rounded-lg p-2 bg-white text-gray-900" />
                          <button type="button" onClick={() => { if (!appealText.trim()) return; alert(`Banding untuk ${dnaHoldInfo.dnaFingerprint} terkirim ke antrean tinjauan Admin!`); setDnaHoldInfo(null); setAppealText(""); }} className="px-3 rounded-lg bg-red-600 text-white font-bold">Banding</button>
                        </div>
                      </div>
                    )}
                  
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-gray-700">Deskripsi Iklan</label><span className="text-[11px] text-gray-400">{newDesc.length}/600</span></div><textarea rows={3} required maxLength={600} value={newDesc} onChange={(e) => setNewDesc(e.target.value.slice(0, 600))} placeholder="Jelaskan kondisi barang, fasilitas kost, status surat FTZ/SHM, dll..." className="w-full border border-gray-300 rounded-xl p-2.5 text-sm text-gray-900" /></div>
                    <label className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed cursor-pointer">
                      <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} className="mt-0.5 accent-[#FF5722]" />
                      <span>Saya menyatakan barang ini halal/legal sesuai hukum RI & aturan FTZ Batam, serta menyetujui <b>Syarat & Ketentuan</b> bahwa <b>BATAM GO</b> tidak bertanggung jawab atas transaksi di luar sepengetahuan admin.</span>
                    </label>
                    <button type="button" onClick={() => setShowPreviewModal(true)} className="w-full py-2.5 rounded-xl border border-[#0194F3] text-[#0194F3] font-bold text-xs">👁️ Preview Tampilan Iklan</button>
                    <button type="submit" className="w-full py-3.5 rounded-xl bg-[#FF5722] text-white font-bold text-sm shadow">{editingAdId ? "Simpan Perubahan Iklan" : "Tayangkan Iklan Sekarang"}</button>
                  </form>
                )}
              </div>
            )}
            {activeTab === "ads" && (
              <div className="p-4 space-y-3">
                <div className="bg-[#0194F3] text-white p-4 rounded-2xl flex justify-between items-center">
                  <div><h2 className="font-extrabold text-base">Iklan Saya & Lifecycle</h2><p className="text-xs text-blue-100">Kelola status barang & promosi UMKM Batam</p></div>
                  <button onClick={() => setShowInbox(true)} className="bg-white text-[#0194F3] px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-sm">💬 Inbox ({Object.keys(chats).length})</button>
                </div>
                {ads.slice(0, 5).map((ad) => {
                  const avail = ad.availability || "Available";
                  const mod = ad.moderationStatus || "approved";
                  const updateAdState = (patch: Partial<AdItem>) => {
                    const next = ads.map((item) => (item.id === ad.id ? { ...item, ...patch } : item));
                    setAds(next);
                    try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
                  };
                  return (
                    <div key={ad.id} className={`bg-white p-3 rounded-xl shadow-sm border ${mod === "deleted" ? "border-red-300 bg-red-50/40" : "border-gray-100"}`}>
                      <div className="flex gap-3">
                        <img src={ad.image} alt={ad.title} className="w-16 h-16 rounded-lg object-cover" />
                        <div className="flex-1">
                          <div className="flex justify-between items-start gap-1">
                            <h3 className="text-xs font-bold text-gray-800 line-clamp-1">{ad.title}</h3>
                            <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${avail === "Sold" ? "bg-red-100 text-red-700" : avail === "Reserved" || avail === "Negotiation" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>{avail}</span>
                          </div>
                          <div className="text-sm font-extrabold text-gray-900">{fmtRp(ad.price)} <span className="text-[10px] font-normal text-gray-500">• Stok: {ad.quantity || 1}</span></div>
                          <div className="text-[10px] text-gray-500 mt-0.5">Status: <b>{mod}</b> • Exp: {ad.expiresAt || "30 Hari"}</div>
                        </div>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-gray-600">Ketersediaan:</span>
                        <select value={avail} onChange={(e) => updateAdState({ availability: e.target.value as AdItem["availability"] })} className="border border-gray-300 rounded-lg px-2 py-1 text-[11px] bg-white text-gray-900 font-semibold">
                          <option value="Available">Available (Tersedia)</option>
                          <option value="Negotiation">Negotiation (Nego)</option>
                          <option value="Reserved">Reserved (Booked)</option>
                          <option value="Sold">Sold (Terjual)</option>
                          <option value="Expired">Expired (Kadaluarsa)</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-4 gap-1 mt-2 text-[10px] font-bold">
                        <button onClick={() => { setEditingAdId(ad.id); setNewTitle(ad.title); setNewPrice(String(ad.price)); setNewDesc(ad.description); setNewCategory(ad.category); setNewDistrict(ad.district); setOwnershipProof(ad.ownershipProof || "Bukti Terlampir"); setVerifyStatus("Verified"); setIsVerified(true); setActiveTab("sell"); }} className="py-1.5 rounded bg-gray-100 text-gray-800">✏️ Edit</button>
                        <button onClick={() => updateAdState({ moderationStatus: mod === "paused" ? "approved" : "paused" })} className="py-1.5 rounded bg-amber-50 text-amber-800">{mod === "paused" ? "▶️ Aktif" : "⏸️ Pause"}</button>
                        <button onClick={() => updateAdState({ moderationStatus: "approved", availability: "Available", expiresAt: new Date(Date.now() + 30 * 86_400_000).toLocaleDateString("id-ID") })} className="py-1.5 rounded bg-blue-50 text-[#0194F3]">🔄 Renew</button>
                        {mod === "deleted" ? (
                          <button onClick={() => updateAdState({ moderationStatus: "approved" })} className="py-1.5 rounded bg-emerald-600 text-white">♻️ Restore</button>
                        ) : (
                          <button onClick={() => updateAdState({ moderationStatus: "deleted" })} className="py-1.5 rounded bg-red-50 text-red-600">🗑️ Hapus</button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 mt-2 pt-2 border-t border-gray-100">
                        <button onClick={() => setPromoModal({ ad, type: "Sundul Iklan", price: 35000 + Math.floor(100 + Math.random() * 899) })} className="py-2 rounded-lg border border-[#0194F3] text-[#0194F3] text-[10px] font-bold">⬆️ Sundul 7Hr (35rb)</button>
                        <button onClick={() => setPromoModal({ ad, type: "Highlight Prioritas", price: 150000 + Math.floor(100 + Math.random() * 899) })} className="py-2 rounded-lg bg-[#FF5722] text-white text-[10px] font-bold">⚡ Highlight 30Hr (150rb)</button>
                        <button onClick={() => shareAd(ad)} className="py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">📤 Bagikan</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === "account" && (
              <div className="p-4 space-y-3">
                <div className="bg-white p-5 rounded-2xl shadow-sm text-center">
                  <div className="w-16 h-16 rounded-full bg-[#0194F3] text-white text-2xl font-bold flex items-center justify-center mx-auto mb-2">B</div>
                  <h2 className="font-bold text-gray-800">Pengguna BATAM GO</h2>
                  <p className="text-xs text-gray-500 mb-4">{isVerified ? "✔️ Terverifikasi Keamanan Admin" : "Belum Verifikasi Nomor Keamanan"}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setActiveTab("ads")} className="py-2.5 rounded-xl bg-blue-50 text-[#0194F3] font-bold text-xs">📢 Iklan Saya</button>
                    <button onClick={() => setShowInbox(true)} className="py-2.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs">💬 Inbox ({Object.keys(chats).length})</button>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm space-y-2 text-left text-xs">
                  <div className="font-bold text-gray-800 mb-1">⚖️ Pusat Hukum & Keamanan BATAM GO</div>
                  <button onClick={() => setShowLegal("terms")} className="w-full p-2.5 rounded-xl bg-gray-50 font-semibold text-gray-700 flex justify-between"><span>📜 Syarat, Ketentuan & Aturan FTZ Batam</span><span>›</span></button>
                  <button onClick={() => setShowLegal("privacy")} className="w-full p-2.5 rounded-xl bg-gray-50 font-semibold text-gray-700 flex justify-between"><span>🔒 Kebijakan Privasi & Data (UU PDP)</span><span>›</span></button>
                  <button onClick={() => window.open(`https://wa.me{encodeURIComponent("Yuk jual beli & cari kost aman di Batam lewat aplikasi BATAM GO: https://vercel.app")}`, "_blank")} className="w-full p-2.5 rounded-xl bg-emerald-50 font-bold text-emerald-700 flex justify-between"><span>📣 Ajak Teman Batam (Dapat Kuota Sundul)</span><span>›</span></button>
                  <button onClick={() => setShowAdmin(true)} className="w-full p-2.5 rounded-xl bg-gray-900 font-bold text-amber-400 flex justify-between"><span>🛡️ Panel Moderasi & Banner Admin ({reports.length})</span><span>›</span></button>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm space-y-2 text-xs border border-blue-100">
                  <div className="font-extrabold text-gray-800">🏢 Tentang Pengelola Resmi</div>
                  <p className="text-gray-600 leading-relaxed">Aplikasi <b>BATAM GO</b> dikelola secara resmi di bawah bendera <b>PT. Mandiri Wahana Makmur</b> (Kota Batam, Kepulauan Riau) untuk mendukung pemberdayaan UMKM & ekonomi digital warga Batam.</p>
                  <div className="pt-1 space-y-1.5">
                    <a href={`https://wa.me{encodeURIComponent("Halo Admin PT. Mandiri Wahana Makmur (BATAM GO), saya ingin bertanya / kerja sama iklan.")}`} target="_blank" className="block w-full py-2 px-3 rounded-xl bg-[#25D366] text-white font-bold text-center">💬 WhatsApp Official Admin: +62 813-6332-372</a>
                    <a href="mailto:mandiriwahanamakmur2020@gmail.com" className="block w-full py-2 px-3 rounded-xl bg-gray-100 text-gray-800 font-semibold text-center">✉️ mandiriwahanamakmur2020@gmail.com</a>
                  </div>
                </div>
              </div>
            )}
                       {showPreviewModal && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">👁️ Preview Iklan Sebelum Tayang</h3><button onClick={() => setShowPreviewModal(false)} className="text-gray-400 font-bold">✕</button></div>
                  <div className="border border-gray-200 rounded-2xl overflow-hidden">
                    <img src={previews.at(0) || "/kost.jpg"} alt="Preview" className="w-full h-44 object-cover" />
                    <div className="p-3 space-y-1">
                      <div className="flex justify-between items-center"><span className="text-[10px] font-bold bg-blue-50 text-[#0194F3] px-2 py-0.5 rounded">{newCondition} • Stok {newQuantity || 1}</span><span className="text-[10px] text-gray-500">{newDistrict}</span></div>
                      <div className="font-bold text-sm text-gray-900">{newTitle || "Judul Iklan Anda"}</div>
                      <div className="font-black text-base text-[#FF5722]">{fmtRp(Number(newPrice.replace(/\D/g, "") || "0"))}</div>
                      <p className="text-xs text-gray-600 line-clamp-3">{newDesc || "Deskripsi iklan akan tampil di sini..."}</p>
                    </div>
                  </div>
                  <button onClick={() => setShowPreviewModal(false)} className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs">Tutup Preview</button>
                </div>
              </div>
            )}

            {showLegal && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3 max-h-[80vh] overflow-y-auto">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">{showLegal === "terms" ? "📜 Syarat, Ketentuan & Regulasi FTZ" : "🔒 Kebijakan Privasi (UU PDP)"}</h3><button onClick={() => setShowLegal(null)} className="text-gray-400 font-bold">✕</button></div>
                  {showLegal === "terms" ? (
                    <div className="text-xs text-gray-600 space-y-2 leading-relaxed">
                      <p>1. <b>Peran Platform:</b> BATAM GO adalah media iklan baris lokal Kota Batam dan tidak memungut komisi transaksi antar pengguna.</p>
                      <p>2. <b>Barang Terlarang:</b> Dilarang mengiklankan narkotika, senjata, obat ilegal, dokumen palsu, konten dewasa, serta barang selundupan yang melanggar ketentuan Kepabeanan FTZ Batam.</p>
                      <p>3. <b>Tanggung Jawab Transaksi:</b> Kerugian akibat transaksi di luar pengawasan admin menjadi tanggung jawab penuh penjual dan pembeli. Lakukan COD di tempat ramai.</p>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-600 space-y-2 leading-relaxed">
                      <p>1. <b>Kerahasiaan Nomor WhatsApp:</b> Sesuai UU Pelindungan Data Pribadi (UU PDP), nomor WA penjual disimpan khusus untuk verifikasi keamanan Admin dan tidak dipublikasikan ke pembeli.</p>
                      <p>2. <b>Keamanan Chat:</b> Sistem memblokir tautan eksternal berbahaya untuk melindungi pengguna dari penipuan digital.</p>
                    </div>
                  )}
                  <button onClick={() => setShowLegal(null)} className="w-full py-2.5 rounded-xl bg-[#0194F3] text-white font-bold text-xs">Saya Mengerti</button>
                </div>
              </div>
            )}
                       {showInbox && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3 max-h-[80vh] overflow-y-auto">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">💬 Inbox Pesan Saya</h3><button onClick={() => setShowInbox(false)} className="text-gray-400 font-bold">✕</button></div>
                  {Object.keys(chats).length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-8">Belum ada percakapan masuk. Klik iklan lalu pilih Hubungi Penjual untuk memulai chat.</p>
                  ) : (
                    Object.entries(chats).map(([adId, list]) => {
                      const targetAd = ads.find((a) => a.id === adId);
                      const last = list.at(-1);
                      return (
                        <div key={adId} onClick={() => { if (targetAd) { setShowInbox(false); setSelectedAd(targetAd); setShowChat(true); } }} className="p-3 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer flex justify-between items-center">
                          <div><div className="text-xs font-bold text-gray-800">{targetAd?.title || "Iklan Batam"}</div><div className="text-[11px] text-gray-500 truncate max-w-[220px]">{last?.text}</div></div>
                          <span className="bg-[#0194F3] text-white text-[10px] font-bold px-2 py-1 rounded-full">{list.length} Pesan</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            {showAdmin && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3 max-h-[85vh] overflow-y-auto">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">🛡️ Admin PT. Mandiri Wahana Makmur</h3><button onClick={() => setShowAdmin(false)} className="text-gray-400 font-bold">✕</button></div>
                  {!adminUnlocked ? (
                    <div className="space-y-2.5">
                      <p className="text-xs text-gray-500">Masukkan PIN Admin untuk mengelola laporan warga & banner slider.</p>
                      <input type="password" maxLength={4} value={adminPin} onChange={(e) => setAdminPin(e.target.value)} placeholder="PIN Admin (Default: 2026)" className="w-full border border-gray-300 rounded-xl p-2.5 text-center font-bold tracking-widest text-gray-900" />
                      <button onClick={() => adminPin === "2026" ? setAdminUnlocked(true) : alert("PIN Admin salah!")} className="w-full py-2.5 rounded-xl bg-gray-900 text-amber-400 font-bold text-xs">Masuk Dashboard Admin</button>
                    </div>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-xl bg-blue-50 text-blue-900 font-semibold">Iklan Aktif: {ads.length} • Laporan: {reports.length} • Banner: {banners.length}</div>
                      <div className="p-3 rounded-xl border border-gray-200 space-y-2">
                        <div className="font-bold text-gray-800">📢 Tambah Banner Slider Mitra</div>
                        <input type="text" value={newBannerTitle} onChange={(e) => setNewBannerTitle(e.target.value)} placeholder="Judul Banner (misal: Promo Service AC Batam)" className="w-full border border-gray-300 rounded-lg p-2 text-xs text-gray-900" />
                        <input type="text" value={newBannerDesc} onChange={(e) => setNewBannerDesc(e.target.value)} placeholder="Keterangan singkat..." className="w-full border border-gray-300 rounded-lg p-2 text-xs text-gray-900" />
                        <button onClick={() => { if (!newBannerTitle.trim()) return; setBanners((prev) => Array.of(...prev, { id: Date.now().toString(), tag: "SPONSORED MITRA", title: newBannerTitle.trim(), desc: newBannerDesc.trim() || "Promo resmi mitra BATAM GO", bg: "from-indigo-600 to-purple-600", action: "admin_ads" })); setNewBannerTitle(""); setNewBannerDesc(""); alert("Banner baru ditambahkan ke slider beranda!"); }} className="w-full py-2 rounded-lg bg-[#0194F3] text-white font-bold">Tayangkan Banner Baru</button>
                      </div>
                      {reports.length === 0 ? (
                        <p className="text-gray-500 text-center py-3">Belum ada laporan pelanggaran dari pengguna.</p>
                      ) : (
                        reports.map((rep) => (
                          <div key={rep.id} className="p-3 rounded-xl border border-red-200 bg-red-50 space-y-1.5">
                            <div className="font-bold text-red-800">🚩 {rep.adTitle}</div>
                            <div className="text-[11px] text-red-700">Alasan: {rep.reason} ({rep.time})</div>
                            <button onClick={() => { const filtered = ads.filter((a) => a.id !== rep.adId); setAds(filtered); setReports((prev) => prev.filter((r) => r.id !== rep.id)); try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(filtered)); } catch {} alert("Iklan berhasil di-Take-Down!"); }} className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold text-[11px]">🗑️ Take-Down Iklan</button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
                        {promoModal && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3 text-center">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">💳 Pembayaran QRIS {promoModal.type}</h3><button onClick={() => setPromoModal(null)} className="text-gray-400 font-bold">✕</button></div>
                  <p className="text-xs text-gray-600">{promoModal.type === "Sundul Iklan" ? "Otomatis naik 2x sehari (08:00 & 19:30 WIB) selama 7 hari" : "Tampil permanen di baris teratas beranda selama 30 hari"}</p>
                  <div className="p-3 bg-gray-50 border-2 border-dashed border-[#0194F3] rounded-2xl mx-auto max-w-[260px] space-y-2">
                    <div className="text-[11px] font-extrabold text-[#0194F3]">QRIS RESMI — TOKO BANG PARDEDE</div>
                    <img src="/qris.png" alt="QRIS Toko Bang Pardede" className="w-52 h-auto object-contain mx-auto rounded-xl bg-white p-1 border border-gray-200" />
                    <div className="text-lg font-black text-gray-900">{fmtRp(promoModal.price)}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">Transfer sesuai nominal tepat (termasuk 3 digit kode unik) agar aktif otomatis!</div>
                  </div>
                 <button onClick={() => { const isHl = promoModal.type === "Highlight Prioritas"; const target = ads.find((a) => a.id === promoModal.ad.id); const others = ads.filter((a) => a.id !== promoModal.ad.id); const updated = target ? Array.of({ ...target, isPriority: isHl ? true : false, distanceKm: isHl ? target.distanceKm : 0.1 }, ...others) : ads; setAds(updated); try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(updated)); } catch {} setPromoModal(null); alert(`✅ Pembayaran ${fmtRp(promoModal.price)} diterima! ${isHl ? "Iklan tampil dengan lencana ⚡ PRIORITAS selama 30 hari." : "Iklan naik ke urutan teratas daftar reguler selama 7 hari (tanpa lencana highlight)."}`); }} className="w-full py-3 rounded-xl bg-[#25D366] text-white font-bold text-xs">✔️ Saya Sudah Transfer — Aktifkan Otomatis</button>
                </div>
              </div>
            )}
            {showAngkutInfo && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-800">🚚 Mitra Jasa Angkut & Pindahan Batam</h3><button onClick={() => setShowAngkutInfo(false)} className="text-gray-400 font-bold">✕</button></div>
                  <p className="text-xs text-gray-600 leading-relaxed">Program pemberdayaan driver lokal Kota Batam di bawah koordinasi <b>PT. Mandiri Wahana Makmur</b> untuk pindahan kost, angkut kulkas, motor, dan barang UMKM:</p>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-blue-50 flex justify-between"><span>🛻 Pick-Up Bak (Dalam Kecamatan)</span><b>Mulai Rp 100.000</b></div>
                    <div className="p-2.5 rounded-xl bg-blue-50 flex justify-between"><span>🚛 Lori Box / Pindahan Rumah</span><b>Mulai Rp 250.000</b></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => { setShowAngkutInfo(false); setSelectedCategory("lainnya"); }} className="py-2.5 rounded-xl bg-gray-100 text-gray-800 font-bold text-xs">Lihat di Kategori Lainnya</button>
                    <a href={`https://wa.me{encodeURIComponent("Halo Admin BATAM GO, saya ingin daftar / pesan Mitra Jasa Angkut Batam.")}`} target="_blank" className="py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-xs text-center">💬 Hubungi Admin</a>
                  </div>
                </div>
              </div>
            )}

            {showFilter && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
                <div className="bg-white w-full max-w-md rounded-t-2xl p-5">
                  <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-gray-800">Filter Pencarian Batam</h3><button onClick={() => { setMaxRadius(20); setMinPrice(""); setMaxPrice(""); setSelectedDistrict("Semua Batam"); }} className="text-xs text-[#0194F3] font-bold">Reset</button></div>
                  <div className="mb-4"><div className="flex justify-between text-xs font-bold text-gray-700 mb-2"><span>Jarak Terdekat</span><span className="text-[#0194F3]">Maksimal {maxRadius} km</span></div><div className="grid grid-cols-5 gap-1.5">{Array.of(1, 3, 5, 10, 20).map((r) => <button key={r} onClick={() => setMaxRadius(r)} className={`py-2 rounded-lg text-xs font-bold border ${maxRadius === r ? "bg-[#0194F3] text-white border-[#0194F3]" : "bg-gray-50 text-gray-700 border-gray-200"}`}>{r === 20 ? "Semua" : `${r} km`}</button>)}</div></div>
                  <div className="mb-4"><label className="block text-xs font-bold text-gray-700 mb-2">Rentang Harga (Rp)</label><div className="grid grid-cols-2 gap-2"><input type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Rp Minimum" className="border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900" /><input type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Rp Maksimum" className="border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900" /></div></div>
                  <button onClick={() => setShowFilter(false)} className="w-full py-3 rounded-xl bg-[#FF5722] text-white font-bold text-sm">Tampilkan {filteredAds.length} Hasil</button>
                </div>
              </div>
            )}
            <div className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-200 px-2 py-1.5 flex justify-around items-center z-40">
              <button onClick={() => setActiveTab("home")} className={`flex flex-col items-center text-[10px] font-bold ${activeTab === "home" ? "text-[#0194F3]" : "text-gray-400"}`}><span className="text-lg">🏠</span>Beranda</button>
              <button onClick={() => { setActiveTab("nearby"); setMaxRadius(3); }} className={`flex flex-col items-center text-[10px] font-bold ${activeTab === "nearby" ? "text-[#0194F3]" : "text-gray-400"}`}><span className="text-lg">🧭</span>Nearby</button>
              <button onClick={() => setActiveTab("sell")} className="-mt-6 bg-[#FF5722] text-white w-14 h-14 rounded-full shadow-lg flex flex-col items-center justify-center border-4 border-white"><span className="text-lg leading-none">+</span><span className="text-[9px] font-extrabold">JUAL</span></button>
              <button onClick={() => setActiveTab("ads")} className={`flex flex-col items-center text-[10px] font-bold ${activeTab === "ads" ? "text-[#0194F3]" : "text-gray-400"}`}><span className="text-lg">📢</span>Iklan Saya</button>
              <button onClick={() => setActiveTab("account")} className={`flex flex-col items-center text-[10px] font-bold ${activeTab === "account" ? "text-[#0194F3]" : "text-gray-400"}`}><span className="text-lg">👤</span>Akun</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
