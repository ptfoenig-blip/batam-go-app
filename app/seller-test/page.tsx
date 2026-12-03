"use client";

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
const KYC_ENDPOINT = "/api/cabuci-seller-kyc";
const FIXTURE_SHA = "23c457ee5d4d3e0789740efbbddeab9aa45248985784ca6bb3aa5d777899430a";
const FIXTURE_SIZE = 14268;
type DocumentType = "ktp" | "passport" | "business_document";

// This staging interface never sends an arbitrary identity document.
async function encodeTestEvidence(file: File): Promise<string> {
  if (file.size !== FIXTURE_SIZE || file.type !== "image/png") {
    throw new Error("Gunakan PNG sintetis STEP 08E yang asli, tanpa perubahan.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
  if (hex !== FIXTURE_SHA) throw new Error("Fingerprint file tidak sesuai. Jangan gunakan dokumen asli.");
  return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
}

async function call(action: "login" | "session" | "logout", credentials?: { email: string; password: string }, signal?: AbortSignal) {
  const response = await fetch(ENDPOINT, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...credentials }), signal,
  });
  let data: Result;
  try { data = await response.json(); } catch { throw new Error(`Respons API tidak valid (HTTP ${response.status}).`); }
  return { status: response.status, data };
}
function validSeller(data: Result): data is Result & { seller: Seller } {
  const s = data.seller;
  return data.ok === true && data.scope === "preview" && !!s && typeof s.id === "string" && typeof s.email === "string" && typeof s.profile_status === "string" && typeof s.email_confirmed === "boolean" && typeof s.kyc_approved === "boolean";
}

export default function SellerLoginTestPage() {
  const [documentType, setDocumentType] = useState<DocumentType>("ktp");
  const [evidence, setEvidence] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [kycNeedsCheck, setKycNeedsCheck] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [seller, setSeller] = useState<Seller | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("Memeriksa sesi penjual...");
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState("");
  const [http, setHttp] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    call("session", undefined, controller.signal).then(({status, data}) => {
      if (controller.signal.aborted) return;
      setHttp(status);
      if (status === 200 && validSeller(data)) {
        setSeller(data.seller); setRevision(data.revision || ""); setMessage("Sesi penjual masih valid."); setError(false);
      } else {
        setSeller(null); setMessage(status === 401 ? "Belum login. Gunakan akun penjual percobaan." : data.error || "Validasi sesi gagal."); setError(status !== 401);
      }
    }).catch(() => { if (!controller.signal.aborted) { setMessage("API tidak dapat dihubungi."); setError(true); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);

  async function perform(action: "login" | "session" | "logout") {
    if (busy) return;
    setBusy(true); setError(false); setHttp(null); setMessage("Memproses...");
    if (action === "login" || action === "logout") {
      setEvidence(null); setConsent(false); setFileKey(v=>v+1); setKycNeedsCheck(false);
    }
    if (action === "login") { setSeller(null); setRevision(""); }
    const credentials = action === "login" ? {email: email.trim(), password} : undefined;
    if (action === "login") setPassword("");
    try {
      const {status, data} = await call(action, credentials);
      setHttp(status);
      if (action === "logout" && status === 200 && data.ok === true) {
        setSeller(null); setRevision(data.revision || ""); setPassword(""); setMessage("Logout berhasil. Sesi browser penjual dihapus.");
      } else if (action !== "logout" && status === 200 && validSeller(data)) {
        setKycNeedsCheck(false); setSeller(data.seller); setRevision(data.revision || ""); setMessage(action === "login" ? "Login penjual berhasil." : "Sesi penjual masih valid.");
      } else {
        setSeller(null); setRevision(""); setError(true); setMessage(data.error || `Pengujian gagal (HTTP ${status}).`);
      }
    } catch (e) {
      setSeller(null); setRevision(""); setError(true); setMessage(e instanceof Error ? e.message : "Koneksi gagal.");
    } finally { setBusy(false); }
  }

  async function registerProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !seller || seller.profile_status !== "unregistered") return;
    setBusy(true); setError(false); setMessage("Mendaftarkan profil..."); setHttp(null);
    try {
      const res = await fetch("/api/cabuci-seller-profile", {method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"register",display_name:displayName.trim()})});
      const data = await res.json(); setHttp(res.status);
      if (!res.ok || data.ok !== true) {
        if (res.status === 401 || res.status === 403) setSeller(null);
        setError(true); setMessage(data.error || "Pendaftaran profil gagal."); return;
      }
      const session = await call("session");
      if (session.status !== 200 || !validSeller(session.data)) {
        setSeller(null); setError(true); setHttp(session.status); setMessage("Profil mungkin sudah tersimpan. Login kembali untuk memeriksa status."); return;
      }
      setSeller(session.data.seller); setRevision(session.data.revision || ""); setDisplayName("");
      setMessage(data.created ? "Profil berhasil dibuat. Belum terverifikasi; KYC belum diajukan." : "Profil sudah tersedia. Tidak ada profil ganda dibuat.");
    } catch { setError(true); setMessage("Koneksi gagal. Check session sebelum mencoba kembali."); }
    finally { setBusy(false); }
  }

  async function submitKyc(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || kycNeedsCheck || !seller || !["unverified", "rejected"].includes(seller.profile_status) || !evidence || !consent) return;
    setBusy(true); setError(false); setHttp(null); setMessage("Memeriksa fingerprint file pengujian...");
    let sent = false;
    try {
      const encoded = await encodeTestEvidence(evidence);
      setMessage("Mengirim bukti sintetis ke storage privat...");
      sent = true;
      setKycNeedsCheck(true);
      const res = await fetch(KYC_ENDPOINT, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit", document_type: documentType, consent: true, evidence_base64: encoded }),
      });
      setHttp(res.status);
      const data = await res.json();
      if (!res.ok || data.ok !== true || data.scope !== "preview" || data.test_only !== true || data.revision !== "V13.0_KYC_UPLOAD_TEST" || data.profile_status !== "pending" || data.kyc_approved !== false) {
        if (res.status === 401 || res.status === 403) setSeller(null);
        setError(true); setMessage((typeof data.error === "string" ? data.error : "Pengajuan belum terkonfirmasi.") + " Periksa sesi sebelum mencoba kembali.");
        return;
      }
      setEvidence(null); setConsent(false); setFileKey(v=>v+1);
      const session = await call("session");
      if (session.status !== 200 || !validSeller(session.data) || session.data.seller.id !== seller.id) {
        setSeller(null); setHttp(session.status); setError(true); setMessage("API menerima pengajuan. Login kembali untuk memeriksa status server."); return;
      }
      setSeller(session.data.seller); setRevision(session.data.revision || ""); setKycNeedsCheck(false);
      if (session.data.seller.profile_status !== "pending" || session.data.seller.kyc_approved !== false) {
        setError(true); setMessage("Pengajuan diterima tetapi status server berbeda. Periksa status sebelum melanjutkan."); return;
      }
      setMessage("Pengajuan KYC sintetis diterima. Menunggu pemeriksaan administrator; belum terverifikasi.");
    } catch (err) {
      setError(true);
      setMessage(sent ? "Hasil pengajuan belum terkonfirmasi. Klik Check session sebelum mencoba kembali." : err instanceof Error ? err.message : "File pengujian tidak dapat diproses.");
    } finally { setBusy(false); }
  }

  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); void perform("login"); }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 px-4 py-6 text-sm">
      <section className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <header className="border-b border-slate-200 pb-3">
          <p className="text-xs font-bold tracking-wider text-cyan-700">CABUCI / V13.0 / STAGING TEST</p>
          <h1 className="text-lg font-bold">Seller Authentication, Profile & KYC Test</h1>
          <p className="text-xs text-slate-600">Akun penjual percobaan saja. Bukan login administrator.</p>
        </header>
        <div role="status" aria-live="polite" className={`rounded border p-2 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-800"}`}>
          {message}{http !== null && <span className="block text-xs mt-1">HTTP {http}</span>}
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
            <dt>Konfirmasi email (Auth)</dt><dd>{seller.email_confirmed ? "Ya" : "Tidak"}</dd>
            <dt>Status profil</dt><dd className="font-mono">{seller.profile_status}</dd>
            <dt>KYC approved</dt><dd className="font-mono">{String(seller.kyc_approved)}</dd>
            <dt>Environment</dt><dd>preview</dd>
            <dt>API revision</dt><dd className="break-all text-xs">{revision}</dd>
          </dl>
        )}
        {seller?.profile_status === "unregistered" && (
          <form onSubmit={registerProfile} className="space-y-2 border border-slate-200 rounded p-3">
            <h2 className="font-semibold">Buat profil penjual percobaan</h2>
            <label className="block">Nama tampilan<input required minLength={2} maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)} disabled={busy} className="mt-1 block w-full rounded border border-slate-300 p-2" placeholder="CABUCI TEST SELLER" /></label>
            <button type="submit" disabled={busy} className="w-full rounded bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-50">Buat profil penjual</button>
            <p className="text-xs text-slate-600">Hanya profil akun uji yang sedang login. Tidak memberikan centang verifikasi.</p>
          </form>
        )}
        {seller && ["unverified", "rejected"].includes(seller.profile_status) && (
          <form onSubmit={submitKyc} className="space-y-3 rounded border border-slate-200 p-3">
            <h2 className="font-semibold">Pengajuan KYC percobaan</h2>
            <p className="rounded bg-amber-50 p-2 text-xs text-amber-900">Hanya file 08E_TEST_EVIDENCE.png yang disediakan. Jangan pilih KTP, paspor atau dokumen asli.</p>
            <label className="block">Jenis dokumen (simulasi)
              <select value={documentType} disabled={busy} onChange={e=>setDocumentType(e.target.value as DocumentType)} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2">
                <option value="ktp">KTP (simulasi)</option><option value="passport">Passport (simulasi)</option><option value="business_document">Dokumen bisnis (simulasi)</option>
              </select>
            </label>
            <label className="block">Bukti PNG sintetis
              <input key={fileKey} type="file" accept="image/png,.png" required disabled={busy} onChange={e=>setEvidence(e.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-xs" />
            </label>
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" required checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)} className="mt-0.5" /><span>Saya menyetujui pengujian ini menggunakan dokumen sintetis CABUCI, bukan data identitas asli.</span></label>
            <button type="submit" disabled={busy || !evidence || !consent || kycNeedsCheck} className="w-full rounded bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-50">Ajukan KYC percobaan</button>
            {kycNeedsCheck && <p className="text-xs text-amber-800">Klik Check session untuk memastikan status sebelum mencoba kembali.</p>}
          </form>
        )}
        {seller?.profile_status === "pending" && <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Pending Review</strong><p className="mt-1 text-xs">Pengajuan tercatat. Tidak dapat mengirim pengajuan baru selama menunggu pemeriksaan administrator.</p></div>}
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={()=>void perform("session")} className="flex-1 rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50">Check session</button>
          <button type="button" disabled={busy} onClick={()=>void perform("logout")} className="flex-1 rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50">Logout seller</button>
        </div>
        <p className="text-xs text-slate-600">Auto-confirm pada akun uji tidak membuktikan pengiriman OTP atau pemeriksaan identitas. Pendaftaran publik tetap ditutup. Upload KYC hanya untuk PNG sintetis yang ditentukan. Tidak ada publikasi iklan atau persetujuan otomatis. Jangan gunakan dokumen identitas asli.</p>
      </section>
    </main>
  );
}
