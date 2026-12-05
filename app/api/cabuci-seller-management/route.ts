import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TARGET = "https://fctgkpsdixykwctepgnv.supabase.co";
const ORIGIN = "https://batam-go-app-git-staging-batam-go.vercel.app";
const COOKIE = "__Host-cabuci_account";
const categories = new Set(["properti","otomotif","elektronik","perkakas","lainnya"]);
const districts = new Set(["batam-kota","batu-aji","batu-ampar","belakang-padang","bengkong","bulang","galang","lubuk-baja","nongsa","sagulung","sei-beduk","sekupang"]);
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date = (v: unknown): v is string => typeof v === "string" && v.length <= 48 && Number.isFinite(Date.parse(v));
const timestamp = (v: unknown): v is string => date(v) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v);
function reply(data: object, status = 200) {
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
}
const fail = (error:string,status:number) => reply({ok:false,error},status);
function staging(req:NextRequest) {
  return process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "staging" && req.nextUrl.origin === ORIGIN;
}
function tokenOf(req:NextRequest,key:string):string|null {
  const found=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
  if(found.length!==1)return null;
  const value=found[0].slice(COOKIE.length+1), split=value.lastIndexOf("~");
  if(value.length>8192||split<1)return null;
  const token=value.slice(0,split),sig=value.slice(split+1);
  if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||!/^[a-f0-9]{64}$/.test(sig))return null;
  const expected=createHmac("sha256",key).update("cabuci-account-otp-v1:"+token).digest();
  return timingSafeEqual(expected,Buffer.from(sig,"hex"))?token:null;
}
export async function GET(req:NextRequest) {
  if(!staging(req))return fail("Tidak tersedia.",404);
  if(req.headers.get("sec-fetch-site")==="cross-site")return fail("Permintaan tidak diizinkan.",403);
  if(req.nextUrl.searchParams.size)return fail("Parameter tidak valid.",400);
  return reply({ok:true,revision:"V13.1_SELLER_MANAGEMENT_API",scope:"preview",authentication:"email_otp",owner_only:true,actions:["edit","sold","withdraw"],confirmation_required:true,stale_update_protection:true,publication_enabled:false,permanent_delete:false});
}
export async function POST(req:NextRequest) {
  if(!staging(req))return fail("Tidak tersedia.",404);
  const site=req.headers.get("sec-fetch-site");
  if(req.headers.get("origin")!==ORIGIN||(site&&site!=="same-origin"&&site!=="none"))return fail("Permintaan tidak diizinkan.",403);
  if(req.nextUrl.searchParams.size)return fail("Parameter tidak valid.",400);
  const base=process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,"");
  const key=process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
  const pub=process.env.CABUCI_SELLER_SUPABASE_PUBLISHABLE_KEY?.trim();
  if(base!==TARGET||!key?.startsWith("sb_secret_")||!pub?.startsWith("sb_publishable_"))return fail("Layanan belum tersedia.",503);
  const token=tokenOf(req,key);
  if(!token)return fail("Silakan masuk terlebih dahulu.",401);
  if(req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return fail("Format tidak valid.",415);
  const len=req.headers.get("content-length"),max=16384;
  if(len!==null&&(!/^\d+$/.test(len)||Number(len)>max))return fail("Data terlalu besar.",413);
  let b:Record<string,unknown>;
  try {
    if(!req.body)return fail("Data tidak valid.",400);
    const reader=req.body.getReader();const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,body="";
    try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel().catch(()=>{});return fail("Data terlalu besar.",413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();} finally {reader.releaseLock();}
    const parsed=JSON.parse(body);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return fail("Data tidak valid.",400);b=parsed;
  } catch {return fail("Data tidak valid.",400);}
  const common=["action","listing_id","expected_status","expected_updated_at","confirm"];
  const fields=["title","description","price_idr","category","district"];
  const action=b.action,id=b.listing_id,status=b.expected_status,version=b.expected_updated_at;
  if((action!=="edit"&&action!=="sold"&&action!=="withdraw")||!uuid(id)||(status!=="draft"&&status!=="published")||!timestamp(version)||b.confirm!==true||Object.keys(b).some(k=>!common.includes(k)&&!(action==="edit"&&fields.includes(k)))||(action==="sold"&&status!=="published"))return fail("Data iklan tidak valid.",400);
  const args:Record<string,unknown>={p_listing_id:id.toLowerCase(),p_action:action,p_expected_status:status,p_expected_updated_at:version};
  if(action==="edit"){
    const title=typeof b.title==="string"?b.title.trim():"", description=typeof b.description==="string"?b.description.trim():"";
    const price=b.price_idr,category=b.category,district=b.district;
    if(title.length<3||title.length>160||description.length<1||description.length>2000||typeof price!=="number"||!Number.isSafeInteger(price)||price<1||price>999999999999999||typeof category!=="string"||!categories.has(category)||typeof district!=="string"||!districts.has(district))return fail("Data iklan tidak valid.",400);
    Object.assign(args,{p_title:title,p_description:description,p_price_idr:price,p_category:category,p_district:district});
  }
  try {
    const ures=await fetch(TARGET+"/auth/v1/user",{headers:{apikey:pub,Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
    if(!ures.ok)return ures.status===401||ures.status===403?fail("Silakan masuk kembali.",401):fail("Layanan akun belum tersedia.",503);
    const u=await ures.json();
    if(!u||!uuid(u.id)||typeof u.email!=="string"||!u.email||!u.email_confirmed_at||u.is_anonymous===true||u.deleted_at||(u.banned_until&&(!date(u.banned_until)||Date.parse(u.banned_until)>Date.now())))return fail("Silakan masuk kembali.",401);
    const r=await fetch(TARGET+"/rest/v1/rpc/cabuci_seller_manage_v131",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({...args,p_actor_id:u.id}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
    if(!r.ok){const e=await r.json().catch(()=>null);switch(e?.code){case "42501":return fail("Iklan tidak tersedia atau akses ditolak.",403);case "40001":return fail("Iklan telah berubah. Muat ulang terlebih dahulu.",409);case "55000":return fail("Unggah foto belum selesai.",409);case "22023":return fail("Data atau status iklan tidak valid.",400);}return fail(r.status===429?"Terlalu banyak permintaan.":"Perubahan belum dapat dipastikan. Muat ulang iklan.",r.status===429?429:503);}
    const result=await r.json();const expectedStatus=action==="sold"?"sold":action==="withdraw"?"withdrawn":status;
    if(!result||result.id!==id.toLowerCase()||result.action!==action||result.status!==expectedStatus||!timestamp(result.updated_at))return fail("Perubahan belum dapat dipastikan. Muat ulang iklan.",503);
    return reply({ok:true,revision:"V13.1_SELLER_MANAGEMENT_API",id:result.id,status:result.status,updated_at:result.updated_at,action});
  } catch {return fail("Perubahan belum dapat dipastikan. Muat ulang iklan.",503);}
}
