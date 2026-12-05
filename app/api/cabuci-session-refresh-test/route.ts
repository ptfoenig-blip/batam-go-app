// Temporary staging diagnostic. Remove after testing. No credentials in output.
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const allowed=(req:Request)=>process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&new URL(req.url).origin===ORIGIN;
const json=(data:object,status=200)=>Response.json(data,{status,headers});
export async function GET(req:Request){
  if(!allowed(req))return json({ok:false,error:'Tidak tersedia.'},404);
  return new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CABUCI Refresh Test</title><h1>CABUCI V13.2 Refresh Test</h1><p>Khusus akun uji staging yang sudah login. Tidak meminta OTP dan tidak mengubah iklan.</p><form method="post" action="/api/cabuci-session-refresh-test"><button type="submit" name="action" value="refresh">Test Automatic Refresh</button></form></html>',{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}
export async function POST(req:Request){
  if(!allowed(req))return json({ok:false,error:'Tidak tersedia.'},404);
  if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')return json({ok:false,error:'Permintaan tidak diizinkan.'},403);
  if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/x-www-form-urlencoded'||Number(req.headers.get('content-length')||0)>100)return json({ok:false,error:'Permintaan tidak valid.'},400);
  try{
    if(await req.text()!=='action=refresh')return json({ok:false,error:'Permintaan tidak valid.'},400);
    const before=await resolvePersistentSession(req);
    if(!before)return json({ok:false,error:'Silakan masuk.'},401);
    if(before.generation!==1)return json({ok:true,revision:'V13.2_REFRESH_TEST',rotation_already_observed:true,generation:before.generation,early_refresh_performed:false});
    const after=await resolvePersistentSession(req,true);
    const same=!!after&&before.actor===after.actor&&before.sid===after.sid&&before.sessionHash===after.sessionHash;
    const rotated=!!after&&after.generation===before.generation+1;
    return json({ok:same&&rotated,revision:'V13.2_REFRESH_TEST',generation_before:before.generation,generation_after:after?.generation??null,stable_session:same,token_rotation:rotated,otp_required:false},same&&rotated?200:503);
  }catch(e){return json({ok:false,error:'Pengujian sesi belum berhasil.'},e instanceof SessionError?e.status:503);}
}
