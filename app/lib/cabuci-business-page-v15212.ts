import {v151Active} from './cabuci-admin-session-v151';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const views=['advertisers','packages','contracts','payments','links','audit','summary','contract_detail','campaign_choices','expiring'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
type Session={status:number;seat?:number;role?:string;actor?:string;grants?:string[]};
export async function commercialPage(req:Request,s:Session,b:Record<string,unknown>){
 const permit=s.seat===1?s.role==='super_admin':Number.isInteger(s.seat)&&Number(s.seat)>=2&&Number(s.seat)<=5&&s.role!=='super_admin'&&Array.isArray(s.grants)&&s.grants.includes('business');
 if(!v151Active()||process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN||req.headers.get('origin')!==ORIGIN||s.status!==200||!permit||!s.actor||!uuid.test(s.actor)||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith('__Host-cabuci_admin=')).length!==1)return fail(403,'Akses Commercial staging diperlukan.');
 const {view,page=1,size=25,search='',contract=null,active_only=false}=b;
 if(b.action!=='page_v15212'||Object.keys(b).some(k=>!['action','view','page','size','search','contract','active_only'].includes(k))||typeof view!=='string'||!views.includes(view)||typeof page!=='number'||!Number.isInteger(page)||page<1||page>10000||typeof size!=='number'||!Number.isInteger(size)||size<1||size>50||typeof search!=='string'||search.length>100||typeof active_only!=='boolean'||(contract!==null&&(typeof contract!=='string'||!uuid.test(contract)))||(['payments','links','contract_detail'].includes(view)!==(contract!==null))||(active_only&&!['advertisers','packages'].includes(view)))return fail(400,'Parameter halaman tidak valid.');
 try{
  const key=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!key)return fail(503,'Layanan data belum tersedia.');
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};
  if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  const r=await fetch(DB+'/rest/v1/rpc/'+(['campaign_choices','expiring','links'].includes(view)?'cabuci_business_page_v15212b':'cabuci_business_page_v15212'),{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_view:view,p_page:page,p_size:size,p_search:search,p_contract:contract,p_active_only:active_only}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return fail(503,'Data belum tersedia.');const d=await r.json();
  if(d?.ok===false)return fail(d.reason==='not_found'?404:400,'Permintaan data ditolak.');
  if(d?.ok!==true||d.scope!=='preview'||d.view!==view||typeof d.today!=='string')return fail(502,'Respons data tidak valid.');
  if(view==='summary'){if(!d.summary||typeof d.summary.cash_month_idr!=='string'||typeof d.summary.outstanding_idr!=='string')return fail(502,'Ringkasan tidak valid.');}
  else if(view==='contract_detail'){if(!d.detail||d.detail.id!==contract)return fail(502,'Detail tidak valid.');}
  else if(d.page!==page||d.page_size!==size||!Array.isArray(d.rows)||d.rows.length>size||!Number.isSafeInteger(d.total)||d.total<0||typeof d.has_next!=='boolean')return fail(502,'Halaman tidak valid.');
  return reply(d);
 }catch{return fail(503,'Data belum tersedia. Coba lagi.');}
}
