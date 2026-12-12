import { v151Active, v151Session } from '../../lib/cabuci-admin-session-v151';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const COOKIE = '__Host-cabuci_admin';
const HEADERS = {'Cache-Control':'no-store, private','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply = (data: unknown, status = 200) => Response.json(data, {status, headers: HEADERS});
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const integer = (v: unknown): v is number => finite(v) && Number.isSafeInteger(v);
const timestamp = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v));
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const projects = {
 marketplace: {url:'https://fctgkpsdixykwctepgnv.supabase.co',urlEnv:'CABUCI_SELLER_SUPABASE_URL',keyEnv:'CABUCI_SELLER_SUPABASE_SECRET_KEY',kind:'marketplace',revision:'CABUCI_STEP15S2C1'},
 advertising: {url:'https://ovtkimgnklricbyyrvln.supabase.co',urlEnv:'CABUCI_ADS_SUPABASE_URL',keyEnv:'CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY',kind:'commercial',revision:'CABUCI_STEP15S2C2'}
} as const;
type Project = keyof typeof projects;
function getToken(req: Request) {
 const items=(req.headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(COOKIE+'='));
 if(items.length!==1)return '';
 const token=items[0].slice(COOKIE.length+1);
 return token.length<3800&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)?token:'';
}
function credentials(project: Project) {
 const config=projects[project];
 if(process.env[config.urlEnv]?.trim().replace(/\/$/,'')!==config.url)throw Error('configuration');
 const key=process.env[config.keyEnv]?.trim()||'';
 if(key.startsWith('sb_secret_')&&key.length>10)return {apikey:key};
 if(project==='advertising'){
  try{
   const parts=key.split('.');
   if(parts.length===3&&JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8')).role==='service_role')return {apikey:key,Authorization:`Bearer ${key}`};
  }catch{/* no credentials exposed */}
 }
 throw Error('configuration');
}
// Only expose the documented health metrics; never forward arbitrary upstream payloads.
function selectHealth(value: unknown, project: Project) {
 const expected=projects[project];
 if(!object(value)||value.result!=='SYSTEM_HEALTH_STATUS'||value.scope!=='preview'||value.project_kind!==expected.kind||value.revision!==expected.revision||!timestamp(value.observed_at))throw Error('invalid_health');
 const c=value.capacity,p=value.policy;
 if(!object(c)||!object(p)||p.scope!=='preview'||p.project_kind!==expected.kind||typeof p.cleanup_enabled!=='boolean')throw Error('invalid_health');
 const counts=['database_bytes','known_media_bytes','media_object_count','unknown_size_count','version'] as const;
 const rates=['database_mib','media_mib','database_budget_pct','known_media_budget_pct'] as const;
 if(!counts.every(k=>integer(c[k]))||!rates.every(k=>finite(c[k]))||!finite(c.database_mib)||!finite(c.media_mib)||c.database_mib===0||c.media_mib===0)throw Error('invalid_health');
 if(!finite(p.optimization_pct)||!finite(p.high_pct)||!finite(p.critical_pct)||p.optimization_pct>=p.high_pct||p.high_pct>=p.critical_pct||p.critical_pct>100)throw Error('invalid_health');
 if(!Array.isArray(value.buckets)||value.buckets.length>100||!Array.isArray(value.scheduled_jobs)||value.scheduled_jobs.length>100)throw Error('invalid_health');
 const buckets=value.buckets.map((b:unknown)=>{
  if(!object(b)||typeof b.bucket_id!=='string'||b.bucket_id.length>100||typeof b.is_public!=='boolean'||!integer(b.known_bytes)||!integer(b.object_count)||!integer(b.unknown_size_count))throw Error('invalid_health');
  return {bucket_id:b.bucket_id,is_public:b.is_public,known_bytes:b.known_bytes,object_count:b.object_count,unknown_size_count:b.unknown_size_count};
 });
 const jobs=value.scheduled_jobs.map((j:unknown)=>{
  if(!object(j)||!integer(j.jobid)||typeof j.jobname!=='string'||j.jobname.length>150||typeof j.active!=='boolean'||typeof j.schedule!=='string'||j.schedule.length>100||!integer(j.failures_7d))throw Error('invalid_health');
  for(const k of ['last_success_at','last_run_started_at','last_run_ended_at'])if(j[k]!==null&&!timestamp(j[k]))throw Error('invalid_health');
  if(j.last_run_status!==null&&(typeof j.last_run_status!=='string'||j.last_run_status.length>40))throw Error('invalid_health');
  return {jobid:j.jobid,jobname:j.jobname,active:j.active,schedule:j.schedule,failures_7d:j.failures_7d,last_run_status:j.last_run_status,last_success_at:j.last_success_at,last_run_started_at:j.last_run_started_at,last_run_ended_at:j.last_run_ended_at};
 });
 const base={scope:'preview',project_kind:expected.kind,observed_at:value.observed_at,capacity:{database_bytes:c.database_bytes,known_media_bytes:c.known_media_bytes,media_object_count:c.media_object_count,unknown_size_count:c.unknown_size_count,version:c.version,database_mib:c.database_mib,media_mib:c.media_mib,database_budget_pct:c.database_budget_pct,known_media_budget_pct:c.known_media_budget_pct},policy:{optimization_pct:p.optimization_pct,high_pct:p.high_pct,critical_pct:p.critical_pct,cleanup_enabled:p.cleanup_enabled},buckets,scheduled_jobs:jobs,cpu_pct:null,ram_pct:null,provider_quota_pct:null,budget_is_internal_not_provider_quota:true};
 if(project==='marketplace'){
  const i=value.photo_integrity,w=value.photo_cleaner;
  if(!object(i)||!integer(i.listing_photo_references)||!integer(i.missing_listing_photo_objects)||!object(w))throw Error('invalid_health');
  const boolKeys=['worker_enabled','lease_released','dummy_fixture_exists','last_dispatch_ok','lease_currently_active','expected_scheduler_active'] as const;
  const numKeys=['last_failed','last_removed','last_skipped','last_attempted','eligible_cancelled_photos','http_status'] as const;
  // An unavailable worker status is not silently converted to a successful run.
  if(!boolKeys.every(k=>typeof w[k]==='boolean'||w[k]===null)||!numKeys.every(k=>integer(w[k])||w[k]===null))throw Error('invalid_health');
  for(const k of ['worker_last_run_at','dispatcher_last_run_at'])if(w[k]!==null&&!timestamp(w[k]))throw Error('invalid_health');
  if(w.last_dispatch_mode!==null&&(typeof w.last_dispatch_mode!=='string'||w.last_dispatch_mode.length>40))throw Error('invalid_health');
  const cleaner=Object.fromEntries([...boolKeys,...numKeys,'worker_last_run_at','dispatcher_last_run_at','last_dispatch_mode'].map(k=>[k,w[k]]));
  return {...base,photo_integrity:{listing_photo_references:i.listing_photo_references,missing_listing_photo_objects:i.missing_listing_photo_objects},photo_cleaner:cleaner};
 }
 const i=value.inventory,o=value.observation;
 if(!object(i)||!object(o)||!['referenced_keep','unresolved_keep','missing_references'].every(k=>integer(i[k]))||!['due_for_review','registered_objects','deletion_approved_count'].every(k=>integer(o[k]))||(o.earliest_review_at!==null&&!timestamp(o.earliest_review_at)))throw Error('invalid_health');
 return {...base,inventory:{referenced_keep:i.referenced_keep,unresolved_keep:i.unresolved_keep,missing_references:i.missing_references},observation:{due_for_review:o.due_for_review,registered_objects:o.registered_objects,deletion_approved_count:o.deletion_approved_count,earliest_review_at:o.earliest_review_at}};
}
async function readProject(project: Project) {
 try{
  const h=new Headers(credentials(project) as Record<string,string>);h.set('Content-Type','application/json');
  const response=await fetch(projects[project].url+'/rest/v1/rpc/cabuci_system_health_s2',{method:'POST',headers:h,body:'{}',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok)return {ok:false as const,status:'UNAVAILABLE'};
  return {ok:true as const,data:selectHealth(await response.json(),project)};
 }catch{return {ok:false as const,status:'UNAVAILABLE'};}
}
export async function POST(req: Request) {
 try{
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN||!v151Active())return reply({ok:false,error:'Tidak tersedia.'},404);
  if(req.headers.get('origin')!==ORIGIN||req.headers.get('sec-fetch-site')==='cross-site')return reply({ok:false,error:'Permintaan tidak diizinkan.'},403);
  const token=getToken(req);if(!token)return reply({ok:false,error:'Login admin diperlukan.'},401);
  const session=await v151Session(token,'check');
  if(session.status!==200)return reply({ok:false,error:'Sesi admin tidak tersedia.'},session.status===401?401:session.status===403?403:503);
  if(session.seat!==1||session.role!=='super_admin'||!uuid(session.actor))return reply({ok:false,error:'Akses Super Admin diperlukan.'},403);
  // Read-only endpoint: no input selects a project, function, scope or credential.
  // A zero-byte POST can still have a non-null ReadableStream in Next.js.
  // Reject actual payload bytes, without buffering arbitrary request bodies.
  if(req.body!==null){
   const reader=req.body.getReader();
   try{
    for(;;){
     const {done,value}=await reader.read();
     if(done)break;
     if(value.byteLength>0)return reply({ok:false,error:'Permintaan tidak memerlukan data.'},400);
    }
   }finally{await reader.cancel().catch(()=>{});}
  }
  const [marketplace,advertising]=await Promise.all([readProject('marketplace'),readProject('advertising')]);
  return reply({ok:marketplace.ok&&advertising.ok,revision:'CABUCI_STEP15S2D',scope:'preview',marketplace,advertising},marketplace.ok&&advertising.ok?200:503);
 }catch{return reply({ok:false,error:'Layanan kesehatan belum tersedia.'},503);}
}
