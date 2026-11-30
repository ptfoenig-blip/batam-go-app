"use client";

import React, { useState, useEffect, useMemo } from "react";
import { INITIAL_ADS, BATAM_DISTRICTS, AdItem, Category } from "./data";
import { searchHyperlocalBatam } from "./hyperlocal";
import { Category3DIcon } from "./CategoryIcons";

type TabType = "home" | "radar" | "sell" | "chat" | "account";
type ChatMsg = { sender: "buyer" | "seller"; text: string; time: string; image?: string; offer?: { amount: number; status: "pending" | "countered" | "accepted" | "rejected" | "reserved" } };
type RadarItem = { id: string; keyword: string; category: Category; district: string; maxBudget: number };

const BANNED_WORDS = ["judi", "slot", "gacor", "narkoba", "sabu", "senpi", "pistol", "bodong", "curian", "ilegal", "porn", "bokep"];
const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");

export default function CabuciApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [ads, setAds] = useState<AdItem[]>(INITIAL_ADS);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAd, setSelectedAd] = useState<AdItem | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [chatAd, setChatAd] = useState<AdItem | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [offerInput, setOfferInput] = useState("");
  const [blockedWaList, setBlockedWaList] = useState<string[]>([]);

  const [radars, setRadars] = useState<RadarItem[]>([
    { id: "r1", keyword: "Kost AC Batam Center", category: "properti", district: "Batam Center", maxBudget: 2000000 },
  ]);
  const [radarKeyword, setRadarKeyword] = useState("");
  const [radarDistrict, setRadarDistrict] = useState("Semua Batam");
  const [radarBudget, setRadarBudget] = useState("");

  const [verifyStatus, setVerifyStatus] = useState<"Unverified" | "Pending" | "Verified">("Unverified");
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
  const [ownershipProof, setOwnershipProof] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [challengeCode, setChallengeCode] = useState("");
  const [challengeExpiresAt, setChallengeExpiresAt] = useState(0);
  const [liveCapturePreview, setLiveCapturePreview] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPriceNote, setAiPriceNote] = useState("");
  const [aiConfirmed, setAiConfirmed] = useState(true);
  const [reportModal, setReportModal] = useState<AdItem | null>(null);
  const [showLegal, setShowLegal] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("batamgo_ads_v3");
      if (saved) setAds(JSON.parse(saved));
      const savedChats = localStorage.getItem("batamgo_chats_v1");
      if (savedChats) setChats(JSON.parse(savedChats));
      const savedFav = localStorage.getItem("batamgo_fav_v1");
      if (savedFav) setFavorites(JSON.parse(savedFav));
    } catch {}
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
    () => searchHyperlocalBatam({ ads, query: searchQuery, district: selectedDistrict, radiusKm: 0, category: selectedCategory, condition: "semua", maxPrice: 0, sortBy: "nearest", onlyFavorites, favorites }),
    [ads, searchQuery, selectedDistrict, selectedCategory, onlyFavorites, favorites]
  );

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files).slice(0, 4 - previews.length) : [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      setPreviews((p) => [...p, url].slice(0, 4));
    }
  };

  const publishAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyStatus !== "Verified") { alert("Harap verifikasi identitas terlebih dahulu."); return; }
    if (!agreedTerms || !aiConfirmed) { alert("Centang persetujuan S&K dan konfirmasi draf AI."); return; }
    if (BANNED_WORDS.some((w) => `${newTitle} ${newDesc}`.toLowerCase().includes(w))) { alert("Konten mengandung kata terlarang."); return; }
    const price = Number(newPrice.replace(/\D/g, "") || "0");
    if (!newTitle.trim() || price < 1000 || !ownershipProof.trim()) { alert("Lengkapi judul, harga, dan bukti penguasaan."); return; }

    const ownRes = await fetch("/api/ownership", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: newCategory, challengeCode, challengeExpiresAt, liveCaptureData: liveCapturePreview, ownershipDocText: ownershipProof }) });
    if (!ownRes.ok) { const d = await ownRes.json(); alert(d.error || "Gagal verifikasi objek."); return; }

    const dnaRes = await fetch("/api/object-dna", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "create", title: newTitle, description: newDesc, category: newCategory, serialNumber, imageData: previews.at(0) || "/kost.jpg", existingListings: ads }) });
    const dnaData = await dnaRes.json();
    if (!dnaRes.ok || dnaData.decision === "DUPLICATE_HOLD") { alert(dnaData.aiAdvisory || "Terdeteksi duplikasi Object DNA."); return; }

    const imgs = previews.length ? previews : ["/kost.jpg"];
    const item: AdItem = { id: Date.now().toString(), title: newTitle.trim().slice(0, 70), price, category: newCategory, district: newDistrict, distanceKm: 0.8, sellerName: "Warga Batam", isVerified: true, whatsapp: regContact ? `62${regContact.replace(/\D/g, "").replace(/^0/, "")}` : "6281270009999", description: newDesc.trim(), image: imgs.at(0) || "/kost.jpg", images: imgs, moderationStatus: "approved", availability: "Available", objectChecked: true, ownershipDocsReviewed: true };
    const next = [item, ...ads];
    setAds(next);
    try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
    setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); setPreviews([]); setAgreedTerms(false); setActiveTab("home");
  };

  const sendMsg = (txt?: string) => {
    const content = (txt ?? chatInput).trim();
    if (!content || !chatAd) return;
    if (/(https?:\/\/|www\.|bit\.ly|t\.me\/)/i.test(content)) { alert("Tautan luar diblokir demi keamanan."); return; }
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const updated = { ...chats, [chatAd.id]: [...(chats[chatAd.id] || []), { sender: "buyer" as const, text: content, time }] };
    setChats(updated); setChatInput("");
    try { localStorage.setItem("batamgo_chats_v1", JSON.stringify(updated)); } catch {}
  };
  const ORDERED_CATS: { id: Category; label: string }[] = [
    { id: "properti", label: "Properti" },
    { id: "otomotif", label: "Otomotif" },
    { id: "elektronik", label: "Elektronik" },
    { id: "perkakas", label: "Perkakas" },
    { id: "lainnya", label: "Lainnya" },
    { id: "semua", label: "Semua" },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md bg-[#F3F6FA] min-h-screen flex flex-col shadow-2xl relative pb-24">
        <header className="bg-gradient-to-r from-[#2DD4BF] via-[#3B82F6] to-[#8B5CF6] px-4 pt-3.5 pb-6 rounded-b-[26px] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <img src="/logo-cabuci.png" alt="CABUCI" className="h-11 w-auto object-contain select-none drop-shadow-sm" />
            <div className="flex items-center gap-1.5 text-white text-xs font-bold">
              <span>📍</span>
              <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} className="bg-transparent text-white font-bold text-xs outline-none max-w-[130px] truncate">
                {BATAM_DISTRICTS.map((d) => <option key={d} value={d} className="text-slate-900">{d}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex-1 flex items-center bg-white rounded-full px-4 py-2 shadow-sm">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari di Sini..." className="flex-1 text-xs text-slate-800 placeholder-slate-400 bg-transparent outline-none" />
              {searchQuery ? <button onClick={() => setSearchQuery("")} className="text-slate-400 text-xs font-bold">✕</button> : <span className="text-slate-400 text-sm">🔍</span>}
            </div>
            <button onClick={() => setActiveTab("radar")} className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center text-base">🔔</button>
            <button onClick={() => setOnlyFavorites(!onlyFavorites)} className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center text-base">{onlyFavorites ? "❤️" : "🤍"}</button>
          </div>
        </header>

        <main className="flex-1">
          {activeTab === "home" && (
            <div className="p-3.5 space-y-3.5" onContextMenu={(e) => e.preventDefault()}>
              {ads.filter((a) => a.isPriority).length > 0 && (() => {
                const prios = ads.filter((a) => a.isPriority);
                const spot = prios[spotlightIdx % prios.length];
                return (
                  <div key={spot.id} onClick={() => { setSelectedAd(spot); setActiveImgIdx(0); }} className="bg-gradient-to-r from-[#2DD4BF] via-[#38BDF8] to-[#FB923C] rounded-2xl p-3.5 text-white flex items-center justify-between gap-3 shadow-sm cursor-pointer">
                    <div className="space-y-1 min-w-0 flex-1">
                      <span className="inline-block bg-amber-300 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full">⚡ SOROTAN BATAM</span>
                      <div className="font-black text-sm leading-tight truncate">{spot.title}</div>
                      <div className="text-xs font-extrabold text-white/95">{fmtRp(spot.price)} · {spot.district}</div>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-white/90 p-1 shrink-0 flex items-center justify-center overflow-hidden shadow">
                      {spot.image.startsWith("/") ? <img src={spot.image} alt={spot.title} className="w-full h-full object-cover rounded-xl" /> : <Category3DIcon category={spot.category} />}
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white rounded-3xl p-4 shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
                <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                  {ORDERED_CATS.map((c) => (
                    <button key={c.id} onClick={() => setSelectedCategory(c.id)} className={`flex flex-col items-center gap-1 py-1 rounded-2xl transition ${selectedCategory === c.id ? "bg-blue-50/80 scale-105" : ""}`}>
                      <Category3DIcon category={c.id} />
                      <span className={`text-xs font-semibold ${selectedCategory === c.id ? "text-blue-600 font-extrabold" : "text-slate-800"}`}>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {filteredAds.map((ad) => (
                  <div key={ad.id} onClick={() => { setSelectedAd(ad); setActiveImgIdx(0); }} className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 cursor-pointer space-y-2">
                    <div className="relative h-28 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                      {ad.image.startsWith("/") ? <img src={ad.image} alt={ad.title} className="w-full h-full object-cover" /> : <Category3DIcon category={ad.category} />}
                      <button onClick={(e) => toggleFavorite(ad.id, e)} className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center text-xs shadow-sm">
                        {favorites.includes(ad.id) ? "❤️" : "🤍"}
                      </button>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 truncate">{ad.title}</p>
                      <p className="font-black text-sm text-slate-950">{fmtRp(ad.price)}</p>
                      <p className="text-[10px] text-slate-400">{ad.district} · {ad.distanceKm} km</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {activeTab === "radar" && (
            <div className="p-4 space-y-3">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                <h2 className="font-extrabold text-sm">🧭 Cabuci Radar (Smart Wanted)</h2>
                <input type="text" value={radarKeyword} onChange={(e) => setRadarKeyword(e.target.value)} placeholder="Barang dicari (misal: Honda Vario / Kost)" className="w-full border rounded-xl p-2.5 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={radarDistrict} onChange={(e) => setRadarDistrict(e.target.value)} className="border rounded-xl p-2 text-xs bg-white">{BATAM_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                  <input type="text" value={radarBudget} onChange={(e) => setRadarBudget(e.target.value)} placeholder="Budget Maks (Rp)" className="border rounded-xl p-2 text-xs" />
                </div>
                <button onClick={() => { if (!radarKeyword.trim()) return; setRadars([{ id: Date.now().toString(), keyword: radarKeyword.trim(), category: "semua", district: radarDistrict, maxBudget: Number(radarBudget.replace(/\D/g, "") || "0") }, ...radars]); setRadarKeyword(""); setRadarBudget(""); }} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">Aktifkan Radar</button>
              </div>
              {radars.map((r) => (
                <div key={r.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 flex justify-between items-center text-xs">
                  <div><div className="font-bold">{r.keyword}</div><div className="text-[11px] text-slate-500">{r.district}</div></div>
                  <button onClick={() => { setSearchQuery(r.keyword); setActiveTab("home"); }} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold">Cari</button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "sell" && (
            <div className="p-4">
              {verifyStatus !== "Verified" ? (
                <div className="bg-white p-4 rounded-2xl border space-y-3 text-xs">
                  <h2 className="font-extrabold text-sm">🛡️ Verifikasi Penjual CABUCI</h2>
                  {verifyStatus === "Pending" ? (
                    <button type="button" onClick={() => setVerifyStatus("Verified")} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold">✔️ Simulasi Approval Tim Verifikasi CABUCI</button>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex gap-2">
                        <input type="text" value={regContact} onChange={(e) => setRegContact(e.target.value)} placeholder="0812xxxxxxxx" className="flex-1 border rounded-xl p-2.5" />
                        <button type="button" onClick={() => { setOtpSent(true); alert("OTP uji coba: 884210"); }} className="px-3 rounded-xl bg-blue-600 text-white font-bold">Kirim OTP</button>
                      </div>
                      {otpSent && (
                        <>
                          <input type="text" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} placeholder="Masukkan OTP (884210)" className="w-full border rounded-xl p-2.5" />
                          <label className="flex items-center gap-2"><input type="checkbox" checked={pdpConsent} onChange={(e) => setPdpConsent(e.target.checked)} /><span>Setuju pemrosesan data sesuai UU PDP CABUCI</span></label>
                          <button type="button" onClick={() => { if (otpInput === "884210" && pdpConsent) setVerifyStatus("Pending"); else alert("Isi OTP 884210 & centang persetujuan."); }} className="w-full py-2.5 rounded-xl bg-[#FF5722] text-white font-bold">Ajukan Verifikasi</button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={publishAd} className="bg-white p-4 rounded-2xl border space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <h2 className="font-extrabold text-sm">📸 Pasang Iklan CABUCI</h2>
                    <button type="button" disabled={aiGenerating} onClick={async () => { setAiGenerating(true); try { const r = await fetch("/api/snap-sell", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: newTitle, hint: newTitle, existingListings: ads }) }); const d = await r.json(); if (r.ok && d.draft) { setNewCategory(d.draft.category); setNewTitle(d.draft.title); setNewDesc(d.draft.description); setAiPriceNote(d.priceEstimate?.message || ""); setAiConfirmed(false); } } finally { setAiGenerating(false); } }} className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px]">✨ Snap & Sell AI</button>
                  </div>
                  {aiPriceNote && <div className="p-2 rounded-lg bg-purple-50 text-purple-900 text-[11px]">{aiPriceNote}</div>}
                  {!aiConfirmed && <label className="flex items-center gap-2 text-[11px] font-bold text-purple-900"><input type="checkbox" checked={aiConfirmed} onChange={(e) => setAiConfirmed(e.target.checked)} /><span>Saya konfirmasi draf AI sesuai kondisi asli barang.</span></label>}
                  <input type="file" accept="image/*" multiple onChange={handleFiles} className="w-full border rounded-xl p-2" />
                  <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Judul Iklan" className="w-full border rounded-xl p-2.5" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Harga (Rp)" className="border rounded-xl p-2.5" />
                    <select value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} className="border rounded-xl p-2.5 bg-white">{BATAM_DISTRICTS.filter((d) => d !== "Semua Batam").map((d) => <option key={d} value={d}>{d}</option>)}</select>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={async () => { const r = await fetch(`/api/ownership?category=${newCategory}`); const d = await r.json(); setChallengeCode(d.challengeCode); setChallengeExpiresAt(d.expiresAt); alert(`Kode Live: ${d.challengeCode}`); }} className="px-3 py-2 rounded-xl bg-blue-600 text-white font-bold">Buat Kode Live</button>
                    <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.item(0); if (!f) return; const rd = new FileReader(); rd.onload = () => setLiveCapturePreview(String(rd.result || "")); rd.readAsDataURL(f); }} className="flex-1 text-[10px]" />
                  </div>
                  <input type="text" required value={ownershipProof} onChange={(e) => setOwnershipProof(e.target.value)} placeholder="Bukti Penguasaan (STNK/SHM/Nota) *" className="w-full border rounded-xl p-2.5" />
                  <textarea rows={2} required value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Deskripsi lengkap..." className="w-full border rounded-xl p-2.5" />
                  <label className="flex items-center gap-2"><input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} /><span>Setuju Syarat & Ketentuan CABUCI</span></label>
                  <button type="submit" className="w-full py-3 rounded-xl bg-[#FF5722] text-white font-bold">Tayangkan Iklan</button>
                </form>
              )}
            </div>
          )}

          {activeTab === "chat" && (
            <div className="p-4 space-y-2.5">
              <h2 className="font-extrabold text-sm">💬 Pesan & Negosiasi</h2>
              {Object.entries(chats).map(([id, msgs]) => {
                const ad = ads.find((a) => a.id === id);
                if (!ad) return null;
                return <div key={id} onClick={() => setChatAd(ad)} className="bg-white p-3 rounded-2xl border flex justify-between items-center text-xs cursor-pointer"><span className="font-bold truncate">{ad.title}</span><span className="text-blue-600 font-bold">{msgs.length} pesan</span></div>;
              })}
            </div>
          )}

          {activeTab === "account" && (
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-white p-4 rounded-2xl border flex justify-between items-center">
                <div><div className="font-extrabold text-sm">Profil Pengguna CABUCI</div><div className="text-slate-500">Status Verifikasi: <b>{verifyStatus}</b></div></div>
                <button onClick={() => setShowLegal(true)} className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold">⚖️ Pusat Bantuan</button>
              </div>
            </div>
          )}
        </main>
        </nav>

        {selectedAd && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-4 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500">{selectedAd.district} · {selectedAd.distanceKm} km</span>
                <button onClick={() => setSelectedAd(null)} className="w-8 h-8 rounded-full bg-slate-100 font-bold">✕</button>
              </div>
              <div className="h-44 rounded-2xl bg-slate-100 flex items-center justify-center overflow-hidden">
                {selectedAd.image.startsWith("/") ? <img src={selectedAd.image} alt={selectedAd.title} className="w-full h-full object-cover" /> : <Category3DIcon category={selectedAd.category} />}
              </div>
              <div className="font-black text-xl text-[#FF5722]">{fmtRp(selectedAd.price)}</div>
              <h2 className="font-extrabold text-base">{selectedAd.title}</h2>
              <p className="text-xs text-slate-600">{selectedAd.description}</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { setChatAd(selectedAd); setSelectedAd(null); }} className="py-3 rounded-xl bg-blue-600 text-white font-bold text-xs">💬 Chat &amp; Tawar</button>
                <a href={`https://wa.me{selectedAd.whatsapp}`} target="_blank" rel="noreferrer" className="py-3 rounded-xl bg-[#25D366] text-white font-bold text-xs text-center">📱 WhatsApp</a>
              </div>
              <button onClick={() => { setReportModal(selectedAd); setSelectedAd(null); }} className="w-full py-1.5 text-[11px] font-bold text-red-600">🚩 Laporkan Iklan</button>
            </div>
          </div>
        )}

        {chatAd && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-4 space-y-2.5">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-bold text-xs truncate">💬 {chatAd.title}</span>
                <button onClick={() => setChatAd(null)} className="font-bold">✕</button>
              </div>
              <div className="h-36 overflow-y-auto space-y-2 bg-slate-50 p-3 rounded-xl">
                {(chats[chatAd.id] || []).map((m, i) => (
                  <div key={i} className="bg-blue-600 text-white text-xs p-2 rounded-xl ml-auto max-w-[80%]">{m.text}</div>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input type="text" value={offerInput} onChange={(e) => setOfferInput(e.target.value)} placeholder="Nominal tawar (Rp)" className="flex-1 border rounded-xl px-3 py-1.5 text-xs" />
                <button onClick={() => { const p = Number(offerInput.replace(/\D/g, "") || "0"); if (p >= 1000) { sendMsg(`💰 Penawaran: ${fmtRp(p)}`); setOfferInput(""); } }} className="px-3 py-1.5 rounded-xl bg-[#FF5722] text-white font-bold text-xs">Make Offer</button>
              </div>
              <div className="flex gap-1.5">
                <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tulis pesan..." className="flex-1 border rounded-xl px-3 py-2 text-xs" />
                <button onClick={() => sendMsg()} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs">Kirim</button>
              </div>
            </div>
          </div>
        )}

        {reportModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-4 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold">🚩 Laporkan Iklan</h3>
                <button onClick={() => setReportModal(null)}>✕</button>
              </div>
              <button onClick={() => { alert("Laporan diterima Tim Keamanan CABUCI."); setReportModal(null); }} className="w-full py-2.5 rounded-xl bg-red-600 text-white font-bold">Kirim Laporan</button>
            </div>
          </div>
        )}

        {showLegal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
            <div className="bg-white w-full max-w-md rounded-t-3xl p-4 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold">⚖️ Pusat Bantuan CABUCI</h3>
                <button onClick={() => setShowLegal(false)}>✕</button>
              </div>
              <p className="text-slate-600">CABUCI adalah direktori iklan baris Kota Batam (non-transaksional).</p>
              <button onClick={() => setShowLegal(false)} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold">Mengerti</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
       
