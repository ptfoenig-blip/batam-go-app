"use client";

import React, { useState, useEffect, useMemo } from "react";
import { INITIAL_ADS, BATAM_DISTRICTS, AdItem, Category } from "./data";
import { searchHyperlocalBatam } from "./hyperlocal";
import { Category3DIcon } from "./CategoryIcons";

type TabType = "home" | "radar" | "sell" | "chat" | "account";
type ChatMsg = { sender: "buyer" | "seller"; text: string; time: string };
type RadarItem = { id: string; keyword: string; district: string };

const BANNED = ["judi", "slot", "gacor", "narkoba", "sabu", "senpi", "bodong"];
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

  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [chatAd, setChatAd] = useState<AdItem | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [offerInput, setOfferInput] = useState("");

  const [radars, setRadars] = useState<RadarItem[]>([
    { id: "r1", keyword: "Kost AC Batam Center", district: "Batam Center" },
  ]);
  const [radarKeyword, setRadarKeyword] = useState("");
  const [radarDistrict, setRadarDistrict] = useState("Semua Batam");

  const [verifyStatus, setVerifyStatus] = useState<"Unverified" | "Pending" | "Verified">("Unverified");
  const [regContact, setRegContact] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [pdpConsent, setPdpConsent] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState<Exclude<Category, "semua">>("properti");
  const [newDistrict, setNewDistrict] = useState("Batam Center");
  const [newDesc, setNewDesc] = useState("");
  const [ownershipProof, setOwnershipProof] = useState("");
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
    () => searchHyperlocalBatam({
      ads,
      query: searchQuery,
      district: selectedDistrict,
      radiusKm: 0,
      category: selectedCategory,
      condition: "semua",
      maxPrice: 0,
      sortBy: "nearest",
      onlyFavorites,
      favorites,
    }),
    [ads, searchQuery, selectedDistrict, selectedCategory, onlyFavorites, favorites]
  );

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files).slice(0, 4 - previews.length) : [];
    for (const f of files) setPreviews((p) => [...p, URL.createObjectURL(f)].slice(0, 4));
  };

  const publishAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyStatus !== "Verified") { alert("Verifikasi identitas dulu."); return; }
    if (!agreedTerms || !aiConfirmed) { alert("Centang S&K dan konfirmasi AI."); return; }
    if (BANNED.some((w) => `${newTitle} ${newDesc}`.toLowerCase().includes(w))) { alert("Konten terlarang."); return; }
    const price = Number(newPrice.replace(/\D/g, "") || "0");
    if (!newTitle.trim() || price < 1000 || !ownershipProof.trim()) { alert("Lengkapi judul, harga, bukti."); return; }

    const ownRes = await fetch("/api/ownership", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: newCategory, challengeCode, challengeExpiresAt, liveCaptureData: liveCapturePreview, ownershipDocText: ownershipProof }),
    });
    if (!ownRes.ok) { const d = await ownRes.json(); alert(d.error || "Gagal verifikasi objek."); return; }

    const dnaRes = await fetch("/api/object-dna", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "create", title: newTitle, description: newDesc, category: newCategory, imageData: previews.at(0) || "/kost.jpg", existingListings: ads }),
    });
    const dnaData = await dnaRes.json();
    if (!dnaRes.ok || dnaData.decision === "DUPLICATE_HOLD") { alert(dnaData.aiAdvisory || "Duplikasi Object DNA."); return; }

    const imgs = previews.length ? previews : ["/kost.jpg"];
    const item: AdItem = {
      id: Date.now().toString(),
      title: newTitle.trim().slice(0, 70),
      price,
      category: newCategory,
      district: newDistrict,
      distanceKm: 0.8,
      sellerName: "Warga Batam",
      isVerified: true,
      whatsapp: regContact ? `62${regContact.replace(/\D/g, "").replace(/^0/, "")}` : "6281270009999",
      description: newDesc.trim(),
      image: imgs.at(0) || "/kost.jpg",
      images: imgs,
      moderationStatus: "approved",
      availability: "Available",
      objectChecked: true,
      ownershipDocsReviewed: true,
    };
    const next = [item, ...ads];
    setAds(next);
    try { localStorage.setItem("batamgo_ads_v3", JSON.stringify(next)); } catch {}
    setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); setPreviews([]); setAgreedTerms(false); setActiveTab("home");
  };

  const sendMsg = (txt?: string) => {
    const content = (txt ?? chatInput).trim();
    if (!content || !chatAd) return;
    if (/(https?:\/\/|www\.|bit\.ly|t\.me\/)/i.test(content)) { alert("Tautan luar diblokir."); return; }
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const updated = { ...chats, [chatAd.id]: [...(chats[chatAd.id] || []), { sender: "buyer" as const, text: content, time }] };
    setChats(updated);
    setChatInput("");
    try { localStorage.setItem("batamgo_chats_v1", JSON.stringify(updated)); } catch {}
  };

  const CATS: { id: Category; label: string }[] = [
    { id: "properti", label: "Properti" },
    { id: "otomotif", label: "Otomotif" },
    { id: "elektronik", label: "Elektronik" },
    { id: "perkakas", label: "Perkakas" },
    { id: "lainnya", label: "Lainnya" },
    { id: "semua", label: "Semua" },
  ];

  const prios = ads.filter((a) => a.isPriority);
  const spot = prios.length > 0 ? prios[spotlightIdx % prios.length] : null;

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md bg-[#F3F6FA] min-h-screen flex flex-col shadow-2xl relative pb-24">
        <header className="bg-gradient-to-r from-[#2DD4BF] via-[#3B82F6] to-[#8B5CF6] px-4 pt-3.5 pb-6 rounded-b-[26px] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <img src="/logo-cabuci.png" alt="CABUCI" className="h-11 w-auto object-contain select-none" />
            <div className="flex items-center gap-1.5 text-white text-xs font-bold">
              <span>📍</span>
              <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} className="bg-transparent text-white font-bold text-xs outline-none max-w-[130px] truncate">
                {BATAM_DISTRICTS.map((d) => <option key={d} value={d} className="text-slate-900">{d}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex-1 flex items-center bg-white rounded-full px-4 py-2 shadow-sm">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari di Sini..." className="flex-1 text-xs text-slate-800 bg-transparent outline-none" />
              {searchQuery ? <button onClick={() => setSearchQuery("")} className="text-slate-400 text-xs font-bold">✕</button> : <span className="text-slate-400 text-sm">🔍</span>}
            </div>
            <button onClick={() => setActiveTab("radar")} className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center text-base">🔔</button>
            <button onClick={() => setOnlyFavorites(!onlyFavorites)} className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center text-base">{onlyFavorites ? "❤️" : "🤍"}</button>
          </div>
        </header>

        <main className="flex-1">
          {activeTab === "home" && (
            <div className="p-3.5 space-y-3.5" onContextMenu={(e) => e.preventDefault()}>
              {spot && (
                <div onClick={() => setSelectedAd(spot)} className="bg-gradient-to-r from-[#2DD4BF] via-[#38BDF8] to-[#FB923C] rounded-2xl p-3.5 text-white flex items-center justify-between gap-3 shadow-sm cursor-pointer">
                  <div className="space-y-1 min-w-0 flex-1">
                    <span className="inline-block bg-amber-300 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full">⚡ SOROTAN BATAM</span>
                    <div className="font-black text-sm leading-tight truncate">{spot.title}</div>
                    <div className="text-xs font-extrabold">{fmtRp(spot.price)} · {spot.district}</div>
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white/90 p-1 shrink-0 flex items-center justify-center overflow-hidden shadow">
                    {spot.image.startsWith("/") ? <img src={spot.image} alt={spot.title} className="w-full h-full object-cover rounded-xl" /> : <Category3DIcon category={spot.category} />}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl p-4 shadow-sm">
                <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                  {CATS.map((c) => (
                    <button key={c.id} onClick={() => setSelectedCategory(c.id)} className={`flex flex-col items-center gap-1 py-1 rounded-2xl transition ${selectedCategory === c.id ? "bg-blue-50 scale-105" : ""}`}>
                      <Category3DIcon category={c.id} />
                      <span className={`text-xs font-semibold ${selectedCategory === c.id ? "text-blue-600 font-extrabold" : "text-slate-800"}`}>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {filteredAds.map((ad) => (
                  <div key={ad.id} onClick={() => setSelectedAd(ad)} className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 cursor-pointer space-y-2">
                    <div className="relative h-28 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                      {ad.image.startsWith("/") ? <img src={ad.image} alt={ad.title} className="w-full h-full object-cover" /> : <Category3DIcon category={ad.category} />}
                      <button onClick={(e) => toggleFavorite(ad.id, e)} className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center text-xs shadow-sm">{favorites.includes(ad.id) ? "❤️" : "🤍"}</button>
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
              <div className="bg-white p-4 rounded-2xl border space-y-2.5">
                <h2 className="font-extrabold text-sm">🧭 Cabuci Radar</h2>
                <input type="text" value={radarKeyword} onChange={(e) => setRadarKeyword(e.target.value)} placeholder="Barang dicari..." className="w-full border rounded-xl p-2.5 text-xs" />
                <select value={radarDistrict} onChange={(e) => setRadarDistrict(e.target.value)} className="w-full border rounded-xl p-2 text-xs bg-white">{BATAM_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                <button onClick={() => { if (!radarKeyword.trim()) return; setRadars([{ id: Date.now().toString(), keyword: radarKeyword.trim(), district: radarDistrict }, ...radars]); setRadarKeyword(""); }} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">Aktifkan Radar</button>
              </div>
              {radars.map((r) => (
                <div key={r.id} className="bg-white p-3.5 rounded-2xl border flex justify-between items-center text-xs">
                  <div><div className="font-bold">{r.keyword}</div><div className="text-[11px] text-slate-500">{r.district}</div></div>
                  <button onClick={() => { setSearchQuery(r.keyword); setActiveTab("home"); }} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold">Cari</button>
                </div>
              ))}
            </div>
          )}

