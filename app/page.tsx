"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import Image from "next/image";
import { INITIAL_ADS, BATAM_DISTRICTS } from "./data";
import type { AdItem, Category } from "./data";
import { searchHyperlocalBatam } from "./hyperlocal";

type TabType = "home" | "radar" | "sell" | "chat" | "account";
type ChatMsg = { sender: "buyer" | "seller"; text: string; time: string };
type RadarItem = { id: string; keyword: string; district: string };
type Verification = { status: "Unverified" | "Pending" | "Verified" };
type Challenge = { challengeCode: string; challengeExpiresAt: number };
type ApiResult = Record<string, unknown>;

const BANNED = /\b(judi|slot|gacor|narkoba|sabu|senpi|bodong)\b/i;
const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
const CATS: { id: Category; label: string; icon: string }[] = [
  { id: "properti", label: "Properti", icon: "🏠" },
  { id: "otomotif", label: "Otomotif", icon: "🚗" },
  { id: "elektronik", label: "Elektronik", icon: "📱" },
  { id: "perkakas", label: "Perkakas", icon: "🛠️" },
  { id: "lainnya", label: "Lainnya", icon: "📦" },
  { id: "semua", label: "Semua", icon: "▦" },
];
const TABS: { id: TabType; label: string; icon: string }[] = [
  { id: "home", label: "Beranda", icon: "⌂" },
  { id: "radar", label: "Radar", icon: "◎" },
  { id: "sell", label: "Jual", icon: "+" },
  { id: "chat", label: "Chat", icon: "▤" },
  { id: "account", label: "Akun", icon: "◉" },
];
const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500";
const primary = "w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50";
const panel = "rounded-2xl bg-white p-4 shadow-sm space-y-3";
const emptyFav: string[] = [];
const emptyRadars: RadarItem[] = [];
const LOCAL_EVENT = "cabuci-local-update";

function subscribeLocal(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}
function useLocalData<T>(key: string, fallback: T, validate: (value: unknown) => value is T) {
  const raw = useSyncExternalStore(subscribeLocal, () => {
    try { return localStorage.getItem(key); } catch { return null; }
  }, () => null);
  const value = useMemo(() => {
    if (!raw) return fallback;
    try { const parsed: unknown = JSON.parse(raw); return validate(parsed) ? parsed : fallback; }
    catch { return fallback; }
  }, [raw, fallback, validate]);
  function save(next: T) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(LOCAL_EVENT));
    } catch { throw new Error("Penyimpanan lokal tidak tersedia atau penuh."); }
  }
  return [value, save] as const;
}
const isFavorites = (value: unknown): value is string[] => Array.isArray(value) && value.every((v: unknown) => typeof v === "string");
const isRecord = (value: unknown): value is ApiResult => typeof value === "object" && value !== null && !Array.isArray(value);
const isRadars = (value: unknown): value is RadarItem[] => Array.isArray(value) && value.every((v: unknown) => isRecord(v) && typeof v.id === "string" && typeof v.keyword === "string" && typeof v.district === "string");
const errorText = (error: unknown) => error instanceof Error ? error.message : "Terjadi kesalahan. Coba kembali.";
const uid = () => typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

async function api(path: string, body?: Record<string, unknown>, signal?: AbortSignal): Promise<ApiResult> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin", cache: "no-store", signal,
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok || !isRecord(data)) {
    throw new Error(isRecord(data) && typeof data.error === "string" ? data.error : `Layanan ${path} belum tersedia atau gagal (HTTP ${response.status}).`);
  }
  return data;
}
function verificationFrom(data: ApiResult): Verification {
  if (data.status === "Verified" || data.status === "Pending" || data.status === "Unverified") return { status: data.status };
  throw new Error("Respons status verifikasi tidak valid.");
}
function isListing(value: unknown): value is AdItem {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.title === "string" &&
    typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0 &&
    CATS.some((c) => c.id === value.category && c.id !== "semua") &&
    typeof value.district === "string" && typeof value.description === "string" &&
    typeof value.sellerName === "string" && typeof value.image === "string" &&
    typeof value.distanceKm === "number" && Number.isFinite(value.distanceKm) && typeof value.isVerified === "boolean" &&
    (value.images === undefined || (Array.isArray(value.images) && value.images.every((src: unknown) => typeof src === "string")));
}
function isChat(value: unknown): value is ChatMsg {
  return isRecord(value) && (value.sender === "buyer" || value.sender === "seller") && typeof value.text === "string" && typeof value.time === "string";
}
function readChat(data: ApiResult): ChatMsg[] {
  if (!Array.isArray(data.messages) || !data.messages.every(isChat)) throw new Error("Respons chat tidak valid.");
  return data.messages;
}
async function imageData(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Gunakan JPG, PNG atau WebP maksimal 10 MB per foto.");
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Foto tidak dapat dibaca.");
    const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Pemrosesan foto tidak tersedia.");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.72);
    if (result.length > 650000) throw new Error("Foto masih terlalu besar. Pilih foto dengan resolusi lebih kecil.");
    return result;
  } finally { URL.revokeObjectURL(url); }
}
function Photo({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const safe = /^(\/[^/]|https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(src);
  if (!src || !safe || broken) return <div className={`flex items-center justify-center bg-slate-200 text-2xl text-slate-500 ${className ?? ""}`} aria-label={alt}>▧</div>;
  return <Image unoptimized src={src} alt={alt} width={500} height={400} className={className} onError={() => setBroken(true)} />;
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl">
      <div className="flex items-center justify-between"><h2 className="font-extrabold">{title}</h2><button type="button" aria-label="Tutup" onClick={onClose} className={secondary}>✕</button></div>
      {children}
    </section>
  </div>;
}

export default function CabuciApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [ads, setAds] = useState<AdItem[]>(INITIAL_ADS);
  const [catalogNote, setCatalogNote] = useState("Memuat katalog server…");
  const [favorites, saveFavorites] = useLocalData("batamgo_fav_v1", emptyFav, isFavorites);
  const [radars, saveRadars] = useLocalData("cabuci_radars_v1", emptyRadars, isRadars);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<Category>("semua");
  const [selectedDistrict, setSelectedDistrict] = useState("Semua Batam");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAd, setSelectedAd] = useState<AdItem | null>(null);
  const [chatAd, setChatAd] = useState<AdItem | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [offerInput, setOfferInput] = useState("");
  const [radarKeyword, setRadarKeyword] = useState("");
  const [radarDistrict, setRadarDistrict] = useState("Semua Batam");
  const [verifyStatus, setVerifyStatus] = useState<Verification["status"]>("Unverified");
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
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [liveCapturePreview, setLiveCapturePreview] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [aiConfirmed, setAiConfirmed] = useState(false);
  const [aiPriceNote, setAiPriceNote] = useState("");
  const [reportModal, setReportModal] = useState<AdItem | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [showLegal, setShowLegal] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const chatId = chatAd?.id;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void api("/api/listings", undefined, signal).then((data) => {
      if (signal.aborted) return;
      if (!Array.isArray(data.listings) || !data.listings.every(isListing)) throw new Error("Format katalog tidak valid.");
      setAds(data.listings); setCatalogNote("");
    }).catch(() => { if (!signal.aborted) setCatalogNote("Katalog contoh / data awal — server katalog belum terhubung."); });
    void api("/api/verification", undefined, signal).then((data) => {
      if (!signal.aborted) setVerifyStatus(verificationFrom(data).status);
    }).catch(() => { if (!signal.aborted) setVerifyStatus("Unverified"); });
    const timer = window.setInterval(() => setSpotlightIdx((i) => (i + 1) % 1000000), 4000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (!chatId || activeTab !== "chat") return;
    const controller = new AbortController();
    void api(`/api/chat?adId=${encodeURIComponent(chatId)}`, undefined, controller.signal).then((data) => {
      if (!controller.signal.aborted) setMessages(readChat(data));
    }).catch((error: unknown) => { if (!controller.signal.aborted) setNotice({ text: errorText(error), error: true }); });
    return () => controller.abort();
  }, [chatId, activeTab]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") { setSelectedAd(null); setReportModal(null); setShowLegal(false); } };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const filteredAds = useMemo(() => searchHyperlocalBatam({ ads, query: searchQuery, district: selectedDistrict, radiusKm: 0, category: selectedCategory, condition: "semua", maxPrice: 0, sortBy: "nearest", onlyFavorites, favorites }), [ads, searchQuery, selectedDistrict, selectedCategory, onlyFavorites, favorites]);
  const prios = ads.filter((a) => a.isPriority);
  const spot = prios.length ? prios[spotlightIdx % prios.length] : null;
  const tell = (text: string, error = false) => setNotice({ text, error });
  async function run(name: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(name); setNotice(null);
    try { await action(); } catch (error) { tell(errorText(error), true); } finally { setBusy(null); }
  }
  function changeTab(tab: TabType) { if (busy) return; setActiveTab(tab); setSelectedAd(null); setNotice(null); }
  function toggleFavorite(id: string) {
    try { saveFavorites(favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]); }
    catch (error) { tell(errorText(error), true); }
  }
  function openChat(ad: AdItem) { setMessages([]); setChatAd(ad); setSelectedAd(null); setChatInput(""); setOfferInput(""); changeTab("chat"); }
  function addRadar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const keyword = radarKeyword.trim();
    if (!keyword) return;
    if (radars.some((r) => r.keyword.toLowerCase() === keyword.toLowerCase() && r.district === radarDistrict)) { tell("Radar ini sudah ada.", true); return; }
    try { saveRadars([...radars, { id: uid(), keyword, district: radarDistrict }]); setRadarKeyword(""); }
    catch (error) { tell(errorText(error), true); }
  }
  function applyRadar(r: RadarItem) { setSearchQuery(r.keyword); setSelectedDistrict(r.district); setSelectedCategory("semua"); setOnlyFavorites(false); changeTab("home"); }
  function removeRadar(id: string) { try { saveRadars(radars.filter((r) => r.id !== id)); } catch (error) { tell(errorText(error), true); } }
  function sendOtp() {
    void run("otp", async () => {
      if (!pdpConsent || !regContact.trim()) throw new Error("Isi kontak dan setujui pemrosesan data.");
      const result = await api("/api/verification", { action: "send_otp", contact: regContact.trim(), pdpConsent });
      if (result.otpSent !== true) throw new Error("Server belum mengonfirmasi pengiriman OTP.");
      setOtpSent(true); tell("OTP dikirim oleh server.");
    });
  }
  function verifyOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run("verify", async () => {
      if (!otpSent || !/^\d{4,8}$/.test(otpInput)) throw new Error("Masukkan kode OTP yang valid.");
      const result = await api("/api/verification", { action: "verify_otp", contact: regContact.trim(), otp: otpInput, pdpConsent });
      const status = verificationFrom(result).status; setVerifyStatus(status); setOtpInput(""); setOtpSent(false);
      tell(status === "Verified" ? "Identitas telah diverifikasi server." : "OTP diproses. Status identitas: " + status);
    });
  }
  function refreshVerification() { void run("verify", async () => { const status = verificationFrom(await api("/api/verification")).status; setVerifyStatus(status); tell("Status identitas: " + status); }); }
  function requestChallenge() {
    void run("challenge", async () => {
      const result = await api("/api/ownership", { action: "challenge", category: newCategory });
      if (typeof result.challengeCode !== "string" || !result.challengeCode || typeof result.challengeExpiresAt !== "number" || !Number.isFinite(result.challengeExpiresAt) || result.challengeExpiresAt <= Date.now()) throw new Error("Challenge server tidak valid atau kedaluwarsa.");
      setChallenge({ challengeCode: result.challengeCode, challengeExpiresAt: result.challengeExpiresAt }); setLiveCapturePreview("");
    });
  }
  function handleFiles(e: ChangeEvent<HTMLInputElement>, live = false) {
    const files = Array.from(e.target.files ?? []); e.target.value = "";
    if (!files.length) return;
    void run("images", async () => {
      if (live) { setLiveCapturePreview(await imageData(files[0])); return; }
      const images = await Promise.all(files.slice(0, Math.max(0, 4 - previews.length)).map(imageData));
      setPreviews((current) => [...current, ...images].slice(0, 4));
    });
  }
  function generateDraft() {
    void run("ai", async () => {
      if (!newTitle.trim()) throw new Error("Isi judul sebelum membuat draf.");
      const result = await api("/api/ai-draft", { title: newTitle, description: newDesc, category: newCategory, district: newDistrict });
      if (typeof result.description !== "string") throw new Error("Respons AI tidak valid.");
      setNewDesc(result.description.slice(0, 2000)); setAiPriceNote(typeof result.priceNote === "string" ? result.priceNote : ""); setAiConfirmed(false);
      tell("Draf AI tersedia. Periksa dan konfirmasi sebelum terbit.");
    });
  }
  function publishAd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run("publish", async () => {
      if (verifyStatus !== "Verified") throw new Error("Identitas wajib diverifikasi terlebih dahulu.");
      if (!agreedTerms || !aiConfirmed) throw new Error("Konfirmasi isi iklan dan setujui S&K.");
      if (BANNED.test(`${newTitle} ${newDesc}`)) throw new Error("Konten terlarang.");
      const price = Number(newPrice.replace(/\D/g, ""));
      if (!newTitle.trim() || !newDesc.trim() || !Number.isSafeInteger(price) || price < 1000 || !ownershipProof.trim() || !previews.length || !liveCapturePreview) throw new Error("Lengkapi judul, deskripsi, harga, foto dan bukti penguasaan.");
      if (!challenge || challenge.challengeExpiresAt <= Date.now()) throw new Error("Minta challenge baru dan ambil foto bukti.");
      // Server must bind challenge, ownership and Object DNA to the authenticated account.
      const own = await api("/api/ownership", { category: newCategory, ...challenge, liveCaptureData: liveCapturePreview, ownershipDocText: ownershipProof });
      if (own.verified !== true || typeof own.ownershipToken !== "string" || !own.ownershipToken) throw new Error("Bukti penguasaan belum disetujui server.");
      const dna = await api("/api/object-dna", { mode: "create", title: newTitle.trim(), description: newDesc.trim(), category: newCategory, imageData: previews[0], ownershipToken: own.ownershipToken });
      if (dna.decision === "DUPLICATE_HOLD") throw new Error(typeof dna.aiAdvisory === "string" ? dna.aiAdvisory : "Objek terindikasi duplikat.");
      if (dna.decision !== "CLEAR" || typeof dna.dnaToken !== "string" || !dna.dnaToken) throw new Error("Pemeriksaan Object DNA belum disetujui server.");
      // Only the server may create/approve a listing; it must recheck all tokens atomically.
      const result = await api("/api/listings", { action: "create", title: newTitle.trim().slice(0, 70), price, category: newCategory, district: newDistrict, description: newDesc.trim(), images: previews, ownershipToken: own.ownershipToken, dnaToken: dna.dnaToken, agreedTerms });
      if (result.status !== "approved" && result.status !== "pending") throw new Error("Server belum mengonfirmasi status iklan.");
      if (result.status === "approved") {
        if (!isListing(result.listing)) throw new Error("Respons iklan tidak valid; muat ulang katalog sebelum mencoba lagi.");
        const listing = result.listing; setAds((current) => [listing, ...current.filter((a) => a.id !== listing.id)]);
      }
      setNewTitle(""); setNewPrice(""); setNewDesc(""); setOwnershipProof(""); setPreviews([]); setChallenge(null); setLiveCapturePreview(""); setAgreedTerms(false); setAiConfirmed(false); setAiPriceNote(""); setActiveTab("home");
      tell(result.status === "pending" ? "Iklan diterima server dan menunggu moderasi." : "Iklan diterbitkan oleh server.");
    });
  }
  function sendMsg(text = chatInput) {
    void run("chat", async () => {
      const content = text.trim();
      if (!content || !chatAd) return;
      if (/(https?:\/\/|www\.|bit\.ly|t\.me\/)/i.test(content)) throw new Error("Tautan luar diblokir.");
      const data = await api("/api/chat", { adId: chatAd.id, text: content.slice(0, 2000) });
      setMessages(readChat(data)); setChatInput(""); setOfferInput("");
    });
  }
  function sendReport() {
    void run("report", async () => {
      if (!reportModal || !reportReason.trim()) throw new Error("Isi alasan laporan.");
      const result = await api("/api/reports", { adId: reportModal.id, reason: reportReason.trim() });
      if (result.accepted !== true) throw new Error("Laporan belum diterima server.");
      setReportModal(null); setReportReason(""); tell("Laporan diterima server.");
    });
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md bg-[#F3F6FA] min-h-screen flex flex-col shadow-2xl relative pb-24">
        <header className="bg-gradient-to-r from-[#2DD4BF] via-[#3B82F6] to-[#8B5CF6] px-4 pt-3.5 pb-6 rounded-b-[26px] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Photo src="/logo-cabuci.png" alt="Logo CABUCI" className="h-11 w-11 object-contain rounded-lg" /><span className="font-extrabold text-white tracking-wide">CABUCI</span></div>
            <div className="flex items-center gap-1.5 text-white text-xs font-bold"><span>📍</span><select aria-label="Lokasi" value={selectedDistrict} onChange={(e) => { setSelectedDistrict(e.target.value); changeTab("home"); }} className="bg-transparent text-white font-bold text-xs outline-none max-w-[130px] truncate">{BATAM_DISTRICTS.map((d) => <option key={d} value={d} className="text-slate-900">{d}</option>)}</select></div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex-1 flex items-center bg-white rounded-full px-4 py-2 shadow-sm"><input aria-label="Cari iklan" type="search" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); changeTab("home"); }} placeholder="Cari di Sini..." className="min-w-0 flex-1 text-xs text-slate-800 bg-transparent outline-none" />{searchQuery ? <button type="button" aria-label="Hapus pencarian" onClick={() => setSearchQuery("")} className="text-slate-400 text-xs font-bold">✕</button> : <span>🔍</span>}</div>
            <button type="button" aria-label="Radar" onClick={() => changeTab("radar")} className="w-9 h-9 rounded-full bg-white/20 text-white">🔔</button>
            <button type="button" aria-label="Favorit" aria-pressed={onlyFavorites} onClick={() => { setOnlyFavorites(!onlyFavorites); changeTab("home"); }} className="w-9 h-9 rounded-full bg-white/20 text-white">{onlyFavorites ? "❤️" : "🤍"}</button>
          </div>
        </header>
        <main className="flex-1 space-y-4 p-4">
          {notice && <div role="status" className={`rounded-xl p-3 text-sm ${notice.error ? "bg-red-50 text-red-800" : "bg-blue-50 text-blue-800"}`}><div className="flex justify-between gap-2"><span>{notice.text}</span><button type="button" aria-label="Tutup pemberitahuan" onClick={() => setNotice(null)}>✕</button></div></div>}
          {activeTab === "home" && <>
            {catalogNote && <p className="text-xs text-slate-500">{catalogNote}</p>}
            {spot && !searchQuery && !onlyFavorites && selectedCategory === "semua" && selectedDistrict === "Semua Batam" && <button type="button" onClick={() => setSelectedAd(spot)} className="w-full overflow-hidden rounded-2xl bg-slate-900 text-left text-white"><Photo key={spot.image} src={spot.image} alt={spot.title} className="h-36 w-full object-cover" /><div className="p-3"><p className="text-xs text-amber-300">Spotlight</p><p className="font-bold">{spot.title}</p><p>{fmtRp(spot.price)}</p></div></button>}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{CATS.map((c) => <button type="button" key={c.id} aria-pressed={selectedCategory === c.id} onClick={() => setSelectedCategory(c.id)} className={`rounded-xl p-2 text-center text-xs ${selectedCategory === c.id ? "bg-blue-100 text-blue-800" : "bg-white"}`}><span className="block text-xl">{c.icon}</span>{c.label}</button>)}</div>
            <div className="flex items-center justify-between"><h2 className="font-extrabold">{onlyFavorites ? "Favorit" : "Iklan di Batam"}</h2><span className="text-xs text-slate-500">{filteredAds.length} iklan</span></div>
            {filteredAds.length === 0 ? <p className={panel}>Belum ada iklan yang sesuai.</p> : <div className="grid grid-cols-2 gap-3">{filteredAds.map((ad) => <article key={ad.id} className="overflow-hidden rounded-2xl bg-white shadow-sm"><button type="button" onClick={() => setSelectedAd(ad)} className="block w-full text-left"><Photo key={ad.image} src={ad.image} alt={ad.title} className="h-28 w-full object-cover" /><div className="space-y-1 p-2"><p className="font-extrabold text-blue-700 text-sm">{fmtRp(ad.price)}</p><h3 className="line-clamp-2 text-xs font-semibold">{ad.title}</h3><p className="text-xs text-slate-500">{ad.district}</p>{ad.isVerified && <p className="text-xs text-emerald-700">Penjual terverifikasi</p>}</div></button><button type="button" aria-label={`Favorit ${ad.title}`} aria-pressed={favorites.includes(ad.id)} onClick={() => toggleFavorite(ad.id)} className="w-full border-t border-slate-100 p-2 text-xs">{favorites.includes(ad.id) ? "♥ Tersimpan" : "♡ Simpan"}</button></article>)}</div>}
          </>}
          {activeTab === "radar" && <>
            <form onSubmit={addRadar} className={panel}><h2 className="font-extrabold">Radar pencarian</h2><p className="text-xs text-slate-500">Simpan pencarian favorit pada perangkat ini. Notifikasi otomatis belum terhubung.</p><label className="block text-xs">Kata kunci<input className={field} value={radarKeyword} onChange={(e) => setRadarKeyword(e.target.value)} required maxLength={100} /></label><label className="block text-xs">Lokasi<select className={field} value={radarDistrict} onChange={(e) => setRadarDistrict(e.target.value)}>{BATAM_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label><button className={primary}>Simpan radar</button></form>
            {radars.map((r) => <div key={r.id} className={panel}><p className="font-bold">{r.keyword}</p><p className="text-xs">{r.district}</p><div className="flex gap-2"><button type="button" className={secondary} onClick={() => applyRadar(r)}>Cari sekarang</button><button type="button" className={secondary} onClick={() => removeRadar(r.id)}>Hapus</button></div></div>)}
          </>}
          {activeTab === "sell" && <form onSubmit={publishAd} className={panel}>
            <h2 className="font-extrabold">Pasang iklan</h2>
            {verifyStatus !== "Verified" && <div className="rounded-xl bg-amber-50 p-3 text-sm"><p>Verifikasi identitas wajib sebelum iklan diterbitkan.</p><button type="button" className={secondary} onClick={() => changeTab("account")}>Verifikasi akun</button></div>}
            <fieldset disabled={busy !== null} className="space-y-3">
              <label className="block text-xs">Judul<input required maxLength={70} className={field} value={newTitle} onChange={(e) => { setNewTitle(e.target.value); setAiConfirmed(false); }} /></label>
              <label className="block text-xs">Harga (Rp)<input required inputMode="numeric" pattern="[0-9]+" maxLength={15} className={field} value={newPrice} onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ""))} /></label>
              <label className="block text-xs">Kategori<select className={field} value={newCategory} onChange={(e) => { setNewCategory(e.target.value as Exclude<Category, "semua">); setChallenge(null); setLiveCapturePreview(""); setAiConfirmed(false); }}>{CATS.filter((c) => c.id !== "semua").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
              <label className="block text-xs">Lokasi<select className={field} value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)}>{BATAM_DISTRICTS.filter((d) => d !== "Semua Batam").map((d) => <option key={d}>{d}</option>)}</select></label>
              <label className="block text-xs">Deskripsi<textarea required maxLength={2000} rows={4} className={field} value={newDesc} onChange={(e) => { setNewDesc(e.target.value); setAiConfirmed(false); }} /></label>
              <button type="button" onClick={generateDraft} className={secondary}>Bantu tulis dengan AI</button>{aiPriceNote && <p className="text-xs text-slate-500">{aiPriceNote}</p>}
              <label className="block text-xs">Foto objek (maks. 4)<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={previews.length >= 4} className={field} onChange={(e) => handleFiles(e)} /></label>
              <div className="grid grid-cols-4 gap-2">{previews.map((src, i) => <div key={`${i}-${src.slice(-24)}`}><Photo src={src} alt={`Foto ${i + 1}`} className="h-16 w-full rounded-lg object-cover" /><button type="button" className="text-xs text-red-700" onClick={() => setPreviews((current) => current.filter((_, j) => i !== j))}>Hapus</button></div>)}</div>
              <label className="block text-xs">Bukti penguasaan objek<textarea required maxLength={1500} className={field} value={ownershipProof} onChange={(e) => setOwnershipProof(e.target.value)} placeholder="Jelaskan bukti penguasaan. Jangan masukkan data identitas sensitif yang tidak diminta." /></label>
              <button type="button" className={secondary} disabled={verifyStatus !== "Verified"} onClick={requestChallenge}>Minta kode challenge</button>
              {challenge && <div className="rounded-xl bg-blue-50 p-3 text-xs"><p className="font-bold">Kode: {challenge.challengeCode}</p><p>Berlaku hingga {new Date(challenge.challengeExpiresAt).toLocaleTimeString("id-ID")}. Sertakan kode pada foto objek sesuai petunjuk server.</p><label className="block mt-2">Foto bukti<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className={field} onChange={(e) => handleFiles(e, true)} /></label>{liveCapturePreview && <Photo key={liveCapturePreview} src={liveCapturePreview} alt="Foto bukti" className="h-24 w-full object-contain" />}</div>}
              <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={aiConfirmed} onChange={(e) => setAiConfirmed(e.target.checked)} />Saya telah memeriksa kebenaran isi iklan, termasuk draf AI jika digunakan.</label>
              <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} />Saya menyetujui ketentuan iklan dan kepemilikan objek.</label>
              <button type="button" className="text-xs text-blue-700 underline" onClick={() => setShowLegal(true)}>Baca ketentuan</button>
              <button className={primary} disabled={verifyStatus !== "Verified" || !agreedTerms || !aiConfirmed}>{busy === "publish" ? "Memproses…" : "Ajukan iklan"}</button>
            </fieldset>
          </form>}
          {activeTab === "chat" && <section className={panel}><h2 className="font-extrabold">Chat</h2>{!chatAd ? <p className="text-sm text-slate-500">Pilih iklan dan buka Chat Penjual.</p> : <><p className="text-sm font-bold">{chatAd.title} · {chatAd.sellerName}</p><div className="min-h-28 space-y-2 rounded-xl bg-slate-50 p-3">{messages.length === 0 && <p className="text-xs text-slate-500">Belum ada pesan yang dimuat.</p>}{messages.map((m, i) => <div key={`${m.time}-${i}`} className={`flex ${m.sender === "buyer" ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] break-words rounded-xl p-2 text-sm ${m.sender === "buyer" ? "bg-blue-100" : "bg-white"}`}><p>{m.text}</p><p className="text-xs text-slate-500">{m.time}</p></div></div>)}</div><form onSubmit={(e) => { e.preventDefault(); sendMsg(); }} className="flex gap-2"><input aria-label="Pesan" className={field} value={chatInput} onChange={(e) => setChatInput(e.target.value)} maxLength={2000} placeholder="Tulis pesan…" /><button disabled={busy !== null || !chatInput.trim()} className={secondary}>Kirim</button></form><form onSubmit={(e) => { e.preventDefault(); const amount = Number(offerInput); if (Number.isSafeInteger(amount) && amount >= 1000) sendMsg(`Penawaran: ${fmtRp(amount)}`); else tell("Masukkan nilai penawaran yang valid.", true); }} className="flex gap-2"><input aria-label="Penawaran rupiah" className={field} inputMode="numeric" value={offerInput} onChange={(e) => setOfferInput(e.target.value.replace(/\D/g, ""))} placeholder="Tawar harga (Rp)" /><button className={secondary} disabled={busy !== null || !offerInput}>Tawar</button></form></>}</section>}
          {activeTab === "account" && <section className={panel}><h2 className="font-extrabold">Akun & verifikasi</h2><p className="text-sm">Status: <strong>{verifyStatus}</strong></p><p className="text-xs text-slate-500">OTP membuktikan akses kontak, bukan otomatis membuktikan identitas. Status identitas ditentukan server.</p><form onSubmit={verifyOtp} className="space-y-3"><label className="block text-xs">Nomor telepon atau email<input className={field} required autoComplete="username" value={regContact} disabled={otpSent || busy !== null} onChange={(e) => setRegContact(e.target.value)} /></label><label className="flex gap-2 text-xs"><input type="checkbox" checked={pdpConsent} onChange={(e) => setPdpConsent(e.target.checked)} />Saya menyetujui pemrosesan data untuk verifikasi sesuai kebijakan privasi.</label><button type="button" className={primary} onClick={sendOtp} disabled={busy !== null || !pdpConsent || !regContact.trim() || otpSent}>Kirim OTP</button>{otpSent && <><label className="block text-xs">Kode OTP<input className={field} inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={otpInput} onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))} required /></label><button className={primary} disabled={busy !== null}>Konfirmasi OTP</button><button type="button" className={secondary} disabled={busy !== null} onClick={() => { setOtpSent(false); setOtpInput(""); }}>Ubah kontak / kirim ulang</button></>}</form><button type="button" className={secondary} onClick={refreshVerification} disabled={busy !== null}>Perbarui status identitas</button><button type="button" className={secondary} onClick={() => setShowLegal(true)}>Pusat bantuan & ketentuan</button></section>}
        </main>
        <nav aria-label="Navigasi utama" className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center justify-around border-t border-slate-200 bg-white px-2 py-2 shadow-lg" style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}>{TABS.map((t) => <button type="button" key={t.id} aria-current={activeTab === t.id ? "page" : undefined} onClick={() => changeTab(t.id)} disabled={busy !== null} className={`flex min-w-0 flex-1 flex-col items-center rounded-xl p-2 text-xs font-bold ${activeTab === t.id ? "text-blue-700" : "text-slate-500"}`}><span className={`text-xl ${t.id === "sell" ? "rounded-full bg-blue-600 px-3 text-white" : ""}`}>{t.icon}</span>{t.label}</button>)}</nav>
        {selectedAd && <Modal title="Detail iklan" onClose={() => setSelectedAd(null)}><Photo key={selectedAd.image} src={selectedAd.image} alt={selectedAd.title} className="h-52 w-full rounded-xl object-cover" />{Array.isArray(selectedAd.images) && <div className="grid grid-cols-4 gap-2">{selectedAd.images.slice(0, 4).map((src, i) => <Photo key={`${i}-${src}`} src={src} alt={`Foto ${i + 1}`} className="h-16 w-full rounded-lg object-cover" />)}</div>}<h3 className="font-bold">{selectedAd.title}</h3><p className="text-lg font-extrabold text-blue-700">{fmtRp(selectedAd.price)}</p><p className="text-xs text-slate-500">{selectedAd.district} · {selectedAd.sellerName}</p><p className="whitespace-pre-wrap break-words text-sm">{selectedAd.description}</p><button type="button" className={primary} onClick={() => openChat(selectedAd)}>Chat penjual</button><div className="flex gap-2"><button type="button" className={secondary} onClick={() => toggleFavorite(selectedAd.id)}>{favorites.includes(selectedAd.id) ? "Hapus favorit" : "Simpan favorit"}</button><button type="button" className={secondary} onClick={() => { setReportModal(selectedAd); setSelectedAd(null); setReportReason(""); }}>Laporkan</button></div></Modal>}
        {reportModal && <Modal title="Laporkan iklan" onClose={() => setReportModal(null)}><p className="text-sm">{reportModal.title}</p><textarea aria-label="Alasan laporan" className={field} maxLength={500} value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Jelaskan alasan laporan" /><button type="button" className={primary} disabled={busy !== null || !reportReason.trim()} onClick={sendReport}>Kirim laporan</button></Modal>}
        {showLegal && <Modal title="Pusat Bantuan CABUCI" onClose={() => setShowLegal(false)}><p className="text-sm">CABUCI adalah direktori iklan baris Kota Batam, bukan penyedia transaksi atau pembayaran. Iklan wajib benar, penjual wajib terverifikasi dan satu objek fisik tidak boleh diiklankan berulang. Periksa objek sebelum melakukan kesepakatan.</p><p className="text-xs text-slate-500">Ringkasan ini bukan pengganti kebijakan privasi dan syarat layanan resmi yang wajib disediakan pengelola sebelum peluncuran.</p><button type="button" className={primary} onClick={() => setShowLegal(false)}>Mengerti</button></Modal>}
      </div>
    </div>
  );
}
