import {businessWA} from "./business-wa";
import {screenChatText} from '../api/cabuci-chat/_privacy';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid=(v:unknown):v is string=>typeof v==='string'&&UUID.test(v)&&v!=='00000000-0000-0000-0000-000000000000';
const formats=['tile','landscape','floating','opening','top'];
const periods=['week','month'];
export async function inquiryRequest(actor:string,role:'customer'|'admin',b:Record<string,unknown>){
 const error=(error:string)=>({ok:false,error});
 const op=b.op;
 if(!uuid(actor)||typeof op!=='string'||!['list','detail','create','send','close'].includes(op)||role==='admin'&&op==='create'||role==='customer'&&op==='close')return error('Permintaan tidak diizinkan.');
 const fields=op==='list'?['op','offset']:op==='detail'?['op','id','offset']:op==='create'?['op','id','nonce','format','period','body','whatsapp']:op==='send'?['op','id','nonce','body']:['op','id'];
 if(Object.keys(b).length!==fields.length||!fields.every(k=>Object.prototype.hasOwnProperty.call(b,k)))return error('Permintaan tidak valid.');
 if(op!=='list'&&!uuid(b.id)||['create','send'].includes(op)&&!uuid(b.nonce)||op==='create'&&(b.id!==b.nonce||typeof b.format!=='string'||!formats.includes(b.format)||typeof b.period!=='string'||!periods.includes(b.period)))return error('Permintaan tidak valid.');
 const offset=b.offset??0;if(typeof offset!=='number'||!Number.isSafeInteger(offset)||offset<0||offset>100000)return error('Halaman tidak valid.');
 let body:null|string=null;if(op==='create'||op==='send'){const checked=screenChatText(b.body);if(checked.ok===false)return error(checked.message);body=checked.body;}
 if(op==="create"){
   const wa=businessWA(b.whatsapp);
   if(!wa)return error("Periksa nomor WhatsApp aktif Anda.");
   body="WhatsApp: "+wa+"\n\n"+body;
   if(body.length>2000)return error("Persingkat kebutuhan iklan Anda.");
 }
 const base=process.env.CABUCI_ADS_SUPABASE_URL?.trim().replace(/\/$/,'');const key=process.env.CABUCI_ADS_SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(base!=='https://ovtkimgnklricbyyrvln.supabase.co'||!key)return error('Layanan iklan belum tersedia.');
 try{const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const r=await fetch(base+'/rest/v1/rpc/cabuci_inquiry_v1521c1',{method:'POST',headers,body:JSON.stringify({p_scope:'preview',p_actor:actor,p_role:role,p_op:op,p_id:b.id??null,p_nonce:b.nonce??null,p_format:b.format??null,p_period:b.period??null,p_body:body,p_offset:offset}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)return error('Layanan iklan belum tersedia. Coba lagi.');const d=await r.json();if(d?.ok!==true||(op==='create'&&d.id!==b.id))return error(d?.code==='limit'?'Batas percakapan tercapai. Hubungi Admin melalui percakapan yang sudah ada.':d?.code==='closed'?'Percakapan telah ditutup.':'Permintaan tidak tersedia.');return d;
 }catch{return error('Koneksi gagal. Coba lagi.');}
}
