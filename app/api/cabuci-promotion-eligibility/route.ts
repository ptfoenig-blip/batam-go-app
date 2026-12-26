
import { resolvePersistentSession, SessionError } from '../../lib/cabuci-account-session-v132';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ORIGIN = 'https://batam-go-app-git-mobile-batam-go.vercel.app';
const DB = 'https://fctgkpsdixykwctepgnv.supabase.co';
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const plans = new Set(['daily', 'weekly', 'monthly']);
function reply(data: object, status = 200) {
  return Response.json(data, {status, headers: {'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
}
const fail = (code: string, status: number) => reply({ok:false,code},status);
export async function GET(){
  return Response.json({ok:false,code:"seller_promotion_disabled",error:"Promosi berbayar penjual dinonaktifkan."},{status:403,headers:{"Cache-Control":"no-store"}});
}
async function archived_GET(req: Request) {
  const url = new URL(req.url);
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'mobile' || url.origin !== ORIGIN) return fail('scope_forbidden',404);
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site');
  if ((origin && origin !== ORIGIN) || (site && site !== 'same-origin' && site !== 'none')) return fail('request_forbidden',403);
  try {
    const session = await resolvePersistentSession(req);
    if (!session || !uuid(session.actor)) return fail('login_required',401);
    for (const name of url.searchParams.keys()) {
      if (!['listing_id','plan'].includes(name) || url.searchParams.getAll(name).length !== 1) return fail('invalid_parameter',400);
    }
    const plan = url.searchParams.get('plan') ?? 'daily';
    let listingId = url.searchParams.get('listing_id');
    if (!plans.has(plan) || (listingId !== null && !uuid(listingId))) return fail('invalid_parameter',400);
    const key = process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();
    if (!key?.startsWith('sb_secret_') || process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'') !== DB) return fail('service_unavailable',503);
    async function rpc(name: string, args: object) {
      const r = await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key!,'Content-Type':'application/json'},body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
      if (!r.ok) throw new Error('rpc_unavailable');
      return await r.json();
    }
    if (listingId === null) {
      const own = await rpc('cabuci_seller_listings_v131',{p_actor_id:session.actor,p_limit:1,p_status:'published',p_before_at:null,p_before_id:null});
      if (!Array.isArray(own?.items) || own.items.length > 1) return fail('service_unavailable',503);
      if (own.items.length === 0) return reply({ok:true,scope:'preview',authenticated:true,eligible:false,code:'no_published_listing',checkout_enabled:false,payment_authorized:false});
      if (!uuid(own.items[0]?.id) || own.items[0]?.status !== 'published') return fail('service_unavailable',503);
      listingId = own.items[0].id;
    }
    const result = await rpc('cabuci_qris_eligibility_j28r3',{p_scope:'preview',p_actor_id:session.actor,p_listing_id:listingId,p_plan:plan});
    if (result?.ok === false) {
      const code = ['unregistered_scope','not_eligible','insufficient_remaining_life','invalid_plan'].includes(result.code) ? result.code : 'not_eligible';
      return reply({ok:true,scope:'preview',authenticated:true,eligible:false,code,checkout_enabled:false,payment_authorized:false});
    }
    if (result?.ok !== true || result.scope !== 'preview' || result.plan !== plan || result.checkout_enabled !== false || result.payment_authorized !== false || !Number.isSafeInteger(result.price_idr) || result.price_idr !== ({daily:5000,weekly:35000,monthly:125000} as Record<string,number>)[plan]) return fail('service_unavailable',503);
    return reply({ok:true,scope:'preview',authenticated:true,eligible:true,qris_sandbox: (
      process.env.VERCEL_ENV === 'preview' &&
      process.env.VERCEL_GIT_COMMIT_REF === 'mobile' &&
      process.env.CABUCI_QRIS_SANDBOX === 'true' &&
      process.env.CABUCI_J28_SANDBOX_CHECKOUT_ENABLED === 'true' &&
      !!process.env.CABUCI_J28_SANDBOX_PILOT_LISTING_ID &&
      new URL(req.url).searchParams.get('listing_id')?.toLowerCase() ===
        process.env.CABUCI_J28_SANDBOX_PILOT_LISTING_ID.trim().toLowerCase()
    ),plan,price_idr:result.price_idr,checkout_enabled:false,payment_authorized:false});
  } catch (e) {
    if (e instanceof SessionError) return fail(e.status===401?'login_required':e.status===403?'request_forbidden':'service_unavailable',e.status);
    return fail('service_unavailable',503);
  }
}
