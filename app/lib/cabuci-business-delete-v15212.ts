// CABUCI V15.2.1B1.2 — service-only, preview-only Commercial deletion.
import {v151Active} from './cabuci-admin-session-v151';
const DB='https://ovtkimgnklricbyyrvln.supabase.co';
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const messages:Record<string,string>={preview_only:'Hanya tersedia di staging.',invalid_request:'Permintaan tidak valid.',invalid_entity:'Jenis data tidak dapat dihapus.',not_found:'Data tidak ditemukan. Refresh daftar.',stale:'Data sudah berubah. Refresh daftar.',linked_contract:'Tidak dapat dihapus: masih memiliki kontrak.',archive_first:'Arsipkan melalui Edit terlebih dahulu.',protected_contract:'Hanya kontrak draf tanpa relasi yang boleh dihapus.',linked_payment:'Tidak dapat dihapus: memiliki riwayat pembayaran.',linked_campaign:'Tidak dapat dihapus: memiliki relasi campaign.',linked_record:'Tidak dapat dihapus: masih memiliki relasi.'};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
type Session={status:number;seat?:number;role?:string;actor?:string};
export async function commercialSmartDelete(req:Request,session:Session,body:Record<string,unknown>){
 if(!v151Active()||new URL(req.url).origin!==ORIGIN||req.headers.get('origin')!==ORIGIN||session.status!==200||session.seat!==1||session.role!=='super_admin'||!session.actor||!uuid.test(session.actor)||(req.headers.get('cookie')||'').split(';').filter(x=>x.trim().startsWith('__Host-cabuci_admin=')).length!==1)return fail(403,'Akses Super Admin staging diperlukan.');
 if(Object.keys(body).length!==5||!Object.keys(body).every(k=>['action','entity','id','version','execute'].includes(k))||body.action!=='smart_delete'||typeof body.entity!=='string'||!['advertiser','package','contract'].includes(body.entity)||typeof body.id!=='string'||!uuid.test(body.id)||typeof body.version!=='string'||body.version.length>80||!Number.isFinite(Date.parse(body.version))||typeof body.execute!=='boolean')return fail(400,'Permintaan Delete tidak valid.');
 try{
  const key=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB||!key)return fail(503,'Layanan Delete belum tersedia.');
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};
  if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  const r=await fetch(DB+'/rest/v1/rpc/cabuci_business_smart_delete_v15212',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_actor:session.actor,p_entity:body.entity,p_id:body.id,p_version:body.version,p_execute:body.execute}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return fail(503,'Layanan Delete gagal. Refresh sebelum mengulang.');
  const d=await r.json();
  if(d?.ok===false)return fail(409,typeof d.reason==='string'&&Object.prototype.hasOwnProperty.call(messages,d.reason)?messages[d.reason]:'Penghapusan ditolak.');
  if(d?.ok!==true||d.eligible!==true||d.scope!=='preview'||d.deleted!==body.execute)return fail(502,'Respons Delete tidak valid. Refresh daftar.');
  return reply({ok:true,eligible:true,deleted:d.deleted,scope:'preview'});
 }catch{return fail(503,'Layanan Delete belum tersedia. Refresh sebelum mengulang.');}
}
