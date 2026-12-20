"use client";
import {EmojiField} from "../cabuci-emoji";

import { useEffect, useState, type FormEvent } from "react";

type Seller = {
  id: string;
  email: string;
  email_confirmed: boolean;
  profile_status: string;
  kyc_approved: boolean;
};
type Result = { ok?: boolean; seller?: Seller; revision?: string; scope?: string; error?: string };
const ENDPOINT = "/api/cabuci-seller-auth";

async function call(action: "login" | "session" | "logout", credentials?: { email: string; password: string }, signal?: AbortSignal) {
  const response = await fetch(ENDPOINT, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...credentials }), signal,
  });
  let data: Result;
  try { data = await response.json(); } catch { throw new Error("Koneksi gagal. Silakan coba kembali."); }
  return { status: response.status, data };
}
function validSeller(data: Result): data is Result & { seller: Seller } {
  const s = data.seller;
  return data.ok === true && data.scope === "preview" && !!s && typeof s.id === "string" && typeof s.email === "string" && typeof s.profile_status === "string" && typeof s.email_confirmed === "boolean" && typeof s.kyc_approved === "boolean";
}

export default function SellerLoginTestPage() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [seller, setSeller] = useState<Seller | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("Memeriksa sesi penjual...");
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    call("session", undefined, controller.signal).then(({status, data}) => {
      if (controller.signal.aborted) return;
      if (status === 200 && validSeller(data)) {
        setSeller(data.seller); setMessage("Anda sudah masuk."); setError(false);
      } else {
        setSeller(null); setMessage(status === 401 ? "Silakan masuk untuk melanjutkan." : "Sesi tidak dapat diperiksa. Silakan coba kembali."); setError(status !== 401);
      }
    }).catch(() => { if (!controller.signal.aborted) { setMessage("Koneksi gagal. Silakan coba kembali."); setError(true); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);

  async function perform(action: "login" | "session" | "logout") {
    if (busy) return;
    setBusy(true); setError(false); setMessage("Memproses...");
    if (action === "login") setSeller(null);
    const credentials = action === "login" ? {email: email.trim(), password} : undefined;
    if (action === "login") setPassword("");
    try {
      const {status, data} = await call(action, credentials);
      if (action === "logout" && status === 200 && data.ok === true) {
        setSeller(null); setPassword(""); setMessage("Anda berhasil keluar.");
      } else if (action !== "logout" && status === 200 && validSeller(data)) {
        setSeller(data.seller); setMessage(action === "login" ? "Anda berhasil masuk." : "Anda sudah masuk.");
      } else {
        setSeller(null); setError(true); setMessage("Permintaan gagal. Silakan coba kembali.");
      }
    } catch (e) {
      setSeller(null); setError(true); setMessage(e instanceof Error ? e.message : "Koneksi gagal.");
    } finally { setBusy(false); }
  }

  async function registerProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !seller || seller.profile_status !== "unregistered") return;
    setBusy(true); setError(false); setMessage("Mendaftarkan profil...");
    try {
      const res = await fetch("/api/cabuci-seller-profile", {method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"register",display_name:displayName.trim()})});
      const data = await res.json();
      if (!res.ok || data.ok !== true) {
        if (res.status === 401 || res.status === 403) setSeller(null);
        setError(true); setMessage("Profil tidak dapat dibuat. Silakan coba kembali."); return;
      }
      const session = await call("session");
      if (session.status !== 200 || !validSeller(session.data)) {
        setSeller(null); setError(true); setMessage("Profil mungkin sudah tersimpan. Login kembali untuk memeriksa status."); return;
      }
      setSeller(session.data.seller); setDisplayName("");
      setMessage(data.created ? "Profil berhasil dibuat." : "Profil sudah tersedia.");
    } catch { setError(true); setMessage("Koneksi gagal. Periksa sesi sebelum mencoba kembali."); }
    finally { setBusy(false); }
  }

  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); void perform("login"); }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 px-4 py-6 text-sm">
      <section className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <header className="border-b border-slate-200 pb-3">
          <p className="text-xs font-bold tracking-wider text-cyan-700">CABUCI / UJI INTERNAL</p>
          <h1 className="text-lg font-bold">Akun CABUCI</h1>
        </header>
        <div role="status" aria-live="polite" className={`rounded border p-2 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-800"}`}>
          {message}
        </div>
        {!seller ? (
          <form onSubmit={submit} className="space-y-3">
            <label className="block">Email penjual<input type="email" autoComplete="username" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2" /></label>
            <label className="block">Password<input type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2" /></label>
            <button disabled={busy} type="submit" className="w-full rounded bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-50">{busy ? "Memproses..." : "Masuk sebagai penjual"}</button>
          </form>
        ) : (
          <dl className="grid grid-cols-2 gap-2 text-sm rounded border border-slate-200 p-3">
            <dt>Email akun</dt><dd className="break-all font-semibold">{seller.email}</dd>
            <dt>Status profil</dt><dd>{({unregistered:"Belum terdaftar",unverified:"Terdaftar",pending:"Dalam peninjauan",approved:"Terdaftar",rejected:"Perlu peninjauan",suspended:"Ditangguhkan"} as Record<string,string>)[seller.profile_status] ?? "Perlu peninjauan"}</dd>
          </dl>
        )}
        {seller?.profile_status === "unregistered" && (
          <form onSubmit={registerProfile} className="space-y-2 border border-slate-200 rounded p-3">
            <h2 className="font-semibold">Buat profil</h2>
            <label className="block">Nama tampilan<EmojiField label="Nama tampilan"><input required minLength={2} maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)} disabled={busy} className="mt-1 block w-full rounded border border-slate-300 p-2" placeholder="CABUCI TEST SELLER" /></EmojiField></label>
            <button type="submit" disabled={busy} className="w-full rounded bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-50">Buat profil penjual</button>
          </form>
        )}
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={()=>void perform("session")} className="flex-1 rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50">Periksa sesi</button>
          <button type="button" disabled={busy} onClick={()=>void perform("logout")} className="flex-1 rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50">Keluar</button>
        </div>
        {seller && <a href="/api/cabuci-email-otp-test" className="block rounded bg-sky-700 px-3 py-2 text-center font-semibold text-white">Uji Email OTP</a>}
      </section>
    </main>
  );
}
