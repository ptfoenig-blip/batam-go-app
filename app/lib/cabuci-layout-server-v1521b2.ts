import {validLayout} from './cabuci-layout-v1521b2';
const BASE='https://ovtkimgnklricbyyrvln.supabase.co';
export const LAYOUT_ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
export function layoutPreview(req:Request){return process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging'&&new URL(req.url).origin===LAYOUT_ORIGIN;}
export async function layoutRpc(op:string,actor:string|null=null,version:number|null=null,config:unknown=null,target:number|null=null){
 const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');const key=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(base!==BASE||!key)return {ok:false,error:'Konfigurasi desain belum tersedia.'};
 try{const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(BASE+'/rest/v1/rpc/cabuci_layout_v1521b2',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_op:op,p_actor:actor,p_expected:version,p_config:config,p_target:target}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
 if(!r.ok)return {ok:false,error:'Layanan desain belum tersedia.'};const d=await r.json();if(d?.ok!==true)return {ok:false,error:'Pengaturan ditolak atau versi sudah berubah. Muat ulang.'};return d;
 }catch{return {ok:false,error:'Koneksi desain gagal.'};}
}
export async function layoutAdmin(actor:string,b:Record<string,unknown>){
 const keys=(ks:string[])=>Object.keys(b).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(b,k));
 const version=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
 if(!/^[0-9a-f-]{36}$/i.test(actor))return {ok:false,error:'Sesi tidak valid.'};
 if(b.op==='read'&&keys(['action','op']))return layoutRpc('read',actor);
 if(!version(b.version))return {ok:false,error:'Versi tidak valid.'};
 if(b.op==='save'&&keys(['action','op','version','config'])&&validLayout(b.config))return layoutRpc('save',actor,b.version,b.config);
 if(b.op==='publish'&&keys(['action','op','version']))return layoutRpc('publish',actor,b.version);
 if(b.op==='rollback'&&keys(['action','op','version','target'])&&version(b.target))return layoutRpc('rollback',actor,b.version,null,b.target);
 return {ok:false,error:'Pengaturan tidak valid.'};
}
