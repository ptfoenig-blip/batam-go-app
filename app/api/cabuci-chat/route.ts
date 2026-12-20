import {cabuciScheduleChatPush} from '../../lib/cabuci-push-event-v138';
// CABUCI V13.1 / STEP 05F.3 — inbox, messages, report, read status and block, staging only.
// Session contract matches 04C_01_ACCOUNT_AUTH_API.txt. Never accept an actor ID from the browser.
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';
import { screenChatText } from './_privacy';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
const TARGET = 'https://fctgkpsdixykwctepgnv.supabase.co';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const REVISION = 'V13.1_CHAT_MODERATION_API';
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const timestamp = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v));
const reply = (data: Record<string,unknown>, status=200) => Response.json({...data,revision:REVISION,request_id:randomUUID()},{status,headers:{'Cache-Control':'private, no-store, no-cache, max-age=0, must-revalidate','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','Vary':'Cookie, Origin','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'same-origin'}});
const fail = (status: number, error: string) => reply({ok:false,error},status);
function config(){
  const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
  const pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  return base===TARGET && pub?.startsWith('sb_publishable_') && secret?.startsWith('sb_secret_') ? {pub,secret} : null;
}
function call(path:string,key:string,init:RequestInit={}){
  return fetch(TARGET+path,{...init,headers:{apikey:key,...init.headers},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
}
async function nameRpc(secret:string,actor:string,mode:"self"|"save"|"peers",threads:string[],name:string|null=null){
  const r=await fetch(TARGET+'/rest/v1/rpc/cabuci_identity_j11r2_rpc',{
    method:'POST',headers:{apikey:secret,'Content-Type':'application/json'},
    body:JSON.stringify({p_actor:actor,p_mode:mode,p_threads:threads,p_name:name}),
    cache:'no-store',redirect:'error',signal:AbortSignal.timeout(mode==="peers"?2200:8000)
  });
  if(!r.ok)throw Error("Name unavailable");
  return await r.json() as Record<string,unknown>;
}
function displayName(value:unknown){
  if(typeof value!=='string')return null;
  const s=value.normalize('NFKC').trim().replace(/ +/g,' ');
  if(!/^[\p{L}][\p{L}\p{M} '’\-]{1,31}$/u.test(s)||!screenChatText(s).ok)return null;
  const key=s.toLowerCase().replace(/[^a-z]/g,'');
  if(/cabuci|admin|moderator|customerservice|official|support|helpdesk/.test(key))return null;
  return s;
}
async function peerNames(secret:string,actor:string,ids:string[]){
  const names=new Map<string,{name:string,avatar:string|null}>();
  if(ids.length)try{
    const data=await nameRpc(secret,actor,"peers",ids);
    for(const id of ids){
      const entry=data[id.toLowerCase()] as {name?:string;avatar?:string}|null;const value=entry?.name;
      if(typeof value==='string'&&(/^Anggota [0-9A-F]{7}$/.test(value)||displayName(value)===value))names.set(id,{name:value,avatar:uuid(entry?.avatar)?entry.avatar:null});
    }
  }catch{ /* Keep messaging available when names cannot be loaded. */ }
  return names;
}
export async function GET(req:Request){
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
  if((origin&&origin!==ORIGIN)||site==='cross-site')return fail(403,'Permintaan tidak diizinkan.');
  // Fail closed before configuration or upstream access if no account cookie.
  const cfg=config();if(!cfg)return fail(503,'Layanan belum tersedia.');
  // All input is pagination only. No actor, seller, email or thread ID override.
  const p=url.searchParams;
  for(const k of p.keys())if(!['limit','before_at','before_id','probe'].includes(k)||p.getAll(k).length!==1)return fail(400,'Permintaan tidak valid.');
  const probe=p.get('probe');
  if(probe!==null&&!/^[A-Za-z0-9_-]{1,64}$/.test(probe))return fail(400,'Permintaan tidak valid.');
  const rawLimit=p.get('limit')??'30', beforeAt=p.get('before_at'),beforeId=p.get('before_id');
  const limit=Number(rawLimit);
  if(!/^\d{1,2}$/.test(rawLimit)||limit<1||limit>50||(beforeAt===null)!==(beforeId===null)||(beforeAt!==null&&(!timestamp(beforeAt)||!uuid(beforeId))))return fail(400,'Permintaan tidak valid.');
  try{
    const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
    const token=session.access;
    const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
    if(!auth.ok)return fail([400,401,403,404].includes(auth.status)?401:auth.status===429?429:503,'Silakan masuk kembali atau coba nanti.');
    const u=await auth.json();
    if(!uuid(u?.id)||typeof u.email!=='string'||!u.email_confirmed_at||u.is_anonymous===true)return fail(403,'Akun tidak dapat digunakan.');
    // RPC itself checks suspension, deleted/banned users and participant membership.
    // New Supabase secret key is supplied as apikey only, never as a user bearer token.
    const rpc=await call('/rest/v1/rpc/cabuci_chat_inbox_v136',cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_actor_id:u.id,p_limit:limit,p_before_at:beforeAt,p_before_id:beforeId})});
    if(!rpc.ok){
      const err=await rpc.json().catch(()=>null);
      if(err?.code==='42501')return fail(403,'Akun tidak dapat digunakan.');
      return fail(rpc.status===429?429:503,'Layanan belum tersedia.');
    }
    const d=await rpc.json();
    if(d?.ok!==true||!Array.isArray(d.threads)||d.threads.length>limit||typeof d.has_more!=='boolean'||(d.has_more&&d.threads.length!==limit))return fail(502,'Layanan belum tersedia.');
    const threads=[];
    for(const t of d.threads){
      if(!uuid(t?.thread_id)||!uuid(t.listing_id)||!timestamp(t.updated_at)||!['buyer','seller'].includes(t.my_role)||typeof t.blocked!=='boolean'||!Number.isSafeInteger(t.unread_count)||t.unread_count<0)return fail(502,'Layanan belum tersedia.');
      // Explicit allowlist: participant-only, consent-gated last message preview, no account contact fields.
      if (!(t.title===null||typeof t.title==='string'&&t.title.length<=320)||!(t.price_idr===null||Number.isSafeInteger(t.price_idr)&&t.price_idr>0)||!(t.last_message===null||typeof t.last_message==='string'&&t.last_message.length<=200))return fail(502,'Layanan belum tersedia.');
      threads.push({thread_id:t.thread_id,listing_id:t.listing_id,my_role:t.my_role,updated_at:t.updated_at,blocked:t.blocked,unread_count:t.unread_count,title:t.title,price_idr:t.price_idr,last_message:t.blocked?null:t.last_message});
    }
    const names=await peerNames(cfg.secret,u.id,threads.filter(t=>!t.blocked).map(t=>t.thread_id));
    const last=threads[threads.length-1];
    return reply({ok:true,revision:REVISION,scope:'preview',threads:threads.map(t=>({...t,peer_name:t.blocked?null:names.get(t.thread_id)?.name??null,peer_avatar:t.blocked?null:names.get(t.thread_id)?.avatar??null})),has_more:d.has_more,next_cursor:d.has_more&&last?{before_at:last.updated_at,before_id:last.thread_id}:null});
  }catch(error){if(error instanceof SessionError)return fail(error.status,error.status===401?'Silakan masuk kembali.':error.status===403?'Akun tidak dapat digunakan.':'Layanan akun belum tersedia.');return fail(503,'Layanan belum tersedia. Silakan coba kembali.');}
}

// New conversations require a published listing and atomic safety acknowledgment. No listing publication here.
const POLICY = 'CABUCI_CHAT_SAFETY_1';
const PRIVACY_VERSION = 'CABUCI_CHAT_PRIVACY_1';
const REPORT_REASONS = new Set(['fraud','personal_data','spam','harassment','prohibited_content','other']);
const nonnegativeInt = (v:unknown):v is number => typeof v==='number' && Number.isSafeInteger(v) && v>=0;
const positiveInt = (v:unknown):v is number => typeof v==='number' && Number.isSafeInteger(v) && v>0;
async function readBody(req:Request):Promise<Record<string,unknown>|null>{
  if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return null;
  const reader=req.body?.getReader();if(!reader)return null;
  const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,raw='';
  try{
    while(true){const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>16384){await reader.cancel();return null;}
      raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();const d=JSON.parse(raw);
    return d && typeof d==='object' && !Array.isArray(d)?d:null;
  }catch{return null;}finally{reader.releaseLock();}
}
// CABUCI_SPONSOR_LIVE_V135: preview-only, no message content or account identifiers sent to ads DB.
const SPONSOR_DB='https://ovtkimgnklricbyyrvln.supabase.co';
const sponsorCategories=['properti','otomotif','elektronik','perkakas','lainnya'];
const sponsorDistricts=['batam-kota','batu-aji','batu-ampar','belakang-padang','bengkong','bulang','galang','lubuk-baja','nongsa','sagulung','sei-beduk','sekupang'];
async function sponsorAction(b:Record<string,unknown>, actor:string, sessionHash:string, sellerKey:string){
 const issuing=b.action==='sponsor_issue';
 const keys=issuing?['action','thread_id','ack_id']:['action','thread_id','ack_id','presentation_id','proof','kind'];
 if(Object.keys(b).some(k=>!keys.includes(k))||!uuid(b.thread_id)||!uuid(b.ack_id))return fail(400,'Permintaan tidak valid.');
 if(!issuing&&(!uuid(b.presentation_id)||typeof b.proof!=='string'||! /^[a-f0-9]{64}$/.test(b.proof)||!['impression','click'].includes(String(b.kind))))return fail(400,'Permintaan tidak valid.');
 const secret=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==SPONSOR_DB||!secret)return reply({ok:true,sponsor:null});
 const ctx=await call('/rest/v1/rpc/cabuci_chat_sponsor_context_v135',sellerKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_actor_id:actor,p_thread_id:b.thread_id,p_session_hash:sessionHash,p_ack_id:b.ack_id})});
 if(!ctx.ok)return fail(403,'Sponsor tidak tersedia.');
 const c=await ctx.json();if(!c||!sponsorCategories.includes(c.category)||!sponsorDistricts.includes(c.district))return issuing?reply({ok:true,sponsor:null}):fail(403,'Sponsor tidak tersedia.');
 const visitor=createHmac('sha256',secret).update('cabuci-chat-sponsor-preview:'+actor).digest('hex');
 const sign=(id:string)=>createHmac('sha256',secret).update(JSON.stringify(['chat-sponsor-v135',actor,b.thread_id,c.category,c.district,id])).digest('hex');
 const rpc=async(name:string,args:Record<string,unknown>)=>{
   const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
   if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
   const res=await fetch(SPONSOR_DB+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error('sponsor unavailable');return res.json();
 };
 if(issuing){
  const d=await rpc('cabuci_chat_sponsor_issue_v135',{p_scope:'preview',p_category:c.category,p_district:c.district,p_visitor_hash:visitor});
  if(d?.ok!==true||!d.sponsor)return reply({ok:true,sponsor:null});
  const x=d.sponsor;
  if(!uuid(x.presentation_id)||!timestamp(x.expires_at)||Date.parse(x.expires_at)<=Date.now()||typeof x.id!=='string'||x.id.length<1||x.id.length>80||typeof x.title!=='string'||x.title.length>65||typeof x.description!=='string'||x.description.length>140||typeof x.cta!=='string'||x.cta.length>28||!['semua',...sponsorCategories].includes(x.target))return reply({ok:true,sponsor:null});
  return reply({ok:true,sponsor:{id:x.id,title:x.title,description:x.description,cta:x.cta,target:x.target,image:typeof x.image_hash==='string'&&/^[a-f0-9]{64}$/.test(x.image_hash)?'/api/cabuci-ads?image='+encodeURIComponent(x.id)+'&v='+x.image_hash:'',presentation_id:x.presentation_id,expires_at:x.expires_at,proof:sign(x.presentation_id)}});
 }
 const expected=sign(String(b.presentation_id));
 if(!timingSafeEqual(Buffer.from(String(b.proof),'hex'),Buffer.from(expected,'hex')))return fail(403,'Sponsor tidak tersedia.');
 const d=await rpc('cabuci_chat_sponsor_event_v135',{p_scope:'preview',p_presentation:b.presentation_id,p_visitor_hash:visitor,p_kind:b.kind});
 return reply({ok:d?.ok===true,counted:d?.counted===true,reason:typeof d?.reason==='string'?d.reason:null});
}

export async function POST(req:Request){
  const url=new URL(req.url);
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||url.origin!==ORIGIN)return fail(404,'Tidak tersedia.');
  if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')return fail(403,'Permintaan tidak diizinkan.');
  if(url.search)return fail(400,'Permintaan tidak valid.');
  const cfg=config();if(!cfg)return fail(503,'Layanan belum tersedia.');
  try{
    const session=await resolvePersistentSession(req);if(!session)return fail(401,'Silakan masuk.');
    const token=session.access;
    const auth=await call('/auth/v1/user',cfg.pub,{headers:{Authorization:`Bearer ${token}`}});
    if(!auth.ok)return fail([400,401,403,404].includes(auth.status)?401:auth.status===429?429:503,'Silakan masuk kembali atau coba nanti.');
    const u=await auth.json();
    if(!uuid(u?.id)||typeof u.email!=='string'||!u.email_confirmed_at||u.is_anonymous===true)return fail(403,'Akun tidak dapat digunakan.');
    const b=await readBody(req);if(!b)return fail(400,'Permintaan tidak valid.');
    if(b.action==="my_name"||b.action==="save_name"){
      const write=b.action==="save_name";
      if(b.account!==u.id||Object.keys(b).some(k=>!["account","action",...(write?["name"]:[])].includes(k)))return fail(403,"Sesi akun berubah.");
      const name=write?displayName(b.name):null;
      if(write&&!name)return fail(400,"Nama tidak dapat digunakan.");
      const data=await nameRpc(cfg.secret,u.id,write?"save":"self",[],name);
      if(typeof data.alias!=="string"||!/^Anggota [0-9A-F]{7}$/.test(data.alias)||(write&&data.name!==name))return fail(502,"Nama belum tersedia.");
      return reply({ok:true,alias:data.alias,name:displayName(data.name),avatar:uuid(data.avatar)?data.avatar:null,joined:data.joined});
    }
    if(b.action==="open"||b.action==="send"){
      const identity=await nameRpc(cfg.secret,u.id,"self",[]);
      if(!identity.name)return fail(409,"Lengkapi nama tampilan di Profil.");
    }
    const sessionHash=session.sessionHash;
    if(b.action==='sponsor_issue'||b.action==='sponsor_event')return await sponsorAction(b,u.id,sessionHash,cfg.secret);
    if(b.action==='open'){
      if(!Object.keys(b).every(k=>['action','listing_id','policy_version','privacy_version','accepted'].includes(k))||!uuid(b.listing_id)||b.policy_version!==POLICY||b.privacy_version!==PRIVACY_VERSION||typeof b.accepted!=='boolean')return fail(400,'Persetujuan diperlukan atau iklan tidak valid.');
      const rpc=await call('/rest/v1/rpc/cabuci_chat_open_v135',cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_actor_id:u.id,p_listing_id:b.listing_id,p_session_hash:sessionHash,p_privacy_version:PRIVACY_VERSION,p_accepted:b.accepted})});
      if(!rpc.ok){
        const err=await rpc.json().catch(()=>null);
        if(err?.code==='P1350')return reply({ok:false,code:'CONSENT_REQUIRED',error:'Persetujuan privasi diperlukan.'},428);
        if(err?.code==='42501')return fail(403,'Percakapan tidak tersedia.');
        if(err?.code==='22023')return fail(400,'Permintaan tidak valid.');
        if(err?.code==='54000'||rpc.status===429)return fail(429,'Terlalu banyak permintaan. Coba kembali nanti.');
        return fail(503,'Layanan belum tersedia.');
      }
      const d=await rpc.json();
      if(d?.ok!==true||!uuid(d.thread_id)||!uuid(d.listing_id)||d.listing_id.toLowerCase()!==b.listing_id.toLowerCase()||typeof d.created!=='boolean'||!uuid(d.ack_id)||d.policy_version!==POLICY||!timestamp(d.expires_at))return fail(502,'Layanan belum tersedia.');
      return reply({ok:true,thread_id:d.thread_id,listing_id:d.listing_id,created:d.created,ack_id:d.ack_id,policy_version:POLICY,expires_at:d.expires_at});
    }
    if(!uuid(b.thread_id))return fail(400,'Permintaan tidak valid.');
    const common={p_actor_id:u.id,p_thread_id:b.thread_id,p_session_hash:sessionHash};
    let name:string,args:Record<string,unknown>;
    const only=(keys:string[])=>Object.keys(b).every(k=>keys.includes(k));
    if(b.action==='ack'){
      if(!only(['action','thread_id','policy_version','privacy_version','accepted'])||b.policy_version!==POLICY||b.privacy_version!==PRIVACY_VERSION||typeof b.accepted!=='boolean')return fail(400,'Persetujuan diperlukan.');
      name='cabuci_chat_ack_v135';args={...common,p_privacy_version:PRIVACY_VERSION,p_accepted:b.accepted};
    }else if(b.action==='read'){
      if(!only(['action','thread_id','ack_id','limit','before_no','typing'])||!uuid(b.ack_id)||(b.typing!==undefined&&typeof b.typing!=='boolean'))return fail(400,'Permintaan tidak valid.');
      const limit=b.limit===undefined?30:b.limit,before=b.before_no===undefined?null:b.before_no;
      if(!positiveInt(limit)||limit>50||(before!==null&&!positiveInt(before)))return fail(400,'Permintaan tidak valid.');
      name='cabuci_chat_read_voice_v137';args={...common,p_ack_id:b.ack_id,p_limit:limit,p_before_no:before,p_typing:before===null&&b.typing===true};
    }else if(b.action==='send'){
      if(!only(['action','thread_id','ack_id','client_message_id','body','reply_to_no'])||!uuid(b.ack_id)||!uuid(b.client_message_id)||(b.reply_to_no!==undefined&&b.reply_to_no!==null&&!positiveInt(b.reply_to_no)))return fail(400,'Permintaan tidak valid.');
      const screened=screenChatText(b.body);
      if(screened.ok===false)return reply({ok:false,error:screened.message,code:'PRIVACY_BLOCKED'},422);
      name='cabuci_chat_send_reply_v136';args={...common,p_ack_id:b.ack_id,p_client_message_id:b.client_message_id,p_body:screened.body,p_reply_to_no:b.reply_to_no??null};
    }else if(b.action==='report'){
      const messageNo=b.message_no===undefined?null:b.message_no;
      if(!only(['action','thread_id','reason_code','message_no'])||typeof b.reason_code!=='string'||!REPORT_REASONS.has(b.reason_code)||(messageNo!==null&&!positiveInt(messageNo)))return fail(400,'Permintaan tidak valid.');
      name='cabuci_chat_report_v131';args={p_actor_id:u.id,p_thread_id:b.thread_id,p_reason_code:b.reason_code,p_message_no:messageNo};
    }else if(b.action==='mark_read'){
      if(!only(['action','thread_id','ack_id','through_no'])||!uuid(b.ack_id)||!nonnegativeInt(b.through_no))return fail(400,'Permintaan tidak valid.');
      name='cabuci_chat_mark_read_v131';args={...common,p_ack_id:b.ack_id,p_through_no:b.through_no};
    }else if(b.action==='block_state'){
      if(!only(['action','thread_id','include_name'])||(b.include_name!==undefined&&typeof b.include_name!=='boolean'))return fail(400,'Permintaan tidak valid.');
      name='cabuci_chat_block_state_v131';args={p_actor_id:u.id,p_thread_id:b.thread_id};
    }else if(b.action==='set_block'){
      if(!only(['action','thread_id','blocked'])||typeof b.blocked!=='boolean')return fail(400,'Permintaan tidak valid.');
      name='cabuci_chat_set_block_v131';args={p_actor_id:u.id,p_thread_id:b.thread_id,p_blocked:b.blocked};
    }else return fail(400,'Permintaan tidak valid.');
    const rpc=await call('/rest/v1/rpc/'+name,cfg.secret,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)});
    if(!rpc.ok){
      const err=await rpc.json().catch(()=>null);
      if(err?.code==='P1350'&&b.action==='ack')return reply({ok:false,code:'CONSENT_REQUIRED',error:'Persetujuan privasi diperlukan.'},428);
      if(err?.code==='42501')return fail(403,'Percakapan tidak tersedia atau persetujuan perlu diperbarui.');
      if(err?.code==='22023')return fail(400,'Permintaan tidak valid.');
      if(err?.code==='54000'||rpc.status===429)return fail(429,'Terlalu banyak permintaan. Coba kembali nanti.');
      return fail(503,'Layanan belum tersedia.');
    }
    const d=await rpc.json();if(d?.ok!==true)return fail(502,'Layanan belum tersedia.');
    if(b.action==='ack'){
      if(!uuid(d.ack_id)||d.policy_version!==POLICY||!timestamp(d.expires_at))return fail(502,'Layanan belum tersedia.');
      return reply({ok:true,ack_id:d.ack_id,policy_version:POLICY,expires_at:d.expires_at});
    }
    // Report has no thread_id in its SQL response. Expose only the receipt.
    if(b.action==='report'){
      if(!uuid(d.report_id)||typeof d.duplicate!=='boolean')return fail(502,'Layanan belum tersedia.');
      return reply({ok:true,report_id:d.report_id,duplicate:d.duplicate});
    }
    if(!uuid(d.thread_id)||d.thread_id.toLowerCase()!==b.thread_id.toLowerCase())return fail(502,'Layanan belum tersedia.');
    if(b.action==='mark_read'){
      if(!nonnegativeInt(d.read_through_no)||d.read_through_no<Number(args.p_through_no)||!nonnegativeInt(d.unread_count))return fail(502,'Layanan belum tersedia.');
      return reply({ok:true,thread_id:d.thread_id,read_through_no:d.read_through_no,unread_count:d.unread_count});
    }
    if(b.action==='block_state'||b.action==='set_block'){
      if(typeof d.blocked_by_me!=='boolean'||typeof d.blocked!=='boolean'||(d.blocked_by_me&&!d.blocked)||(b.action==='set_block'&&d.blocked_by_me!==b.blocked))return fail(502,'Layanan belum tersedia.');
      const names=b.include_name===true&&!d.blocked?await peerNames(cfg.secret,u.id,[b.thread_id]):null;
      return reply({ok:true,thread_id:d.thread_id,...(names?{peer_name:names.get(b.thread_id)?.name??null,peer_avatar:names.get(b.thread_id)?.avatar??null}:{}),blocked_by_me:d.blocked_by_me,blocked:d.blocked});
    }
    if(b.action==='read'){
      if(!Array.isArray(d.messages)||d.messages.length>Number(args.p_limit)||typeof d.has_more!=='boolean'||(d.has_more?!positiveInt(d.next_before_no):d.next_before_no!==null))return fail(502,'Layanan belum tersedia.');
      const messages=[];let prev=0;
      for(const m of d.messages){
        if(!positiveInt(m?.message_no)||m.message_no<=prev||typeof m.is_mine!=='boolean'||typeof m.body!=='string'||m.body.length>4000||!timestamp(m.created_at))return fail(502,'Layanan belum tersedia.');
        prev=m.message_no;
        // Fail closed on historical text that no longer passes the current screen.
        const checked=screenChatText(m.body);
        if(m.reply_to_no!==null&&(!positiveInt(m.reply_to_no)||m.reply_to_no>=m.message_no||typeof m.reply_body!=='string'||m.reply_body.length>4000))return fail(502,'Layanan belum tersedia.');
        const quote=m.reply_to_no===null?null:screenChatText(m.reply_body);
        messages.push({message_no:m.message_no,is_mine:m.is_mine,body:checked.ok?checked.body:'Pesan disembunyikan demi keamanan.',created_at:m.created_at,reply_to_no:m.reply_to_no,reply_preview:quote===null?null:quote.ok?quote.body.slice(0,160):'Pesan disembunyikan demi keamanan.',photo_id:uuid(m.photo_id)&&positiveInt(m.photo_width)&&m.photo_width<=1280&&positiveInt(m.photo_height)&&m.photo_height<=1280?m.photo_id:null,voice_id:uuid(m.voice_id)&&positiveInt(m.voice_duration_ms)&&m.voice_duration_ms<=60000&&m.voice_mime_type==='audio/mp4'?m.voice_id:null,voice_duration_ms:positiveInt(m.voice_duration_ms)&&m.voice_duration_ms<=60000?m.voice_duration_ms:null});
      }
      if(!nonnegativeInt(d.peer_read_no)||typeof d.peer_typing!=='boolean')return fail(502,'Layanan belum tersedia.');
      return reply({ok:true,thread_id:d.thread_id,messages,has_more:d.has_more,next_before_no:d.next_before_no,peer_read_no:d.peer_read_no,peer_typing:d.peer_typing});
    }
    if(!positiveInt(d.message_no)||!timestamp(d.created_at)||typeof d.duplicate!=='boolean')return fail(502,'Layanan belum tersedia.');
    if(b.action==='send')cabuciScheduleChatPush(req,d.thread_id,d.message_no);
    return reply({ok:true,thread_id:d.thread_id,message_no:d.message_no,created_at:d.created_at,duplicate:d.duplicate});
  }catch(error){if(error instanceof SessionError)return fail(error.status,error.status===401?'Silakan masuk kembali.':error.status===403?'Akun tidak dapat digunakan.':'Layanan akun belum tersedia.');return fail(503,'Layanan belum tersedia. Silakan coba kembali.');}
}
