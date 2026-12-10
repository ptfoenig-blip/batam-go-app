// Fixed Marketplace project; read-only readiness endpoint. Never receives provider secrets or payment events.
export async function promotionStatus(){
 const target='https://fctgkpsdixykwctepgnv.supabase.co';
 const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'');
 const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 const fail=(error:string)=>({ok:false,error});
 if(base!==target||!key?.startsWith('sb_secret_'))return fail('Konfigurasi Marketplace belum tersedia.');
 try{
  const r=await fetch(target+'/rest/v1/rpc/cabuci_promotion_status_v1521c2',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:'preview'}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return fail('Fondasi promosi belum tersedia.');
  const d=await r.json();
  if(!d||d.ok!==true||d.scope!=='preview'||d.revision!=='V15.2.1C2A_REVENUE_FOUNDATION'||d.checkout_enabled!==false||d.activation_enabled!==false||d.ranking_enabled!==false||!Array.isArray(d.plans)||d.plans.length!==3)return fail('Status fondasi tidak valid.');
  return d;
 }catch{return fail('Koneksi Marketplace gagal.');}
}
