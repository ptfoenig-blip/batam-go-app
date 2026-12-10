import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
import {inquiryRequest} from '../../lib/cabuci-commercial-inquiry-v1521c1';
export const runtime='nodejs';export const dynamic='force-dynamic';
const origin='https://batam-go-app-git-staging-batam-go.vercel.app';
const reply=(d:unknown,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==origin)return fail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==origin||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'Permintaan tidak diizinkan.');
 try{
 if(Number(req.headers.get('content-length')||0)>16384)return fail(413,'Permintaan terlalu besar.');
 const rd=req.body?.getReader();if(!rd)return fail(400,'Permintaan tidak valid.');let raw='',size=0;const dec=new TextDecoder('utf-8',{fatal:true});while(true){const {done,value}=await rd.read();if(done)break;size+=value.byteLength;if(size>16384){await rd.cancel();return fail(413,'Permintaan terlalu besar.');}raw+=dec.decode(value,{stream:true});}raw+=dec.decode();
 let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}if(!b||typeof b!=='object'||Array.isArray(b))return fail(400,'Permintaan tidak valid.');
 const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk kembali.');if(b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');const {account_id,...payload}=b;
 const d=await inquiryRequest(session.actor,'customer',payload);return reply(d,d.ok?200:409);
 }catch(e){if(e instanceof SessionError)return fail(e.status,'Sesi akun tidak tersedia.');return fail(503,'Layanan iklan belum tersedia.');}
}
