import { POST as advertising } from '../cabuci-ads/route';
import { POST as business } from '../cabuci-business/route';
import { POST as reports } from '../cabuci-reports/route';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NAME = '__Host-cabuci_admin';
const common = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (data:unknown,status=200,cookie?:string)=>Response.json(data,{status,headers:{...common,...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie = (value:string,age:number)=>`${NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
function tokenFrom(req:Request){const value=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(NAME+'='))?.slice(NAME.length+1)??'';return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)&&value.length<3800?value:'';}
function originOK(req:Request){const origin=req.headers.get('origin');if(!origin||req.headers.get('sec-fetch-site')==='cross-site')return false;try{return new URL(origin).origin===new URL(req.url).origin;}catch{return false;}}
function forward(req:Request,body:unknown,token=''){return new Request(req.url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});}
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
 if(Number(req.headers.get('content-length')||0)>380000)return json({error:'Request terlalu besar.'},413);
 try{
 const raw=await req.text();if(raw.length>380000)return json({error:'Request terlalu besar.'},413);
 let b:Record<string,unknown>;try{b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return json({error:'JSON tidak valid.'},400);}
 if(b.action==='logout')return json({ok:true},200,cookie('',0));
 if(b.action==='login'){
  if(typeof b.email!=='string'||typeof b.password!=='string'||b.email.length>254||b.password.length>1024)return json({error:'Login tidak valid.'},400);
  const r=await advertising(forward(req,{action:'login',email:b.email,password:b.password}));
  if(!r.ok)return json({error:r.status===401?'Login atau izin admin tidak valid.':'Login belum tersedia.'},r.status);
  const d=await r.json(),t=d.token;
  if(typeof t!=='string'||t.length>=3800||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)))return json({error:'Sesi tidak valid.'},502);
  // Expiration is used only to limit cookie lifetime; authorization is always server-verified.
  const exp=JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString()).exp;
  const age=Math.min(3600,Math.floor(Number(exp)-Date.now()/1000));if(!Number.isFinite(age)||age<1)return json({error:'Sesi telah berakhir.'},401);
  return json({ok:true,revision:'V12.9'},200,cookie(t,age));
 }
 const t=tokenFrom(req);
 if(!t)return json({error:'Login admin diperlukan.'},401);
 if(b.action==='session'){
  const s=await check(t);return s===200?json({ok:true,revision:'V12.9',scope:process.env.VERCEL_ENV??'development'}):json({error:s===503?'Validasi sesi belum tersedia.':'Sesi telah berakhir atau izin dicabut.'},s,s===401||s===403?cookie('',0):undefined);
 }
 const payload=b.body;
 if(b.action!=='module'||!payload||typeof payload!=='object'||Array.isArray(payload))return json({error:'Operasi tidak valid.'},400);
 const op=(payload as Record<string,unknown>).action;
 const allowed={ads:['list','preview','save','archive','restore','save_policy','analytics_report'],business:['list','advertiser','package','contract','status','payment','void','link','unlink'],reports:['catalog','report']} as const;
 const module=b.module;
 if(module!=='ads'&&module!=='business'&&module!=='reports')return json({error:'Modul tidak valid.'},400);
 if(typeof op!=='string'||!(allowed[module] as readonly string[]).includes(op))return json({error:'Operasi modul tidak valid.'},400);
 const handler=module==='ads'?advertising:module==='business'?business:reports;
 // Every original handler independently verifies the Supabase JWT and administrator allowlist.
 const response=await handler(forward(req,payload,t));
 const h=new Headers(common);h.set('Content-Type','application/json');if(response.status===401)h.set('Set-Cookie',cookie('',0));
 return new Response(response.body,{status:response.status,headers:h});
 }catch{ return json({error:'Operasi admin gagal. Periksa koneksi server.'},500); }
}
