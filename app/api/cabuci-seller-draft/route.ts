// CABUCI V13.2 - owner-only draft detail and private photo gateway; staging only.
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const PATH = '/api/cabuci-seller-draft';
const BUCKET = 'cabuci-listing-photos';
const REVISION = 'V13.2_SELLER_DRAFT_API';
const categories = new Set(['properti','otomotif','elektronik','perkakas','lainnya']);
const districts = new Set(['batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang']);
const common = {'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','Vary':'Cookie, Origin','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'same-origin'};
type Obj = Record<string, unknown>;
const object = (v:unknown):v is Obj => !!v && typeof v==='object' && !Array.isArray(v);
const uuid = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) && v!=='00000000-0000-0000-0000-000000000000';
const integer = (v:unknown,min:number,max:number):v is number => typeof v==='number' && Number.isSafeInteger(v) && v>=min && v<=max;
const timestamp = (v:unknown):v is string => typeof v==='string' && v.length<=40 && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v));
function fail(status:number,error:string){return Response.json({ok:false,error},{status,headers:common});}
function unavailable(){return fail(404,'Draf atau foto tidak tersedia.');}
function sessionFailure(status:number){return fail(status===401?401:status===403?403:status===404?404:status===429?429:503,status===401?'Silakan masuk terlebih dahulu.':status===403?'Permintaan tidak diizinkan.':status===404?'Tidak tersedia.':'Layanan belum tersedia. Silakan coba kembali.');}
function invalid():never{throw new SessionError(502);}
function photoUrl(id:string,pos:number){return PATH+'?listing_id='+id+'&position='+pos;}
async function lookup(key:string,actor:string,id:string){
  const r=await fetch(TARGET+'/rest/v1/rpc/cabuci_seller_draft_v132',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_actor_id:actor,p_listing_id:id}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok){const e=await r.json().catch(()=>null);throw new SessionError(e?.code==='42501'?403:r.status===429?429:503);}
  const d:unknown=await r.json();if(d===null)return null;
  if(!object(d)||d.id!==id||d.status!=='draft'||typeof d.title!=='string'||d.title.length<3||d.title.length>160||typeof d.description!=='string'||d.description.length<1||d.description.length>2000||!integer(d.price_idr,1,999999999999999)||typeof d.category!=='string'||!categories.has(d.category)||typeof d.district!=='string'||!districts.has(d.district)||!timestamp(d.updated_at)||!integer(d.photo_count,0,5)||!integer(d.invalid_photo_count,0,5)||!integer(d.pending_photo_count,0,5)||typeof d.photo_ready!=='boolean'||!Array.isArray(d.photos)||d.photos.length>5)invalid();
  const photos=[];const positions=new Set<number>();const ids=new Set<string>();
  for(const p of d.photos){
    if(!object(p)||!uuid(p.id)||!integer(p.position,1,5)||p.object_path!==id+'/'+p.id+'.jpg'||p.mime_type!=='image/jpeg'||!integer(p.byte_size,4,2000000)||!integer(p.width_px,1,1280)||!integer(p.height_px,1,1280)||positions.has(p.position)||ids.has(p.id))invalid();
    positions.add(p.position);ids.add(p.id);
    photos.push({position:p.position,path:p.object_path as string,size:p.byte_size,width:p.width_px,height:p.height_px});
  }
  const ready=d.photo_count>=1&&d.photo_count===photos.length&&positions.has(1)&&d.pending_photo_count===0;
  if(d.invalid_photo_count!==d.photo_count-photos.length||d.photo_ready!==ready)invalid();
  return {id,title:d.title,description:d.description,price_idr:d.price_idr,category:d.category,district:d.district,status:'draft',updated_at:d.updated_at,photo_count:d.photo_count,invalid_photo_count:d.invalid_photo_count,pending_photo_count:d.pending_photo_count,photo_ready:ready,photos};
}
export async function GET(req:Request){
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  if(req.headers.get('sec-fetch-site')==='cross-site'||(req.headers.get('origin')&&req.headers.get('origin')!==ORIGIN))return fail(403,'Permintaan tidak diizinkan.');
  const q=url.searchParams;
  for(const k of q.keys())if(!['listing_id','position','size'].includes(k)||q.getAll(k).length!==1)return fail(400,'Permintaan tidak valid.');
  const id=q.get('listing_id')?.toLowerCase(),p=q.get('position');
  const size=q.get('size');
  if(size!==null&&(size!=='thumb'||p!=='1'))return fail(400,'Permintaan tidak valid.');
  if(!uuid(id)||(p!==null&&!/^[1-5]$/.test(p)))return fail(400,'Permintaan tidak valid.');
  const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  if(base!==TARGET||!key?.startsWith('sb_secret_'))return fail(503,'Layanan belum tersedia.');
  try{
    const session=await resolvePersistentSession(req);if(!session)return sessionFailure(401);
    const draft=await lookup(key,session.actor,id);if(!draft)return unavailable();
    if(p===null){
      const {photos,...fields}=draft;
      return Response.json({ok:true,revision:REVISION,scope:'preview',owner_only:true,publication_enabled_by_this_api:false,listing:{...fields,photos:photos.map(x=>({position:x.position,width_px:x.width,height_px:x.height,image_url:photoUrl(id,x.position)}))}},{headers:common});
    }
    const photo=draft.photos.find(x=>x.position===Number(p));if(!photo)return unavailable();
    const path=photo.path.split('/').map(encodeURIComponent).join('/');
    const r=await fetch(TARGET+'/storage/v1/object/authenticated/'+BUCKET+'/'+path,{headers:{apikey:key,Accept:'image/jpeg'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!r.ok||!r.body){if(r.status===429||r.status>=500)return sessionFailure(r.status===429?429:503);return unavailable();}
    const length=r.headers.get('content-length');
    if(length!==null&&(!/^\d+$/.test(length)||Number(length)!==photo.size)){await r.body.cancel().catch(()=>{});return unavailable();}
    const reader=r.body.getReader();const bytes=new Uint8Array(photo.size);let n=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;if(n+value.byteLength>bytes.length){await reader.cancel().catch(()=>{});return unavailable();}bytes.set(value,n);n+=value.byteLength;}}finally{reader.releaseLock();}
    if(n!==photo.size||bytes[0]!==255||bytes[1]!==216||bytes[n-2]!==255||bytes[n-1]!==217)return unavailable();
    // CABUCI_PRIVATE_DRAFT_THUMB_V133: transform only a validated owner-only cover.
    let output=bytes;
    let mime='image/jpeg';
    if(size==='thumb'){
      try{
        const {default:sharp}=await import('sharp');
        const make=(quality:number)=>sharp(bytes,{limitInputPixels:1280*1280,failOn:'error'}).rotate().resize({width:240,height:240,fit:'inside',withoutEnlargement:true}).webp({quality,effort:3}).toBuffer();
        let thumb=await make(72);
        if(thumb.length>15000)thumb=await make(55);
        if(thumb.length>15000)thumb=await make(45);
        output=new Uint8Array(thumb);mime='image/webp';
      }catch{console.warn('CABUCI private draft thumbnail unavailable');}
    }
    // Recheck session and ownership after storage read and conversion. Never expose storage path or tokens.
    const latestSession=await resolvePersistentSession(req);
    if(!latestSession||latestSession.actor!==session.actor||latestSession.sessionHash!==session.sessionHash)return sessionFailure(401);
    const latest=await lookup(key,session.actor,id);
    if(!latest?.photos.some(x=>x.position===photo.position&&x.path===photo.path&&x.size===photo.size&&x.width===photo.width&&x.height===photo.height))return unavailable();
    return new Response(output,{headers:{...common,'Content-Type':mime,'Content-Length':String(output.byteLength),'Content-Disposition':'inline','Content-Security-Policy':"default-src 'none'; sandbox"}});
  }catch(e){return sessionFailure(e instanceof SessionError?e.status:503);}
}
