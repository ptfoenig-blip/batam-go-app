// Server only; fixed projects, fixed read-only RPCs, no client-selected action or URL.
const ads='https://ovtkimgnklricbyyrvln.supabase.co';
const market='https://fctgkpsdixykwctepgnv.supabase.co';
type Report={ok:boolean;data?:Record<string,unknown>;error?:string};
async function read(kind:'commercial'|'marketplace',fn:string,args:Record<string,unknown>={p_scope:'preview'}):Promise<Report>{
 const isAds=kind==='commercial',base=isAds?ads:market;
 const configured=(isAds?process.env.CABUCI_ADS_SUPABASE_URL:process.env.CABUCI_SELLER_SUPABASE_URL)?.trim().replace(/\/$/,'');
 const key=(isAds?process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY:process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY)?.trim();
 if(configured!==base||!key||(!isAds&&!key.startsWith('sb_secret_')))return {ok:false,error:'Konfigurasi database belum tersedia.'};
 try{const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(base+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)return {ok:false,error:'Laporan belum tersedia.'};
 const data=await r.json();if(!data||data.ok!==true||data.scope!=='preview'||(['cabuci_retention_status_v15212','cabuci_capacity_status_v15212'].includes(fn)&&data.project_kind!==kind))return {ok:false,error:'Laporan tidak valid atau belum dipindai.'};
 return {ok:true,data};}catch{return {ok:false,error:'Koneksi database gagal.'};}
}
export async function storageStatus(){
 const [commercial,marketplace,temporary,cleanup,lifecycle,commercialCapacity,marketplaceCapacity]=await Promise.all([
 read('commercial','cabuci_retention_status_v15212'),read('marketplace','cabuci_retention_status_v15212'),read('commercial','cabuci_temporary_cleanup_status_v15212'),read('commercial','cabuci_commercial_cleanup_status_v15212'),read('marketplace','cabuci_listing_lifecycle_plan_v15212',{p_scope:'preview',p_view:'summary',p_limit:25,p_offset:0}),read('commercial','cabuci_capacity_status_v15212'),read('marketplace','cabuci_capacity_status_v15212')]);
 return {ok:true,scope:'preview',commercial,marketplace,temporary,cleanup,lifecycle,commercialCapacity,marketplaceCapacity};
}

export async function storageBudget(actor:string,b:Record<string,unknown>){
 const allowed=['action','kind','version','database_mib','media_mib'];
 const int=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
 const budget=(v:unknown)=>v===null||int(v,1,1048576);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actor)||Object.keys(b).length!==allowed.length||!allowed.every(k=>Object.prototype.hasOwnProperty.call(b,k))||(b.kind!=='commercial'&&b.kind!=='marketplace')||!int(b.version,0,Number.MAX_SAFE_INTEGER)||!budget(b.database_mib)||!budget(b.media_mib))return {ok:false,error:'Pengaturan tidak valid.'};
 return read(b.kind,'cabuci_capacity_budget_v15212',{p_scope:'preview',p_actor:actor,p_expected_version:b.version,p_database_mib:b.database_mib,p_media_mib:b.media_mib});
}
