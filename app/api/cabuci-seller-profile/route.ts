// CABUCI V13.0 - Staging-only seller profile registration.
// Requires 08D SQL RPC; uses the existing 08B seller session, never admin cookie.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const COOKIE = '__Host-cabuci_seller';
const REVISION = 'V13.0_SELLER_PROFILE';
const json = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const validId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const statuses = ['unverified','pending','approved','rejected','suspended'];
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
export async function POST(req: Request) {
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging') return json({error:'Preview staging only.'},404);
  if(!originOK(req)) return json({error:'Origin tidak diizinkan.'},403);
  if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({error:'Format request tidak valid.'},415);
  if(Number(req.headers.get('content-length')||0)>4096) return json({error:'Request terlalu besar.'},413);
  try {
    const raw=await req.text();
    if(raw.length>4096) return json({error:'Request terlalu besar.'},413);
    let b:Record<string,unknown>;
    try {b=JSON.parse(raw); if(!b||typeof b!=='object'||Array.isArray(b)) throw Error();} catch {return json({error:'JSON tidak valid.'},400);}
    if(b.action!=='register') return json({error:'Operasi tidak tersedia.'},400);
    if(Object.keys(b).some(k=>!['action','display_name'].includes(k))) return json({error:'Field request tidak diizinkan.'},400);
    const name=typeof b.display_name==='string'?b.display_name.trim():'';
    if(Array.from(name).length<2||Array.from(name).length>100||/[\u0000-\u001f\u007f-\u009f]/.test(name)) return json({error:'Nama penjual harus 2–100 karakter dan tidak mengandung karakter kontrol.'},400);
    const token=req.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
    if(token.length>=3700||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).test(token)) return json({error:'Login penjual diperlukan.'},401);
    const cfg=config(); if(!cfg) return json({error:'Konfigurasi server belum siap.'},503);
    const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
    if(!auth.ok) return json({error:'Validasi sesi gagal.'},[400,401,403,404].includes(auth.status)?401:auth.status===429?429:503);
    const u=await auth.json();
    if(!validId(u.id)||u.is_anonymous===true||typeof u.email!=='string'||!u.email_confirmed_at) return json({error:'Akun tidak memenuhi syarat akses.'},403);
    // Identity comes only from validated seller token; RPC atomically inserts profile + audit.
    const r=await call('/rest/v1/rpc/cabuci_register_seller_v13',cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_seller_id:u.id,p_display_name:name})});
    if(!r.ok) return json({error:'Pendaftaran profil belum dapat diproses.'},503);
    const result=await r.json();
    if(typeof result?.created!=='boolean'||typeof result?.display_name!=='string'||!statuses.includes(result?.profile_status)) return json({error:'Respons database tidak valid.'},502);
    if(result.profile_status==='suspended') return json({error:'Akun penjual ditangguhkan.'},403);
    return json({ok:true,revision:REVISION,scope:'preview',created:result.created,display_name:result.display_name,profile_status:result.profile_status,kyc_approved:result.profile_status==='approved'});
  } catch {return json({error:'Pendaftaran profil belum tersedia.'},503);}
}
