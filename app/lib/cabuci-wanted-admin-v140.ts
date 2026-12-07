// CABUCI V14.0: called only by the authenticated unified admin gateway.
const DB='https://fctgkpsdixykwctepgnv.supabase.co';
const states=['pending','approved','rejected','withdrawn','expired'];
const reasons=['spam','contact_details','prohibited','misleading','other'];
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const time=(v:unknown):v is string=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v));
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie, Origin'}});
const fail=(status:number,error:string)=>reply({ok:false,error},status);
export async function wantedAdminModule(b:Record<string,unknown>){
 const secret=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
 if(!secret||process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==DB)return fail(503,'Layanan moderasi belum tersedia.');
 let fn:string,args:Record<string,unknown>;
 if(b.action==='queue'){
  if(Object.keys(b).some(k=>!['action','state','before_at','before_id'].includes(k))||typeof b.state!=='string'||!states.includes(b.state))return fail(400,'Filter tidak valid.');
  const at=b.before_at??null,id=b.before_id??null;
  if(!((at===null&&id===null)||(time(at)&&uuid(id))))return fail(400,'Halaman tidak valid.');
  fn='cabuci_wanted_admin_queue_v140';args={p_scope:'preview',p_state:b.state,p_before_at:at,p_before_id:id};
 }else if(b.action==='decide'){
  if(Object.keys(b).some(k=>!['action','id','decision','expected_state','reason'].includes(k))||!uuid(b.id))return fail(400,'Keputusan tidak valid.');
  const valid=(b.decision==='approve'&&b.expected_state==='pending'&&b.reason==='reviewed')||((b.decision==='reject'&&b.expected_state==='pending'||b.decision==='hide'&&b.expected_state==='approved')&&typeof b.reason==='string'&&reasons.includes(b.reason));
  if(!valid)return fail(400,'Keputusan tidak valid.');
  fn='cabuci_wanted_admin_decide_v140';args={p_scope:'preview',p_id:b.id,p_action:b.decision,p_expected_state:b.expected_state,p_reason:b.reason};
 }else return fail(400,'Operasi tidak valid.');
 try{
  const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret;
  const r=await fetch(DB+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  const d=await r.json();if(!r.ok)return fail(r.status===429?429:503,'Layanan moderasi belum tersedia.');
  if(d?.ok!==true){const messages:Record<string,string>={not_found:'Permintaan tidak ditemukan.',state_changed:'Status sudah berubah. Muat ulang.',expired:'Permintaan sudah kedaluwarsa.',owner_unavailable:'Akun pemilik tidak tersedia.',contact_details:'Konten mengandung informasi kontak.'};return fail(409,typeof d?.reason==='string'&&Object.prototype.hasOwnProperty.call(messages,d.reason)?messages[d.reason]:'Keputusan tidak dapat disimpan.');}
  if(b.action==='decide'){if(d.id!==b.id||d.state!==(b.decision==='approve'?'approved':'rejected'))return fail(502,'Respons tidak valid.');return reply({ok:true,id:d.id,state:d.state});}
  if(!Array.isArray(d.items)||d.items.length>30)return fail(502,'Respons tidak valid.');
  const items=d.items.map((x:Record<string,unknown>)=>{if(!x||!uuid(x.id)||typeof x.title!=='string'||x.title.length>200||typeof x.description!=='string'||x.description.length>1000||typeof x.category!=='string'||typeof x.district!=='string'||x.state!==b.state||!time(x.created_at)||!time(x.expires_at)||(x.max_price_idr!==null&&(!Number.isSafeInteger(x.max_price_idr)||Number(x.max_price_idr)<1)))throw Error('invalid item');return {id:x.id,title:x.title,description:x.description,category:x.category,district:x.district,state:x.state,max_price_idr:x.max_price_idr,created_at:x.created_at,expires_at:x.expires_at,moderation_reason:typeof x.moderation_reason==='string'&&['reviewed',...reasons].includes(x.moderation_reason)?x.moderation_reason:null};});
  return reply({ok:true,items});
 }catch{return fail(503,'Layanan moderasi belum tersedia.');}
}
