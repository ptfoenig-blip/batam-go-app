"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

// CABUCI V13.1 — existing-account OTP test, separate from legacy seller login.
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const API = "/api/cabuci-account-auth";
const primary = "w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed";
const secondary = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 disabled:opacity-50";
const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500";
type Account = { id: string; email: string; profile_registered: boolean };
type Result = { ok?: boolean; account?: Account; remote_logout_confirmed?: boolean };
type Stage = "loading" | "email" | "otp" | "account" | "unavailable";
function validAccount(a: unknown): a is Account {
  if (!a || typeof a !== "object") return false;
  const x = a as Partial<Account>;
  return typeof x.id === "string" && typeof x.email === "string" && typeof x.profile_registered === "boolean";
}
async function request(body: Record<string, string>, signal?: AbortSignal) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", cache: "no-store", body: JSON.stringify(body), signal });
  const data: Result = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok && data.ok === true, data };
}
function remaining(until: number) { return Math.max(0, Math.ceil((until - Date.now()) / 1000)); }
function formatTime(seconds: number) { return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`; }

export default function AccountTest() {
  const [stage, setStage] = useState<Stage>("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [expiresAt, setExpiresAt] = useState(0);
  const [clock, setClock] = useState(0);
  const locked = useRef(false);
  const otpInput = useRef<HTMLInputElement>(null);
  const [success, setSuccess] = useState(false);
  const continueButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (window.location.origin !== ORIGIN) { setStage("unavailable"); return; }
    const c = new AbortController();
    void request({action:"session"}, c.signal).then(r => {
      if(c.signal.aborted) return;
      if(r.ok && validAccount(r.data.account)) {setAccount(r.data.account);setStage("account");}
      else if(r.status===401 || r.status===403) {setStage("email"); if(r.status===403)setError("Akun tidak dapat digunakan.");}
      else {setStage("unavailable");}
    }).catch(()=>{if(!c.signal.aborted)setStage("unavailable");});
    return ()=>c.abort();
  },[]);
  useEffect(()=>{
    if(stage!=="otp" && stage!=="email") return;
    const t=window.setInterval(()=>setClock(Date.now()),250);
    return ()=>window.clearInterval(t);
  },[stage]);
  useEffect(()=>{if(stage==="otp")otpInput.current?.focus();},[stage]);
  useEffect(()=>{if(success)continueButton.current?.focus();},[success]);
  const resendSeconds=Math.max(0,Math.ceil((resendAt-clock)/1000));
  const expirySeconds=Math.max(0,Math.ceil((expiresAt-clock)/1000));

  async function send(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    if(locked.current || remaining(resendAt)>0)return;
    const address=email.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>254){setError("Masukkan alamat email yang valid.");return;}
    locked.current=true;setBusy(true);setError("");setNotice("");
    // Start timers at request initiation: UI never extends the server's validity window.
    const started=Date.now();
    try {
      const r=await request({action:"request_otp",email:address});
      if(r.status===429){setResendAt(Date.now()+60000);setClock(Date.now());setError("Tunggu sebelum meminta kode lagi.");return;}
      if(!r.ok){setError("Kode belum dapat dikirim. Coba lagi nanti.");return;}
      setEmail(address);setOtp("");setResendAt(started+60000);setExpiresAt(started+300000);setClock(Date.now());setStage("otp");
    } catch {setError("Koneksi terganggu. Coba lagi nanti.");}
    finally {locked.current=false;setBusy(false);}
  }
  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(locked.current)return;
    if(!/^\d{6}$/.test(otp)){setError("Masukkan enam digit kode.");return;}
    if(remaining(expiresAt)===0){setOtp("");setError("Kode kedaluwarsa. Minta kode baru.");return;}
    locked.current=true;setBusy(true);setError("");
    try {
      const r=await request({action:"verify_otp",email,otp});
      if(!r.ok || !validAccount(r.data.account)){
        setError(r.status===429?"Terlalu banyak percobaan. Coba lagi nanti.":r.status===403?"Akun tidak dapat digunakan.":r.status>=500?"Verifikasi belum tersedia. Coba lagi nanti.":"Kode salah atau kedaluwarsa.");return;
      }
      // Confirm the actual new HttpOnly cookie works, not just an OTP response.
      const session=await request({action:"session"});
      if(!session.ok || !validAccount(session.data.account) || session.data.account.id!==r.data.account.id){
        setOtp("");setStage("unavailable");return;
      }
      setAccount(session.data.account);setOtp("");setEmail("");setExpiresAt(0);setResendAt(0);setStage("account");setSuccess(true);
    }catch{setError("Koneksi terganggu. Coba lagi nanti.");}
    finally{locked.current=false;setBusy(false);}
  }
  async function logout(){
    if(locked.current)return;
    locked.current=true;setBusy(true);setError("");setNotice("");
    try{
      const r=await request({action:"logout"});
      if(!r.ok){setError("Belum dapat keluar. Coba lagi.");return;}
      const s=await request({action:"session"});
      if(s.status!==401){setStage("unavailable");setAccount(null);return;}
      setAccount(null);setSuccess(false);setOtp("");setEmail("");setStage("email");
      setNotice(r.data.remote_logout_confirmed===false?"Anda keluar dari perangkat ini. Pengakhiran sesi server belum terkonfirmasi.":"Anda sudah keluar.");
    }catch{setError("Koneksi terganggu. Coba lagi.");}
    finally{locked.current=false;setBusy(false);}
  }

  return <main className="min-h-screen bg-[#edf0f6] flex items-center justify-center p-4 font-sans text-slate-900">
    <section aria-label="Akun CABUCI" className="w-full max-w-md rounded-3xl bg-white p-4 sm:p-6 shadow-sm space-y-4">
      <div className="text-center text-xl font-extrabold text-blue-600">CABUCI</div>
      {stage==="loading" && <p role="status" className="text-center text-sm text-slate-600">Memuat akun…</p>}
      {stage==="unavailable" && <><h1 className="text-lg font-extrabold">Layanan belum tersedia</h1><p className="text-sm text-slate-600">Silakan coba kembali.</p><button type="button" className={primary} onClick={()=>window.location.reload()}>Coba lagi</button></>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-slate-50 p-3 text-sm">{notice}</p>}
      {stage==="email" && <form className="space-y-3" onSubmit={send}>
        <h1 className="text-xl font-extrabold">Masuk ke CABUCI</h1>
        <p className="text-sm text-slate-600">Masukkan email untuk menerima kode verifikasi.</p>
        <label className="block text-sm font-semibold">Email<input className={`${field} mt-1`} type="email" autoComplete="email" maxLength={254} required value={email} disabled={busy} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" /></label>
        <button type="submit" className={primary} disabled={busy||resendSeconds>0}>{busy?"Mengirim…":resendSeconds>0?`Kirim kode (${resendSeconds} dtk)`:"Kirim kode"}</button>
      </form>}
      {stage==="otp" && <form className="space-y-3" onSubmit={verify}>
        <h1 className="text-xl font-extrabold">Verifikasi email</h1>
        <p className="text-sm text-slate-600">Jika akun tersedia, kode dikirim ke <span className="font-semibold break-all">{email}</span>.</p>
        <label className="block text-sm font-semibold">Kode verifikasi<input ref={otpInput} className={`${field} mt-1 text-center text-xl tracking-[0.3em]`} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} disabled={busy||expirySeconds===0} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
        <p className="text-center text-sm text-slate-600 tabular-nums">{expirySeconds>0?`Kode berlaku ${formatTime(expirySeconds)}`:"Kode kedaluwarsa"}</p>
        <button type="submit" className={primary} disabled={busy||otp.length!==6||expirySeconds===0}>{busy?"Memproses…":"Verifikasi"}</button>
        <button type="button" className={secondary} disabled={busy||resendSeconds>0} onClick={()=>void send()}>{resendSeconds>0?`Kirim ulang (${resendSeconds} dtk)`:"Kirim ulang kode"}</button>
        <button type="button" className={secondary} disabled={busy} onClick={()=>{setOtp("");setError("");setStage("email");}}>Ubah email</button>
      </form>}
      {stage==="account" && account && <>
        <h1 className="text-xl font-extrabold">Akun saya</h1>
        <div className="rounded-xl border border-slate-200 p-3 space-y-1"><p className="text-xs text-slate-500">Email akun</p><p className="text-sm font-semibold break-all">{account.email}</p></div>
        <button type="button" className={secondary} disabled={busy} onClick={()=>void logout()}>{busy?"Memproses…":"Keluar"}</button>
      </>}
      <a href="/" className="block text-center text-sm font-semibold text-blue-600">Kembali ke beranda</a>
    </section>
    {success && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="success-title" className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-700" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6"/></svg></div>
        <h2 id="success-title" className="font-extrabold text-lg">Verifikasi Email Berhasil</h2>
        <p className="text-sm text-slate-600">Anda sudah masuk ke CABUCI.</p>
        <button ref={continueButton} type="button" className={primary} onClick={()=>setSuccess(false)} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();setSuccess(false);}if(e.key==="Tab"){e.preventDefault();continueButton.current?.focus();}}}>Lanjutkan</button>
      </section>
    </div>}
  </main>;
}
