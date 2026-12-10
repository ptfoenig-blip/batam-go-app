import {validRates} from './cabuci-ad-rates-v1521b2';
export async function ratesAdmin(actor:string,b:Record<string,unknown>){
 const keys=(ks:string[])=>Object.keys(b).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(b,k));
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actor))return {ok:false,error:'Sesi tidak valid.'};
 const read=b.op==='read'&&keys(['action','op']);const save=b.op==='save'&&keys(['action','op','version','rates'])&&typeof b.version==='number'&&Number.isSafeInteger(b.version)&&b.version>=0&&validRates(b.rates);
 if(!read&&!save)return {ok:false,error:'Tarif tidak valid.'};
 const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');const key=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(base!=='https://ovtkimgnklricbyyrvln.supabase.co'||!key)return {ok:false,error:'Konfigurasi tarif belum tersedia.'};
 try{const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(base+'/rest/v1/rpc/cabuci_ad_rates_v1521b2',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_op:b.op,p_actor:actor,p_expected:save?b.version:null,p_rates:save?b.rates:null}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
 if(!r.ok)return {ok:false,error:'Layanan tarif belum tersedia.'};const d=await r.json();if(d?.ok!==true||!validRates(d.rates)||!Number.isSafeInteger(d.version)||!Array.isArray(d.history))return {ok:false,error:'Tarif ditolak atau versi berubah. Muat ulang.'};return d;
 }catch{return {ok:false,error:'Koneksi tarif gagal.'};}
}
