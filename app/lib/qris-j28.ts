import {createHash,timingSafeEqual} from 'node:crypto'
import {resolvePersistentSession} from './cabuci-account-session-v132'
const host='https://batam-go-app-git-mobile-batam-go.vercel.app'
const db='https://fctgkpsdixykwctepgnv.supabase.co'
const api='https://api.sandbox.midtrans.com/v2/'
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const fees={daily:5000,weekly:35000,monthly:125000}
type Order={id:string;state:string;plan:keyof typeof fees;amount:number;tx:string|null;ends:string|null;fresh:boolean}
function reply(data:object,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
const fail=(status:number)=>reply({ok:false},status)
const opts=()=>({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)} as const)
export function configured(){
 return !!process.env.CABUCI_MIDTRANS_SIGNATURE_SECRET_KEY?.trim()&&process.env.CABUCI_QRIS_SANDBOX==='true'&&process.env.CABUCI_MIDTRANS_SERVER_KEY?.trim().startsWith('SB-Mid-server-')===true
}
export async function handle(req:Request,notify:boolean){
 const env=process.env,key=env.CABUCI_MIDTRANS_SERVER_KEY?.trim(),secret=env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim()
 if(!configured()||!key||!secret?.startsWith('sb_secret_')||env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='mobile'||new URL(req.url).origin!==host||env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==db)return fail(404)
 if(!notify&&req.headers.get('origin')!==host)return fail(403)
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')||Number(req.headers.get('content-length'))>16384)return fail(400)
 const auth='Basic '+Buffer.from(key+':').toString('base64')
 async function rpc(op:string,args:object){
  const resp=await fetch(db+'/rest/v1/rpc/cabuci_qris_j28',{...opts(),method:'POST',headers:{apikey:secret!,'Content-Type':'application/json'},body:JSON.stringify({op,seller:null,item:null,package_code:null,ref:null,event_type:null,transaction_ref:null,...args})})
  if(!resp.ok)throw Error()
  const order:Order|null=await resp.json()
  if(order&&(!order.id.startsWith('CB28-')||!uuid.test(order.id.slice(5))||order.amount!==fees[order.plan]))throw Error()
  return order
 }
 try{
  const b=await req.json()
  let o:Order|null
  if(notify){
   if(typeof b?.order_id!=='string'||!b.order_id.startsWith('CB28-')||!uuid.test(b.order_id.slice(5))||!/^\d{3}$/.test(b.status_code)||!/^\d{1,9}\.00$/.test(b.gross_amount)||typeof b.signature_key!=='string'||!/^[a-f0-9]{128}$/i.test(b.signature_key))return fail(400)
   const sig=createHash('sha512').update(b.order_id+b.status_code+b.gross_amount+env.CABUCI_MIDTRANS_SIGNATURE_SECRET_KEY!.trim()).digest()
   if(!timingSafeEqual(sig,Buffer.from(b.signature_key,'hex')))return fail(403)
   o=await rpc('lookup',{ref:b.order_id})
   if(!o||Number(b.gross_amount)!==o.amount)return fail(403)
  }else{
   if(!uuid.test(b?.listing_id)||!Object.hasOwn(fees,b?.plan)||Object.keys(b).length!==2||typeof b.plan!=='string'||typeof b.listing_id!=='string')return fail(400)
   const session=await resolvePersistentSession(req)
   if(!session||!uuid.test(session.actor))return fail(401)
   o=await rpc('open',{seller:session.actor,item:b.listing_id,package_code:b.plan})
   if(!o)return fail(409)
  }
  if(!o)return fail(409)
  if(!notify&&o.state!=='pending')return reply({ok:true,...o})
  const charge=()=>fetch(api+'charge',{...opts(),method:'POST',headers:{Authorization:auth,'Content-Type':'application/json',Accept:'application/json','X-Override-Notification':host+'/api/cabuci-qris-notify'},body:JSON.stringify({payment_type:'qris',qris:{acquirer:'gopay'},transaction_details:{order_id:o!.id,gross_amount:o!.amount}})})
  let res=o.fresh&&!notify?await charge():await fetch(api+o.id+'/status',{...opts(),headers:{Authorization:auth,Accept:'application/json'}})
  let d=await res.json()
  if(!notify&&!o.fresh&&!o.tx&&d.status_code==='404'&&o.plan===b.plan){res=await charge();d=await res.json()}
  if(!res.ok||d.order_id!==o.id||d.gross_amount!==o.amount+'.00'||d.currency!=='IDR'||d.payment_type!=='qris'||!uuid.test(d.transaction_id)||typeof d.transaction_id!=='string'||(o.tx&&o.tx!==d.transaction_id))return fail(502)
  const state=d.transaction_status
  if(!['pending','settlement','expire','cancel','deny','failure','refund','partial_refund','chargeback','partial_chargeback'].includes(state))return fail(502)
  if(state==='settlement'&&(d.status_code!=='200'||(d.fraud_status!==undefined&&d.fraud_status!=='accept')))return fail(502)
  const saved=await rpc('verify',{ref:o.id,event_type:state,transaction_ref:d.transaction_id})
  if(!saved)return fail(503)
  if(notify)return reply({ok:true})
  const qr=saved.state==='pending'&&state==='pending'?api+'qris/'+d.transaction_id+'/qr-code':null
  return reply({ok:true,...saved,qr})
 }catch{return fail(503)}
}
