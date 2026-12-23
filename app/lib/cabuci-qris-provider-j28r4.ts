import 'server-only';
import {
  FEES, isPlan, isUuid, type Plan
} from './cabuci-qris-checkout-j28r4';

const API = 'https://api.sandbox.midtrans.com/v2/';
const HOST =
  'https://batam-go-app-git-mobile-batam-go.vercel.app';
const MERCHANT = 'M416068788';

const STATES = new Set([
  'pending', 'settlement', 'expire', 'cancel',
  'deny', 'failure', 'refund', 'partial_refund',
  'chargeback', 'partial_chargeback'
]);

export function sandboxConfig() {
  const env = process.env;
  const key = env.CABUCI_MIDTRANS_SANDBOX_SERVER_KEY?.trim();
  const secret =
    env.CABUCI_MIDTRANS_SANDBOX_SIGNATURE_SECRET?.trim();
  const mac = env.CABUCI_J28_PREVIEW_MAC_KEY?.trim();

  if (env.VERCEL_ENV !== 'preview' ||
      env.VERCEL_GIT_COMMIT_REF !== 'mobile' ||
      env.CABUCI_QRIS_SANDBOX !== 'true' ||
      env.CABUCI_MIDTRANS_SANDBOX_MERCHANT_ID?.trim()
        !== MERCHANT ||
      !key?.startsWith('SB-Mid-server-') ||
      !/^[\x21-\x7e]{25,512}$/.test(key) ||
      key.includes(':') ||
      !secret ||
      !/^[\x21-\x39\x3b-\x7e]{15,512}$/.test(secret) ||
      key === secret ||
      !mac || !/^[0-9a-f]{64}$/.test(mac) ||
      /^([0-9a-f])\1{63}$/.test(mac) ||
      mac === secret) {
    throw new Error('sandbox_configuration_unavailable');
  }

  return {
    authorization:
      'Basic ' + Buffer.from(key + ':').toString('base64'),
    mac
  };
}

function validOrder(id: unknown): id is string {
  return typeof id === 'string' &&
    id.startsWith('CB28-') && isUuid(id.slice(5));
}

async function readJson(response: Response) {
  if (response.redirected ||
      response.headers.get('content-type')
        ?.split(';')[0].trim().toLowerCase()
        !== 'application/json') {
    throw new Error('invalid_provider_content_type');
  }

  const max = 65536;
  const declared = response.headers.get('content-length');

  if (declared !== null &&
      (!/^\d+$/.test(declared) || Number(declared) > max)) {
    throw new Error('provider_response_too_large');
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('empty_provider_response');

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;

      total += value.byteLength;

      if (total > max) {
        await reader.cancel();
        throw new Error('provider_response_too_large');
      }

      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }

  const bytes = Buffer.concat(chunks);
  const text = new TextDecoder('utf-8', {
    fatal: true
  }).decode(bytes);

  const data = JSON.parse(text);

  if (!data || typeof data !== 'object' ||
      Array.isArray(data)) {
    throw new Error('invalid_provider_response');
  }

  return data;
}

export function validateObservation(
  data: Record<string, unknown>,
  orderId: string,
  plan: Plan,
  boundTx: string | null
) {
  if (!validOrder(orderId) || !isPlan(plan) ||
      (boundTx !== null && !isUuid(boundTx))) {
    throw new Error('invalid_order_context');
  }

  const amount = FEES[plan];
  const state = data.transaction_status;
  const code = data.status_code;
  const fraud = data.fraud_status ?? null;
  const tx = data.transaction_id;

  if (data.order_id !== orderId ||
      data.merchant_id !== MERCHANT ||
      data.currency !== 'IDR' ||
      data.payment_type !== 'qris' ||
      (data.gross_amount !== String(amount) &&
       data.gross_amount !== amount + '.00') ||
      !isUuid(tx) ||
      (boundTx !== null && tx !== boundTx) ||
      typeof state !== 'string' || !STATES.has(state) ||
      typeof code !== 'string' || !/^\d{3}$/.test(code) ||
      (fraud !== null &&
       fraud !== 'accept' &&
       fraud !== 'deny' &&
       fraud !== 'challenge')) {
    throw new Error('provider_binding_failed');
  }

  if (state === 'pending' &&
      (code !== '201' ||
       (fraud !== null && fraud !== 'accept'))) {
    throw new Error('provider_pending_invalid');
  }

  if (state === 'settlement' &&
      (code !== '200' || fraud !== 'accept')) {
    throw new Error('provider_settlement_invalid');
  }

  return {
    orderId,
    transactionId: tx,
    amount,
    state,
    code,
    fraud,
    merchant: MERCHANT,
    currency: 'IDR',
    paymentType: 'qris'
  };
}

export async function providerStatus(
  orderId: string,
  plan: Plan,
  boundTx: string | null
) {
  if (!validOrder(orderId) || !isPlan(plan) ||
      (boundTx !== null && !isUuid(boundTx))) {
    throw new Error('invalid_order_context');
  }

  const cfg = sandboxConfig();

  const response = await fetch(
    API + orderId + '/status',
    {
      method: 'GET',
      headers: {
        Authorization: cfg.authorization,
        Accept: 'application/json'
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(9000)
    }
  );

  const data = await readJson(response);

  if ((response.status === 200 ||
       response.status === 404) &&
      data.status_code === '404') {
    return {
      kind: 'reconciliation_required' as const
    };
  }

  if (response.status !== 200) {
    throw new Error('provider_status_unavailable');
  }

  return {
    kind: 'observation' as const,
    observation: validateObservation(
      data, orderId, plan, boundTx
    )
  };
}

// Internal transport only. Never expose this function
// directly through a public route.
// A fresh atomic dispatch authorization is required.
export async function providerChargeOnce(
  dispatch: Record<string, unknown>,
  orderId: string,
  listingId: string,
  plan: Plan
) {
  if (!validOrder(orderId) ||
      !isUuid(listingId) || !isPlan(plan) ||
      dispatch.ok !== true ||
      dispatch.scope !== 'preview' ||
      dispatch.order_id !== orderId ||
      dispatch.listing_id !== listingId ||
      dispatch.plan !== plan ||
      dispatch.price_idr !== FEES[plan] ||
      dispatch.dispatch_authorized !== true ||
      dispatch.provider_method !== 'charge_once' ||
      dispatch.sandbox_only !== true ||
      dispatch.checkout_enabled !== false ||
      dispatch.payment_authorized !== false ||
      dispatch.live_payment !== false ||
      dispatch.promotion_activated !== false ||
      typeof dispatch.expires_at !== 'string' ||
      typeof dispatch.dispatch_claimed_at !== 'string') {
    throw new Error('charge_not_authorized');
  }

  const expires = Date.parse(dispatch.expires_at);
  const claimed = Date.parse(dispatch.dispatch_claimed_at);
  const now = Date.now();

  if (!Number.isFinite(expires) ||
      !Number.isFinite(claimed) ||
      expires <= now ||
      claimed > now + 5000 ||
      now - claimed > 30000) {
    throw new Error('dispatch_expired');
  }

  const cfg = sandboxConfig();

  // Exactly one HTTP POST in this invocation.
  // No retry, redirect or fallback charge.
  const response = await fetch(API + 'charge', {
    method: 'POST',
    headers: {
      Authorization: cfg.authorization,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Override-Notification':
        HOST + '/api/cabuci-qris-notify'
    },
    body: JSON.stringify({
      payment_type: 'qris',
      qris: {acquirer: 'gopay'},
      transaction_details: {
        order_id: orderId,
        gross_amount: FEES[plan]
      }
    }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(9000)
  });

  const data = await readJson(response);

  if (![200, 201].includes(response.status)) {
    throw new Error('charge_outcome_uncertain');
  }

  const observation = validateObservation(
    data, orderId, plan, null
  );

  // A charge response is not final settlement evidence.
  // Independent status verification must follow.
  return observation;
}