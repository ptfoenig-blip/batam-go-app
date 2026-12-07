// CABUCI V14.0 Wanted gateway. Staging only; no direct database access from clients.
import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const cats=['properti','otomotif','elektronik','perkakas','lainnya'];
const districts=['all','batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang'];
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
const validDate=(x:unknown):x is string=>typeof x==='string'&&x.length<=40&&/^\d{4}-\d\d-\d\dT/.test(x)&&Number.isFinite(Date.parse(x));
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return fail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'Permintaan tidak diizinkan.');
 try{
  if(Number(req.headers.get('content-length')||0)>2048)return fail(413,'Permintaan terlalu besar.');
  const reader=req.body?.getReader();if(!reader)return fail(400,'Permintaan tidak valid.');
  let size=0;const decoder=new TextDecoder('utf-8',{fatal:true});let raw='';
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return fail(413,'Permintaan terlalu besar.');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
  let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}
  if(!b||typeof b!=='object'||Array.isArray(b)||!['create','received','sent','withdraw','candidates'].includes(b.action)||!uuid(b.account_id))return fail(400,'Permintaan tidak valid.');
  const action=b.action;
  const fields=['action','account_id',...(action==='create'?['wanted_id','listing_id']:action==='withdraw'?['offer_id']:action==='received'?['wanted_id','before_at','before_id']:['before_at','before_id'])];
  if(Object.keys(b).some(k=>!fields.includes(k)))return fail(400,'Permintaan tidak valid.');
  if((action==='create'||action==='received')&&!uuid(b.wanted_id)||action==='create'&&!uuid(b.listing_id)||action==='withdraw'&&!uuid(b.offer_id))return fail(400,'Permintaan tidak valid.');
  if(['received','sent','candidates'].includes(action)&&!((b.before_at===null&&b.before_id===null)||(validDate(b.before_at)&&uuid(b.before_id))))return fail(400,'Parameter tidak valid.');
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk kembali.');if(b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail(503,'Penawaran belum tersedia.');
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  const rpc=action==='candidates'?'cabuci_seller_listings_v131':'cabuci_wanted_offers_v140';
  const args=action==='candidates'?{p_actor_id:session.actor,p_limit:30,p_status:'published',p_before_at:b.before_at,p_before_id:b.before_id}:{p_actor:session.actor,p_handle:session.sessionHash,p_scope:'preview',p_action:action,p_wanted_id:b.wanted_id??null,p_listing_id:b.listing_id??null,p_offer_id:b.offer_id??null,p_before_at:b.before_at??null,p_before_id:b.before_id??null};
  const r=await fetch(DB+'/rest/v1/rpc/'+rpc,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});const d=await r.json();
  if(!r.ok){if(d?.code==='42501')return fail(403,'Penawaran tidak tersedia atau akun berubah.');if(d?.code==='22023')return fail(400,'Batas penawaran tercapai atau data tidak valid.');return fail(503,'Penawaran belum tersedia.');}
  if(action==='candidates'){
   if(!Array.isArray(d?.items)||d.items.length>30||typeof d.has_more!=='boolean')return fail(503,'Iklan belum tersedia.');
   const last=d.items[d.items.length-1],c=d.next_cursor;
   if(d.has_more&&(!last||!c||!validDate(c.before_at)||!uuid(c.before_id)||c.before_at!==last.created_at||c.before_id!==last.id))return fail(503,'Iklan belum tersedia.');
   const excluded=new Set(['4c31d6a1-f61d-4a10-b74b-000a384eafe0','23adb5ac-9a5d-4da0-8cf1-43a2d2ab19e9','51c4a689-0728-4024-9c37-31d41ecaa222']);
   const items=d.items.filter((x:Record<string,any>)=>uuid(x?.id)&&!excluded.has(x.id)&&x.status==='published'&&x.photo_count>0&&typeof x.title==='string'&&Number.isSafeInteger(x.price_idr)&&x.price_idr>0&&cats.includes(x.category)&&districts.includes(x.district)).map((x:Record<string,any>)=>({id:x.id,title:x.title,price_idr:x.price_idr,category:x.category,district:x.district}));
   return reply({ok:true,items,next:d.has_more?{before_at:c.before_at,before_id:c.before_id}:null});
  }
  if(d?.ok!==true)return fail(503,'Penawaran belum tersedia.');
  if(action==='create')return reply({ok:true,created:d.created===true});if(action==='withdraw')return reply({ok:true,changed:d.changed===true});
  if(!Array.isArray(d.items)||d.items.length>30)return fail(503,'Penawaran belum tersedia.');
  const items=d.items.map((x:Record<string,any>)=>action==='received'?{id:x.id,listing_id:x.listing_id,title:x.title,price_idr:x.price_idr,category:x.category,district:x.district,created_at:x.created_at}:{id:x.id,listing_id:x.listing_id,title:x.listing_title,state:x.state,created_at:x.created_at});
  const last=items[items.length-1];return reply({ok:true,items,next:items.length===30&&last?{before_at:last.created_at,before_id:last.id}:null});
 }catch(e){if(e instanceof SessionError)return fail(e.status,'Sesi akun tidak tersedia.');return fail(503,'Penawaran belum tersedia. Coba lagi.');}
}
