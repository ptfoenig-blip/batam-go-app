import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const PILOT='30bead5a-3dcc-42e7-9b5e-1352f257cf27';
const cats=['properti','otomotif','elektronik','perkakas','lainnya'];
const districts=['batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang'];
const uuid=(v:unknown)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const reply=(v:object,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'}});
const fail=(code:string,status:number)=>reply({ok:false,code},status);
export async function GET(req:Request){
 const url=new URL(req.url);
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail('scope_forbidden',404);
 const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
 if((origin&&origin!==ORIGIN)||(site&&site!=='same-origin'&&site!=='none'))return fail('request_forbidden',403);
 try{
  const session=await resolvePersistentSession(req);
  if(!session||!uuid(session.actor))return fail('login_required',401);
  const p=url.searchParams;
  if(Array.from(p.keys()).some(k=>!['category','district','search'].includes(k)||p.getAll(k).length!==1))return fail('invalid_parameter',400);
  const category=p.get('category')||null,district=p.get('district')||null,search=p.get('search')?.trim()||null;
  if((category&&!cats.includes(category))||(district&&!districts.includes(district))||(search&&search.length>120))return fail('invalid_parameter',400);
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(!key?.startsWith('sb_secret_')||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail('service_unavailable',503);
  const res=await fetch(DB+'/rest/v1/rpc/cabuci_private_feed_rank_preview_v1521d3b1',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview',p_actor_id:session.actor,p_category:category,p_district:district,p_search:search}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!res.ok)return fail('service_unavailable',503);
  const d=await res.json();
  if(d?.ok!==true){if(d?.code==='not_eligible')return fail('not_eligible',404);if(d?.code==='pagination_not_supported')return fail('preview_limit',409);return fail('service_unavailable',503);}
  if(d.scope!=='preview'||d.sandbox_only!==true||d.public_ranking_enabled!==false||d.promotion_activated!==false||d.refund_state_verified!==false||d.has_more!==false||d.search_order_preserved!==Boolean(search)||!Array.isArray(d.items)||d.items.length>40)return fail('service_unavailable',503);
  const seen=new Set<string>();
  const items: {id:string;title:string;category:string;district:string;price_idr:number;published_at:string;preview_rank:0|1;preview_badge:"SUNDUL"|null}[]=[];
  for(const i of d.items){
   if(!i||!uuid(i.id)||seen.has(i.id)||typeof i.title!=='string'||!cats.includes(i.category)||!districts.includes(i.district)||(category&&i.category!==category)||(district&&i.district!==district)||!Number.isSafeInteger(i.price_idr)||i.price_idr<1||typeof i.published_at!=='string'||!Number.isFinite(Date.parse(i.published_at))||![0,1].includes(i.preview_rank)||(i.preview_rank===1&&(i.id!==PILOT||i.preview_badge!=='SUNDUL'))||(i.preview_rank===0&&i.preview_badge!==null))return fail('service_unavailable',503);
   seen.add(i.id);items.push({id:i.id,title:i.title,category:i.category,district:i.district,price_idr:i.price_idr,published_at:i.published_at,preview_rank:i.preview_rank,preview_badge:i.preview_badge});
  }
  if(!search&&items.some((i,n)=>n>0&&items[n-1].preview_rank<i.preview_rank))return fail('service_unavailable',503);
  return reply({ok:true,scope:'preview',authenticated:true,sandbox_only:true,public_ranking_enabled:false,promotion_activated:false,refund_state_verified:false,search_order_preserved:Boolean(search),has_more:false,observed_at:new Date().toISOString(),items});
 }catch(e){if(e instanceof SessionError)return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status);return fail('service_unavailable',503);}
}
