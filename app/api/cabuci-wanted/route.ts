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
  if(Number(req.headers.get('content-length')||0)>4096)return fail(413,'Permintaan terlalu besar.');
  const reader=req.body?.getReader();if(!reader)return fail(400,'Permintaan tidak valid.');
  let size=0;const decoder=new TextDecoder('utf-8',{fatal:true});let raw='';
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return fail(413,'Permintaan terlalu besar.');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
  let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}
  if(!b||typeof b!=='object'||Array.isArray(b)||!['feed','list','create','withdraw'].includes(b.action))return fail(400,'Permintaan tidak valid.');
  const action=b.action;
  const fields=action==='feed'?['action','category','district','before_at','before_id']:action==='create'?['action','account_id','title','description','category','district','max_price_idr']:action==='withdraw'?['action','account_id','id']:['action','account_id'];
  if(Object.keys(b).some(k=>!fields.includes(k)))return fail(400,'Permintaan tidak valid.');
  let rpc:string,args:object;
  if(action==='feed'){
   if(!['semua',...cats].includes(b.category)||!districts.includes(b.district)||!((b.before_at===null&&b.before_id===null)||(validDate(b.before_at)&&uuid(b.before_id))))return fail(400,'Filter tidak valid.');
   rpc='cabuci_wanted_feed_v140';args={p_scope:'preview',p_category:b.category,p_district:b.district,p_before_at:b.before_at,p_before_id:b.before_id};
  }else{
   const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk kembali.');
   if(b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');
   const a={p_actor:session.actor,p_handle:session.sessionHash,p_scope:'preview',p_action:action,p_id:null as string|null,p_title:null as string|null,p_description:'',p_category:null as string|null,p_district:'all',p_max_price_idr:null as number|null};
   if(action==='create'){
    if(typeof b.title!=='string'||b.title.trim().length<3||b.title.trim().length>100||typeof b.description!=='string'||b.description.trim().length>500||/[\u0000-\u001f\u007f]/.test(b.title+b.description)||!cats.includes(b.category)||!districts.includes(b.district)||(b.max_price_idr!==null&&(!Number.isSafeInteger(b.max_price_idr)||b.max_price_idr<1||b.max_price_idr>999999999999999)))return fail(400,'Periksa judul, deskripsi, lokasi dan budget.');
    a.p_title=b.title.trim();a.p_description=b.description.trim();a.p_category=b.category;a.p_district=b.district;a.p_max_price_idr=b.max_price_idr;
   }else if(action==='withdraw'){if(!uuid(b.id))return fail(400,'Permintaan tidak valid.');a.p_id=b.id;}
   rpc='cabuci_wanted_v140';args=a;
  }
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail(503,'Wanted belum tersedia.');
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  const r=await fetch(DB+'/rest/v1/rpc/'+rpc,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  const d=await r.json();if(!r.ok){if(d?.code==='42501')return fail(403,'Sesi akun tidak tersedia.');if(d?.code==='22023')return fail(400,'Periksa isi permintaan, jangan cantumkan kontak pribadi, atau periksa batas permintaan.');return fail(503,'Wanted belum tersedia.');}
  if(d?.ok!==true)return fail(503,'Wanted belum tersedia.');
  if(action==='create')return reply({ok:true,created:d.created===true});
  if(action==='withdraw')return reply({ok:true,changed:d.changed===true});
  if(!Array.isArray(d.items)||d.items.length>(action==='feed'?30:50))return fail(503,'Wanted belum tersedia.');
  const items=d.items.map((x:Record<string,unknown>)=>({id:x.id,title:x.title,description:x.description,category:x.category,district:x.district,max_price_idr:x.max_price_idr,created_at:x.created_at,expires_at:x.expires_at,...(action==='list'?{state:x.state}:{})}));
  return reply({ok:true,items});
 }catch(e){if(e instanceof SessionError)return fail(e.status,'Sesi akun tidak tersedia.');return fail(503,'Wanted belum tersedia. Coba lagi.');}
}
