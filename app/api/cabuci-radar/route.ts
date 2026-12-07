// CABUCI V13.9 private Radar, staging only.
import {resolvePersistentSession,SessionError} from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const categories=['semua','properti','otomotif','elektronik','perkakas','lainnya'];
const districts=['all','batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang'];
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
async function notifyRpc(name:string,args:object){
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)throw Error('configuration');
 const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!r.ok){await r.body?.cancel();return null;}return await r.json();
}
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return fail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'Permintaan tidak diizinkan.');
 try{
  const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk kembali.');
  if(Number(req.headers.get('content-length')||0)>4096)return fail(413,'Permintaan terlalu besar.');
  const raw=await req.text();if(raw.length>4096)return fail(413,'Permintaan terlalu besar.');
  let b;try{b=JSON.parse(raw);}catch{return fail(400,'Permintaan tidak valid.');}
  if(!b||typeof b!=='object'||Array.isArray(b)||b.account_id!==session.actor)return fail(403,'Sesi akun berubah.');
  const action=b.action;
  if(action==='notify'||action==='foreground'){
   const fields=action==='notify'?['action','account_id','id','enabled']:['action','account_id','id'];
   if(Object.keys(b).some(k=>!fields.includes(k))||typeof b.id!=='string'||!uuid.test(b.id)||(action==='notify'&&typeof b.enabled!=='boolean'))return fail(400,'Permintaan tidak valid.');
   const args=action==='notify'?{p_actor:session.actor,p_handle:session.sessionHash,p_scope:'preview',p_rule:b.id,p_enabled:b.enabled}:{p_actor:session.actor,p_handle:session.sessionHash,p_job:b.id};
   const d=await notifyRpc(action==='notify'?'cabuci_radar_notify_pref_v139':'cabuci_radar_push_foreground_v139',args);
   if(d?.ok!==true)return fail(403,'Radar tidak tersedia.');return reply({ok:true});
  }
  if(!['list','save','delete','matches'].includes(action))return fail(400,'Permintaan tidak valid.');
  const fields=action==='save'?['action','account_id','keyword','category','district','max_price_idr']:action==='list'?['action','account_id']:['action','account_id','id'];
  if(Object.keys(b).some(k=>!fields.includes(k)))return fail(400,'Permintaan tidak valid.');
  const args={p_actor:session.actor,p_handle:session.sessionHash,p_scope:'preview',p_action:action,p_id:null as string|null,p_keyword:null as string|null,p_category:'semua',p_district:'all',p_max_price_idr:null as number|null};
  if(action==='save'){
   if(typeof b.keyword!=='string'||b.keyword.trim().length<2||b.keyword.trim().length>120||/[\u0000-\u001f\u007f]/.test(b.keyword)||!categories.includes(b.category)||!districts.includes(b.district)||(b.max_price_idr!==null&&(!Number.isSafeInteger(b.max_price_idr)||b.max_price_idr<1||b.max_price_idr>999999999999999)))return fail(400,'Periksa kriteria Radar.');
   args.p_keyword=b.keyword.trim();args.p_category=b.category;args.p_district=b.district;args.p_max_price_idr=b.max_price_idr;
  }else if(action!=='list'){
   if(typeof b.id!=='string'||!uuid.test(b.id))return fail(400,'Radar tidak valid.');args.p_id=b.id;
  }
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail(503,'Radar belum tersedia.');
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_radar_v139',{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  const d=await r.json();if(!r.ok){if(d?.code==='42501')return fail(403,'Sesi akun tidak tersedia.');if(d?.code==='22023')return fail(400,'Periksa kriteria atau batas 20 Radar.');return fail(503,'Radar belum tersedia.');}
  if(d?.ok!==true)return fail(d?.reason==='RADAR_NOT_FOUND'?404:503,'Radar tidak tersedia.');
  if(action==='save')return reply({ok:true,id:d.id,created:d.created===true});
  if(action==='delete')return reply({ok:true});
  if(!Array.isArray(d.items)||d.items.length>20)return fail(503,'Radar belum tersedia.');
  const items=d.items.map((x:Record<string,unknown>)=>action==='list'?{id:x.id,keyword:x.keyword,category:x.category,district:x.district,max_price_idr:x.max_price_idr}:{id:x.id,title:x.title,price_idr:x.price_idr,category:x.category,district:x.district});
  if(action==='list'){
   const prefs=await notifyRpc('cabuci_radar_notify_pref_v139',{p_actor:session.actor,p_handle:session.sessionHash,p_scope:'preview',p_rule:null,p_enabled:null});
   if(prefs?.ok!==true||!Array.isArray(prefs.items)||prefs.items.length>20)return fail(503,'Pengaturan Radar belum tersedia.');
   const flags=new Map<string,boolean>();for(const x of prefs.items){if(typeof x?.id!=='string'||!uuid.test(x.id)||typeof x.notify_enabled!=='boolean')return fail(503,'Pengaturan Radar belum tersedia.');flags.set(x.id,x.notify_enabled);}
   return reply({ok:true,items:items.map((x:{id:unknown})=>({...x,notify_enabled:typeof x.id==='string'&&flags.get(x.id)===true}))});
  }
  return reply({ok:true,items});
 }catch(e){if(e instanceof SessionError)return fail(e.status,'Sesi akun tidak tersedia.');return fail(503,'Radar belum tersedia. Coba lagi.');}
}
