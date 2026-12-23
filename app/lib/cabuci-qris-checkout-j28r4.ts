import 'server-only';

const HOST =
  'https://batam-go-app-git-mobile-batam-go.vercel.app';
const DB =
  'https://fctgkpsdixykwctepgnv.supabase.co';

export const FEES = Object.freeze({
  daily: 5000,
  weekly: 35000,
  monthly: 125000
});

export type Plan = keyof typeof FEES;

export const isPlan = (v: unknown): v is Plan =>
  typeof v === 'string' && Object.hasOwn(FEES, v);

export const isUuid = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) &&
  v !== '00000000-0000-0000-0000-000000000000';

const isOrder = (v: unknown): v is string =>
  typeof v === 'string' &&
  v.startsWith('CB28-') && isUuid(v.slice(5));

export function previewAllowed(req: Request) {
  return process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'mobile' &&
    new URL(req.url).origin === HOST &&
    req.headers.get('origin') === HOST &&
    (!req.headers.get('sec-fetch-site') ||
      req.headers.get('sec-fetch-site') === 'same-origin');
}

type RpcName =
  | 'cabuci_qris_reserve_j28r4'
  | 'cabuci_qris_dispatch_j28r4'
  | 'cabuci_qris_context_j28r4'
  | 'cabuci_qris_record_j28r4'
  | 'cabuci_qris_order_status_j28r4';

export async function rpc(name: RpcName, args: object) {
  const key =
    process.env.CABUCI_SELLER_SUPABASE_SECRET_KEY?.trim();

  if (process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== 'mobile' ||
      !key?.startsWith('sb_secret_') ||
      process.env.CABUCI_SELLER_SUPABASE_URL
        ?.trim().replace(/\/$/, '') !== DB) {
    throw new Error('scope_unavailable');
  }

  const response = await fetch(
    DB + '/rest/v1/rpc/' + name,
    {
      method: 'POST',
      headers: {
        apikey: key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(args),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!response.ok) throw new Error('rpc_unavailable');

  if (response.redirected ||
      response.headers.get('content-type')
        ?.split(';')[0].trim().toLowerCase()
        !== 'application/json') {
    throw new Error('invalid_rpc_content_type');
  }

  const max = 65536;
  const declared = response.headers.get('content-length');

  if (declared !== null &&
      (!/^\d+$/.test(declared) ||
       Number(declared) > max)) {
    throw new Error('rpc_response_too_large');
  }

  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error('empty_rpc_response');
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const {done,value} = await reader.read();

      if (done) break;

      total += value.byteLength;

      if (total > max) {
        throw new Error('rpc_response_too_large');
      }

      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }

  const text = new TextDecoder('utf-8',{
    fatal:true
  }).decode(Buffer.concat(chunks));

  const data = JSON.parse(text);

  if (!data || typeof data !== 'object' ||
      Array.isArray(data) ||
      typeof data.ok !== 'boolean') {
    throw new Error('invalid_rpc_response');
  }

  return data;
}

export async function reserve(
  actor: string,
  listing: string,
  plan: Plan,
  nonce: string
) {
  if (!isUuid(actor) || !isUuid(listing) ||
      !isUuid(nonce) || !isPlan(plan)) {
    throw new Error('invalid_request');
  }

  const d = await rpc('cabuci_qris_reserve_j28r4', {
    p_scope: 'preview',
    p_actor_id: actor,
    p_listing_id: listing,
    p_plan: plan,
    p_nonce: nonce
  });

  if (d.ok === false) return d;

  if (d.scope !== 'preview' ||
      !isOrder(d.order_id) ||
      d.listing_id !== listing ||
      d.plan !== plan ||
      d.price_idr !== FEES[plan] ||
      d.state !== 'pending' ||
      typeof d.created !== 'boolean' ||
      !Number.isFinite(Date.parse(d.expires_at)) ||
      d.checkout_enabled !== false ||
      d.payment_authorized !== false ||
      d.live_payment !== false ||
      d.promotion_activated !== false ||
      d.dispatch_authorized !== false) {
    throw new Error('reservation_contract_failed');
  }

  return d;
}

export async function orderStatus(
  actor: string,
  nonce: string
) {
  if (!isUuid(actor) || !isUuid(nonce)) {
    throw new Error('invalid_request');
  }

  const d = await rpc('cabuci_qris_order_status_j28r4', {
    p_scope: 'preview',
    p_actor_id: actor,
    p_nonce: nonce
  });

  if (d.ok === false) return d;

  if (d.scope !== 'preview' ||
      !isOrder(d.order_id) ||
      !isUuid(d.listing_id) ||
      !isPlan(d.plan) ||
      d.price_idr !== FEES[d.plan as Plan] ||
      !['pending','paid','review','closed','reversed']
        .includes(d.state) ||
      (d.transaction_id !== null &&
        !isUuid(d.transaction_id)) ||
      typeof d.dispatch_claimed !== 'boolean' ||
      typeof d.checkout_expired !== 'boolean' ||
      typeof d.expires_at !== 'string' ||
      !Number.isFinite(Date.parse(d.expires_at)) ||
      typeof d.reconciliation_required !== 'boolean' ||
      d.read_only !== true ||
      d.dispatch_authorized !== false ||
      d.live_payment !== false ||
      d.payment_authorized !== false ||
      d.promotion_activated !== false ||
      d.ranking_enabled !== false) {
    throw new Error('status_contract_failed');
  }

  return d;
}

export async function claimDispatch(
  actor: string,
  orderId: string,
  listing: string,
  plan: Plan
) {
  if (!isUuid(actor) || !isOrder(orderId) ||
      !isUuid(listing) || !isPlan(plan)) {
    throw new Error('invalid_request');
  }

  const d = await rpc('cabuci_qris_dispatch_j28r4', {
    p_scope: 'preview',
    p_actor_id: actor,
    p_order_id: orderId
  });

  if (d.ok === false) {
    if (d.dispatch_authorized !== false) {
      throw new Error('dispatch_contract_failed');
    }
    return d;
  }

  if (d.scope !== 'preview' ||
      d.order_id !== orderId ||
      d.live_payment !== false ||
      d.promotion_activated !== false) {
    throw new Error('dispatch_contract_failed');
  }

  if (d.dispatch_authorized === false &&
      d.provider_method === 'status_only') {
    return d;
  }

  if (d.dispatch_authorized !== true ||
      d.provider_method !== 'charge_once' ||
      d.sandbox_only !== true ||
      d.listing_id !== listing ||
      d.plan !== plan ||
      d.price_idr !== FEES[plan] ||
      d.checkout_enabled !== false ||
      d.payment_authorized !== false ||
      !Number.isFinite(Date.parse(d.expires_at)) ||
      !Number.isFinite(Date.parse(d.dispatch_claimed_at))) {
    throw new Error('dispatch_contract_failed');
  }

  return d;
}