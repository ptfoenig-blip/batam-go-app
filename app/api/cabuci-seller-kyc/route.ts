// CABUCI V13.0 / STEP 08E.2 - controlled STAGING TEST ONLY.
// Accepts only the exact synthetic PNG fixture supplied with this release.
// No real identity evidence, public registration, or automatic approval.
import { createHash, randomUUID } from 'node:crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const BUCKET = 'cabuci-identity-private';
const COOKIE = '__Host-cabuci_seller';
const REVISION = 'V13.0_KYC_UPLOAD_TEST';
const FIXTURE_SHA = '23c457ee5d4d3e0789740efbbddeab9aa45248985784ca6bb3aa5d777899430a';
const LIMIT = 65536;
const json = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const validId = (v: unknown): v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
function originOK(req: Request) {
  try { const o=req.headers.get('origin'); return !!o && new URL(o).origin===new URL(req.url).origin && req.headers.get('sec-fetch-site')!=='cross-site'; } catch {return false;}
}
function config() {
  const url=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
  const pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  return url===TARGET && pub?.startsWith('sb_publishable_') && secret?.startsWith('sb_secret_') ? {pub,secret} : null;
}
const call=(path:string,key:string,init:RequestInit={})=>fetch(TARGET+path,{...init,headers:{apikey:key,...init.headers},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
async function boundedJSON(req: Request): Promise<unknown> {
  const reader=req.body?.getReader();
  if(!reader) throw new Error('invalid');
  const chunks: Uint8Array[]=[]; let total=0;
  try {
    while(true){const {done,value}=await reader.read(); if(done) break; total+=value.byteLength; if(total>LIMIT){await reader.cancel(); throw new Error('size');} chunks.push(value);}
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally {reader.releaseLock();}
}
export async function POST(req: Request) {
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging') return json({error:'Preview staging only.'},404);
  if(!originOK(req)) return json({error:'Origin tidak diizinkan.'},403);
  if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return json({error:'Format request tidak valid.'},415);
  if(Number(req.headers.get('content-length')||0)>LIMIT) return json({error:'Request terlalu besar.'},413);
  const token=req.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
  if(token.length>=3700||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).test(token)) return json({error:'Login penjual diperlukan.'},401);
  const cfg=config(); if(!cfg) return json({error:'Konfigurasi server belum siap.'},503);
  try {
    const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
    if(!auth.ok) return json({error:'Validasi sesi gagal.'},[400,401,403,404].includes(auth.status)?401:auth.status===429?429:503);
    const u=await auth.json();
    if(!validId(u.id)||u.is_anonymous===true||typeof u.email!=='string'||!u.email_confirmed_at) return json({error:'Akun tidak memenuhi syarat akses.'},403);
    let b: Record<string,unknown>;
    try {const v=await boundedJSON(req); if(!v||typeof v!=='object'||Array.isArray(v)) throw Error('invalid'); b=v as Record<string,unknown>;} catch(e) {return json({error:'JSON tidak valid atau terlalu besar.'},e instanceof Error&&e.message==='size'?413:400);}
    if(Object.keys(b).some(k=>!['action','document_type','consent','evidence_base64'].includes(k))||b.action!=='submit'||b.consent!==true||typeof b.document_type!=='string'||!['ktp','passport','business_document'].includes(b.document_type)) return json({error:'Pengajuan atau persetujuan tidak valid.'},400);
    if(typeof b.evidence_base64!=='string'||b.evidence_base64.length>20000||!(/^[A-Za-z0-9+/]+={0,2}$/).test(b.evidence_base64)) return json({error:'Gunakan file PNG sintetis CABUCI yang disediakan.'},400);
    const bytes=Buffer.from(b.evidence_base64,'base64');
    if(bytes.length!==14268||createHash('sha256').update(bytes).digest('hex')!==FIXTURE_SHA) return json({error:'Hanya bukti sintetis STEP 08E yang diizinkan. Jangan unggah dokumen asli.'},400);
    const rows=await call(`/rest/v1/cabuci_sellers?select=status&id=eq.${u.id}&limit=1`,cfg.secret);
    if(!rows.ok) return json({error:'Pemeriksaan profil gagal.'},503);
    const records=await rows.json();
    if(!Array.isArray(records)) return json({error:'Respons profil tidak valid.'},502);
    if(records.length!==1) return json({error:'Buat profil penjual dahulu.'},409);
    const state=records[0]?.status;
    if(state==='suspended') return json({error:'Akun ditangguhkan.'},403);
    if(!['unverified','rejected'].includes(state)) return json({error:'Status profil tidak mengizinkan pengajuan baru.',profile_status:state},409);
    // Server constructs path; no user-provided path or filename accepted.
    const path=`${u.id}/${randomUUID()}.png`;
    const upload=await call(`/storage/v1/object/${BUCKET}/${path}`,cfg.secret,{method:'POST',headers:{'Content-Type':'image/png','x-upsert':'false','Cache-Control':'no-store'},body:new Uint8Array(bytes)});
    if(!upload.ok) return json({error:'Penyimpanan bukti privat gagal. Tidak ada pengajuan yang diteruskan.'},503);
    // SQL locks seller row and atomically writes verification, state, audit.
    // Never delete uploaded file on ambiguous RPC failure: transaction might have committed.
    // Unreferenced synthetic files need admin reconciliation later.
    const r=await call('/rest/v1/rpc/cabuci_submit_kyc_v13',cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_seller_id:u.id,p_document_type:b.document_type,p_evidence_path:path,p_consent:true})});
    if(!r.ok) return json({error:'Pengajuan belum dapat dikonfirmasi. Periksa sesi/status sebelum mencoba lagi.'},503);
    const result=await r.json();
    if(typeof result?.created!=='boolean'||!validId(result?.verification_id)||result.profile_status!=='pending'||result.kyc_approved!==false) return json({error:'Hasil pengajuan belum dapat dikonfirmasi. Periksa status profil.'},502);
    return json({ok:true,revision:REVISION,scope:'preview',test_only:true,created:result.created,verification_id:result.verification_id,profile_status:'pending',kyc_approved:false});
  } catch {return json({error:'Pengajuan belum dapat dikonfirmasi. Periksa status profil sebelum mencoba lagi.'},503);}
}
