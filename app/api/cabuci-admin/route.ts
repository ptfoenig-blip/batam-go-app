import { v151Authorize } from '../../lib/cabuci-admin-rbac-v151';
import { v151Active, v151Forward, v151Session } from '../../lib/cabuci-admin-session-v151';
import { fixedLogin, fixedManage } from '../../lib/cabuci-fixed-admin-v151';
import { POST as advertising } from '../cabuci-ads/route';
import { POST as business } from '../cabuci-business/route';
import { POST as reports } from '../cabuci-reports/route';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NAME = '__Host-cabuci_admin';
const common = {'Cache-Control':'no-store','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (data:unknown,status=200,cookie?:string)=>Response.json(data,{status,headers:{...common,...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie = (value:string,age:number)=>`${NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
function tokenFrom(req:Request){const value=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(NAME+'='))?.slice(NAME.length+1)??'';return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)&&value.length<3800?value:'';}
function originOK(req:Request){const origin=req.headers.get('origin');if(!origin||req.headers.get('sec-fetch-site')==='cross-site')return false;try{return new URL(origin).origin===new URL(req.url).origin;}catch{return false;}}
function forward(req:Request,body:unknown,token='',session?:Awaited<ReturnType<typeof v151Session>>,module?:'ads'|'business'|'reports',operation?:string){return v151Forward(new Request(req.url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)}),session,module,operation);}
async function check(token:string):Promise<number>{
 if(!token)return 401;
 const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim(),key=process.env.CABUCI_ADS_SUPABASE_ANON_KEY?.trim(),ids=process.env.CABUCI_ADS_ADMIN_IDS?.split(',').map(x=>x.trim().toLowerCase());
 if(!base||!key||!ids?.length)return 503;
 try{const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)return 503;
 const r=await fetch(new URL('/auth/v1/user',u),{headers:{apikey:key,Authorization:`Bearer ${token}`},cache:'no-store',redirect:'error'});
 if(!r.ok)return r.status===401||r.status===403?401:503;
 const d=await r.json();return typeof d.id==='string'&&ids.includes(d.id.toLowerCase())?200:403;
 }catch{return 503;}
}
export async function POST(req:Request){
 if(!originOK(req))return json({error:'Origin tidak diizinkan.'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Format request tidak valid.'},415);
 const popupMediaPreview=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&new URL(req.url).origin==='https://batam-go-app-git-staging-batam-go.vercel.app';
 const bodyLimit=popupMediaPreview?1050000:380000;
 if(Number(req.headers.get('content-length')||0)>bodyLimit)return json({error:'Request terlalu besar.'},413);
 try{
 const raw=await req.text();if(raw.length>bodyLimit)return json({error:'Request terlalu besar.'},413);
 let b:Record<string,unknown>;try{b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return json({error:'JSON tidak valid.'},400);}
 const uploadBody=b.body&&typeof b.body==='object'&&!Array.isArray(b.body)?b.body as Record<string,unknown>:null;
 const largeMedia=uploadBody&&(uploadBody.action==='popup_media_upload'||(uploadBody.action==='save'&&uploadBody.multimedia_only===true&&uploadBody.op==='append'&&uploadBody.mime==='video/mp4'&&raw.length<=690000));
 if(raw.length>380000&&!(popupMediaPreview&&b.action==='module'&&b.module==='ads'&&largeMedia))return json({error:'Request terlalu besar.'},413);
 if(b.action==='admin_register_request'||b.action==='admin_registration_verify'||b.action==='admin_registration_review')return json({error:'Registrasi Admin ditutup.'},404);
 if(b.action==='logout'){if(v151Active()){const token=tokenFrom(req);if(token){const r=await v151Session(token,'logout');if(r.status===503)return json({error:r.error},503);}}return json({ok:true},200,cookie('',0));}
 if(b.action==='staff_login'){
  if(!popupMediaPreview||!v151Active()||raw.length>2048)return json({error:'Tidak tersedia.'},404);
  if(tokenFrom(req))return json({error:'Keluar dari sesi sebelumnya.'},409);
  const r=await fixedLogin(b);if(r.status!==200||!r.token||!r.hash||!r.actor||typeof b.seat!=='number')return json({error:r.error},r.status);
  const t=r.token;if(t.length>=3800||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)))return json({error:'Sesi tidak valid.'},502);
  const exp=JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString()).exp;
  const age=Math.min(3600,Math.floor(Number(exp)-Date.now()/1000));if(!Number.isFinite(age)||age<1)return json({error:'Sesi telah berakhir.'},401);
  const session=await v151Session(t,'admit',{hash:r.hash,actor:r.actor,seat:b.seat});if(session.status!==200)return json({error:session.error},session.status);
  return json({ok:true},200,cookie(t,age));
 }
 if(b.action==='login'){
  if(typeof b.email!=='string'||typeof b.password!=='string'||b.email.length>254||b.password.length>1024)return json({error:'Login tidak valid.'},400);
  const r=await advertising(forward(req,{action:'login',email:b.email,password:b.password}));
  if(!r.ok)return json({error:r.status===401?'Login atau izin admin tidak valid.':'Login belum tersedia.'},r.status);
  const d=await r.json(),t=d.token;
  if(typeof t!=='string'||t.length>=3800||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)))return json({error:'Sesi tidak valid.'},502);
  // Expiration is used only to limit cookie lifetime; authorization is always server-verified.
  const exp=JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString()).exp;
  const age=Math.min(3600,Math.floor(Number(exp)-Date.now()/1000));if(!Number.isFinite(age)||age<1)return json({error:'Sesi telah berakhir.'},401);
  if(v151Active()){const session=await v151Session(t,'admit');if(session.status!==200)return json({error:session.error},session.status);}
  return json({ok:true,revision:v151Active()?'V15.1_SESSION_PILOT':'V12.9'},200,cookie(t,age));
 }
 const t=tokenFrom(req);
 if(!t)return json({error:'Login admin diperlukan.'},401);
 let verifiedSession:Awaited<ReturnType<typeof v151Session>>|undefined;
 if(v151Active()){
  const session=await v151Session(t,'check');
  if(session.status!==200)return json({error:session.error},session.status,session.status===401||session.status===403?cookie('',0):undefined);
  if(!v151Authorize(session,b))return json({error:'Anda tidak memiliki izin untuk tindakan ini.'},403);
  verifiedSession=session;
  if(b.action==='qris_pilot_v1521c2'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>2048||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {pilotAdmin,boundary}=await import('../../lib/cabuci-qris-pilot-v1521c2');if(!boundary(req))return json({error:'Tidak tersedia.'},404);const d=await pilotAdmin(session.actor,b);return json(d,d.ok?200:409);
  }
  if(b.action==='promotion_status_v1521c2'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||Object.keys(b).length!==1||raw.length>2048||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {promotionStatus}=await import('../../lib/cabuci-promotion-status-v1521c2');const d=await promotionStatus();return json(d,d.ok?200:503);
  }
  if(b.action==='commercial_inquiry_v1521c1'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>16384||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {action,...payload}=b;const {inquiryRequest}=await import('../../lib/cabuci-commercial-inquiry-v1521c1');const d=await inquiryRequest(session.actor,'admin',payload);return json(d,d.ok?200:409);
  }
  if(b.action==='ad_rates_v1521b2'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>4096||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {ratesAdmin}=await import('../../lib/cabuci-ad-rates-server-v1521b2');const d=await ratesAdmin(session.actor,b);return json(d,d.ok?200:409);
  }
  if(b.action==='layout_v1521b2'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>4096||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {layoutAdmin}=await import('../../lib/cabuci-layout-server-v1521b2');const d=await layoutAdmin(session.actor,b);return json(d,d.ok?200:409);
  }
  if(b.action==='storage_budget_v15212'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>2048||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {storageBudget}=await import('../../lib/cabuci-storage-status-v15212');
   const result=await storageBudget(session.actor,b);return json(result,result.ok?200:409);
  }
  if(b.action==='storage_status_v15212'){
   if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||Object.keys(b).length!==1||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {storageStatus}=await import('../../lib/cabuci-storage-status-v15212');
   return json(await storageStatus());
  }
  if(b.action==='module'&&b.module==='business'&&b.body&&typeof b.body==='object'&&!Array.isArray(b.body)&&(b.body as Record<string,unknown>).action==='page_v15212'){
   if(!popupMediaPreview||raw.length>2048||Object.keys(b).length!==3)return json({error:'Pagination hanya tersedia di staging.'},403);
   const {commercialPage}=await import('../../lib/cabuci-business-page-v15212');
   return await commercialPage(req,session,b.body as Record<string,unknown>);
  }
  if(b.action==='module'&&b.module==='business'&&b.body&&typeof b.body==='object'&&!Array.isArray(b.body)&&(b.body as Record<string,unknown>).action==='smart_delete'){
   if(!popupMediaPreview||raw.length>2048||Object.keys(b).length!==3||session.seat!==1||session.role!=='super_admin')return json({error:'Akses Super Admin staging diperlukan.'},403);
   const {commercialSmartDelete}=await import('../../lib/cabuci-business-delete-v15212');
   return await commercialSmartDelete(req,session,b.body as Record<string,unknown>);
  }
  if(b.action==='ai_shadow'){if(!popupMediaPreview||session.seat!==1||session.role!=='super_admin'||typeof session.actor!=='string'||raw.length>2048||req.headers.get('origin')!=='https://batam-go-app-git-staging-batam-go.vercel.app'||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Akses ditolak.'},403);const {aiShadow}=await import('../../lib/cabuci-ai-shadow-v151');return await aiShadow(t,session.actor,b);}
  if(b.action==='admin_management'){if(!popupMediaPreview||raw.length>4096)return json({error:'Tidak tersedia.'},404);const m=await fixedManage(t,session,b);return json(m.data,m.status,m.status===401?cookie('',0):undefined);}
  if(b.action==='session')return json({ok:true,revision:'V15.1_SESSION_PILOT',scope:'preview',seat:session.seat,role:session.role,display_name:session.display_name,grants:session.grants,admin_management:popupMediaPreview&&session.seat===1&&session.role==='super_admin',commercial_smart_delete:popupMediaPreview&&session.seat===1&&session.role==='super_admin'});
 }
 if(b.action==='session'){
  const s=await check(t);return s===200?json({ok:true,revision:'V12.9',scope:process.env.VERCEL_ENV??'development'}):json({error:s===503?'Validasi sesi belum tersedia.':'Sesi telah berakhir atau izin dicabut.'},s,s===401||s===403?cookie('',0):undefined);
 }
 if(b.action==='fcm_preflight'){
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!=='https://batam-go-app-git-staging-batam-go.vercel.app')return json({error:'Tidak tersedia.'},404);
  if(Object.keys(b).length!==1)return json({error:'Operasi tidak valid.'},400);
  const status=await check(t);if(status!==200)return json({error:'Validasi admin gagal.'},status);
  const {cabuciFcmCredentialPreflight}=await import('../../lib/cabuci-fcm-preflight-v138');
  return json({ok:true,...await cabuciFcmCredentialPreflight()});
 }
 const payload=b.body;
 if(b.action!=='module'||!payload||typeof payload!=='object'||Array.isArray(payload))return json({error:'Operasi tidak valid.'},400);
 if(b.module==='wanted'){
  const origin='https://batam-go-app-git-staging-batam-go.vercel.app';
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==origin)return json({error:'Tidak tersedia.'},404);
  if(req.headers.get('origin')!==origin||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return json({error:'Login admin diperlukan.'},401);
  if(raw.length>8192)return json({error:'Permintaan terlalu besar.'},413);
  if(!(verifiedSession?.status===200&&Number(verifiedSession.seat)>=2)){const status=await check(t);if(status!==200)return json({error:'Validasi admin gagal.'},status,status===401||status===403?cookie('',0):undefined);}
  const {wantedAdminModule}=await import('../../lib/cabuci-wanted-admin-v140');
  return await wantedAdminModule(payload as Record<string,unknown>);
 }
 if(b.module==='chat')return await chatModule(req,payload as Record<string,unknown>,t,verifiedSession);
 const op=(payload as Record<string,unknown>).action;
 const allowed={ads:['list','preview','save','archive','restore','save_policy','analytics_report','chat_sponsor_set','popup_list','popup_policy','popup_reorder','popup_save','popup_archive','popup_media_upload','popup_media_preview','popup_media_remove','popup_toggle','popup_analytics_report'],business:['list','advertiser','package','contract','status','payment','void','link','unlink'],reports:['catalog','report']} as const;
 const module=b.module;
 if(module!=='ads'&&module!=='business'&&module!=='reports')return json({error:'Modul tidak valid.'},400);
 if(typeof op!=='string'||!(allowed[module] as readonly string[]).includes(op))return json({error:'Operasi modul tidak valid.'},400);
 const handler=module==='ads'?advertising:module==='business'?business:reports;
 // CABUCI_SPONSOR_ADMIN_V135
 // Staging uses a server-verified request capability; legacy still verifies JWT and allowlist.
 const response=await handler(forward(req,payload,t,verifiedSession,module,op));
 const h=new Headers(common);h.set('Content-Type','application/json');if(response.status===401)h.set('Set-Cookie',cookie('',0));
 return new Response(response.body,{status:response.status,headers:h});
 }catch{ return json({error:'Operasi admin gagal. Periksa koneksi server.'},500); }
}

// V13.1 / STEP 05G.2 — admin chat moderation; no additional login.
const CHAT_REV='V13.1_ADMIN_CHAT_API';
const CHAT_ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const CHAT_DB='https://fctgkpsdixykwctepgnv.supabase.co';
const chatUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)&&v!=='00000000-0000-0000-0000-000000000000';
const chatTime=(v:unknown):v is string=>typeof v==='string'&&v.length<=40&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v));
const chatStatuses=['open','in_review','resolved','dismissed'];
const chatReasons=['fraud','personal_data','spam','harassment','prohibited_content','other'];
const chatRole=(v:unknown)=>v==='buyer'||v==='seller';
const chatCount=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
function chatReply(data:Record<string,unknown>,status=200){return Response.json({...data,revision:CHAT_REV},{status,headers:{...common,'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','Vary':'Cookie, Origin','Cross-Origin-Resource-Policy':'same-origin'}});}
const chatFail=(status:number,error:string)=>chatReply({ok:false,error},status);
function chatObject(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v);}
function chatReport(v:unknown,detail=false){
 if(!chatObject(v)||!chatUuid(v.id)||typeof v.reason_code!=='string'||!chatReasons.includes(v.reason_code)||typeof v.status!=='string'||!chatStatuses.includes(v.status)||!chatTime(v.created_at)||(v.reviewed_at!==null&&!chatTime(v.reviewed_at))||typeof v.has_message_evidence!=='boolean'||(detail&&!chatRole(v.reporter_role)))throw Error('invalid report');
 return {id:v.id,reason_code:v.reason_code,status:v.status,created_at:v.created_at,reviewed_at:v.reviewed_at,has_message_evidence:v.has_message_evidence,...(detail?{reporter_role:v.reporter_role}:{})};
}
async function chatModule(req:Request,b:Record<string,unknown>,token:string,session?:Awaited<ReturnType<typeof v151Session>>){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==CHAT_ORIGIN)return chatFail(404,'Tidak tersedia.');
 if(req.headers.get('origin')!==CHAT_ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')return chatFail(403,'Permintaan tidak diizinkan.');
 if((req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith(NAME+'=')).length!==1)return chatFail(401,'Login admin diperlukan.');
 const oldBase=process.env.CABUCI_ADS_SUPABASE_URL?.trim(),oldKey=process.env.CABUCI_ADS_SUPABASE_ANON_KEY?.trim();
 const ids=process.env.CABUCI_ADS_ADMIN_IDS?.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
 const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
 const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!oldBase||!oldKey||!ids?.length||base!==CHAT_DB||!secret?.startsWith('sb_secret_'))return chatFail(503,'Layanan belum tersedia.');
 try{
  let actor:string;
  if(v151Active()&&session?.status===200&&Number(session.seat)>=2&&chatUuid(session.actor)&&v151Authorize(session,{action:'module',module:'chat',body:b})){actor=session.actor;}else{
  const old=new URL(oldBase);
  if(old.protocol!=='https:'||old.username||old.password||old.pathname!=='/'||old.search||old.hash||old.origin===CHAT_DB)return chatFail(503,'Layanan belum tersedia.');
  const auth=await fetch(new URL('/auth/v1/user',old),{headers:{apikey:oldKey,Authorization:`Bearer ${token}`},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!auth.ok)return chatFail([400,401,403,404].includes(auth.status)?401:auth.status===429?429:503,'Validasi admin gagal.');
  const user:unknown=await auth.json();
  if(!chatObject(user)||!chatUuid(user.id)||user.is_anonymous===true||!ids.includes(user.id.toLowerCase()))return chatFail(403,'Akses admin ditolak.');
  actor=user.id;
  }
  let fn:string,args:Record<string,unknown>;
  const op=b.action;
  const only=(keys:string[])=>Object.keys(b).every(k=>keys.includes(k));
  if(op==='queue'){
   const status=b.status??null,limit=b.limit??30,at=b.before_at??null,id=b.before_id??null;
   if(!only(['action','status','limit','before_at','before_id'])||(status!==null&&(typeof status!=='string'||!chatStatuses.includes(status)))||!chatCount(limit)||limit<1||limit>50||(at===null)!==(id===null)||(at!==null&&(!chatTime(at)||!chatUuid(id))))return chatFail(400,'Filter tidak valid.');
   fn='cabuci_admin_chat_queue_v131';args={p_admin_id:actor,p_status:status,p_limit:limit,p_before_at:at,p_before_id:id};
  }else if(op==='detail'){
   const evidence=b.include_evidence??false;
   if(!only(['action','report_id','include_evidence'])||!chatUuid(b.report_id)||typeof evidence!=='boolean')return chatFail(400,'Laporan tidak valid.');
   fn='cabuci_admin_chat_report_detail_v131';args={p_admin_id:actor,p_report_id:b.report_id,p_include_evidence:evidence};
  }else if(op==='review'){
   if(!only(['action','report_id','outcome'])||!chatUuid(b.report_id)||(b.outcome!=='resolved'&&b.outcome!=='dismissed'))return chatFail(400,'Keputusan tidak valid.');
   fn='cabuci_admin_chat_review_v131';args={p_admin_id:actor,p_report_id:b.report_id,p_outcome:b.outcome};
  }else return chatFail(400,'Operasi modul tidak valid.');
  const r=await fetch(CHAT_DB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:secret,'Content-Type':'application/json'},body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok){const e=await r.json().catch(()=>null);if(e?.code==='42501')return chatFail(403,'Akses ditolak.');if(e?.code==='22023')return chatFail(400,'Permintaan tidak valid.');if(e?.code==='P0002')return chatFail(404,'Laporan atau bukti tidak ditemukan.');if(e?.code==='55000')return chatFail(409,'Laporan sudah ditutup.');return chatFail(r.status===429?429:503,'Layanan belum tersedia.');}
  const d:unknown=await r.json();if(!chatObject(d)||d.ok!==true)return chatFail(502,'Respons layanan tidak valid.');
  if(op==='queue'){
   const lim=Number(args.p_limit);
   if(!Array.isArray(d.reports)||d.reports.length>lim||typeof d.has_more!=='boolean'||(d.has_more&&d.reports.length!==lim)||!chatObject(d.counts))return chatFail(502,'Respons layanan tidak valid.');
   const items=d.reports.map(x=>chatReport(x));const counts:Record<string,number>={};for(const k of [...chatStatuses,'total']){const v=d.counts[k];if(!chatCount(v))return chatFail(502,'Respons layanan tidak valid.');counts[k]=v;}
   const last=items[items.length-1];return chatReply({ok:true,reports:items,counts,has_more:d.has_more,next_cursor:d.has_more&&last?{before_at:last.created_at,before_id:last.id}:null});
  }
  if(op==='detail'){
   const report=chatReport(d.report,true);if(report.id!==b.report_id)return chatFail(502,'Respons layanan tidak valid.');
   let evidence:null|Record<string,unknown>=null;
   if(d.evidence!==null){const v=d.evidence;if(args.p_include_evidence!==true||!report.has_message_evidence||!chatObject(v)||!chatCount(v.message_no)||v.message_no<1||typeof v.body!=='string'||v.body.length>8000||!chatRole(v.sender_role)||v.sender_role===report.reporter_role||!chatTime(v.created_at))return chatFail(502,'Respons layanan tidak valid.');evidence={message_no:v.message_no,body:v.body,sender_role:v.sender_role,created_at:v.created_at};}
   return chatReply({ok:true,report,evidence});
  }
  if(d.report_id!==b.report_id||d.status!==b.outcome||!chatTime(d.reviewed_at))return chatFail(502,'Respons layanan tidak valid.');
  return chatReply({ok:true,report_id:d.report_id,status:d.status,reviewed_at:d.reviewed_at});
 }catch{return chatFail(503,'Layanan belum tersedia.');}
}
