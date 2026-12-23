'use client';

export type QrisPlan =
  'daily' | 'weekly' | 'monthly';

export type QrisAction = 'start' | 'status';

const PRICES: Record<QrisPlan, number> = {
  daily: 5000,
  weekly: 35000,
  monthly: 125000
};

const LEGACY_PREFIX = 'cabuci:qris:j28r4:preview:';
const PREFIX = 'cabuci:qris:j28r4:account:v2:preview:';

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATES = new Set([
  'pending', 'paid', 'review', 'closed', 'reversed'
]);

export type QrisIntent = {
  version: 2;
  account: string;
  listing: string;
  plan: QrisPlan;
  nonce: string;
  createdAt: number;
};

export type QrisOrder = {
  id: string;
  plan: QrisPlan;
  amount: number;
  state: string;
  qr: string | null;
  reconciliationRequired: boolean;
  checkoutExpired: boolean;
  expiresAt: number;
  dispatchClaimed: boolean;
};

export class QrisClientError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

function isPlan(v: unknown): v is QrisPlan {
  return typeof v === 'string' &&
    Object.hasOwn(PRICES, v);
}

function validUuid(v: unknown): v is string {
  return typeof v === 'string' &&
    UUID.test(v) &&
    v !== '00000000-0000-0000-0000-000000000000';
}

function storageKey(account: string, listing: string) {
  if (!validUuid(account)) {
    throw new QrisClientError('account_session_mismatch');
  }

  if (!validUuid(listing)) {
    throw new QrisClientError('invalid_listing');
  }

  return PREFIX +
    account.toLowerCase() + ':' +
    listing.toLowerCase();
}

export function readQrisIntent(
  account: string,
  listing: string
): QrisIntent | null {
  const key = storageKey(account, listing);

  try {
    const legacy = window.localStorage.getItem(
      LEGACY_PREFIX + listing.toLowerCase()
    );

    if (legacy !== null) {
      throw new Error('legacy_intent_requires_review');
    }

    const raw = window.localStorage.getItem(key);

    if (raw === null) return null;

    if (raw.length > 1024) {
      throw new Error('invalid_intent');
    }

    const d = JSON.parse(raw);

    if (!d || typeof d !== 'object' ||
        Array.isArray(d) ||
        d.version !== 2 ||
        d.account !== account.toLowerCase() ||
        d.listing !== listing.toLowerCase() ||
        !isPlan(d.plan) ||
        !validUuid(d.nonce) ||
        !Number.isSafeInteger(d.createdAt) ||
        d.createdAt <= 0) {
      throw new Error('invalid_intent');
    }

    return {
      version: 2,
      account: d.account,
      listing: d.listing,
      plan: d.plan,
      nonce: d.nonce,
      createdAt: d.createdAt
    };
  } catch {
    // Never replace an unreadable transaction identity.
    throw new QrisClientError(
      'transaction_storage_unavailable'
    );
  }
}

export async function getOrCreateQrisIntent(
  account: string,
  listing: string,
  plan: QrisPlan
): Promise<QrisIntent> {
  const key = storageKey(account, listing);

  if (!isPlan(plan)) {
    throw new QrisClientError('invalid_plan');
  }

  // Serialize creation across tabs where Web Locks
  // is available. Otherwise fail closed.
  if (!navigator.locks ||
      typeof crypto.randomUUID !== 'function') {
    throw new QrisClientError(
      'transaction_storage_unavailable'
    );
  }

  return navigator.locks.request(key, async () => {
    const existing = readQrisIntent(account, listing);

    if (existing) {
      if (existing.plan !== plan) {
        throw new QrisClientError(
          'existing_order_requires_reconciliation'
        );
      }

      return existing;
    }

    const intent: QrisIntent = {
      version: 2,
      account: account.toLowerCase(),
      listing: listing.toLowerCase(),
      plan,
      nonce: crypto.randomUUID(),
      createdAt: Date.now()
    };

    try {
      window.localStorage.setItem(
        key, JSON.stringify(intent)
      );

      const verified = readQrisIntent(account, listing);

      if (!verified ||
          verified.nonce !== intent.nonce ||
          verified.plan !== plan) {
        throw new Error('storage_verification_failed');
      }

      return verified;

    } catch {
      throw new QrisClientError(
        'transaction_storage_unavailable'
      );
    }
  });
}

function safeQr(value: unknown): string | null {
  if (value === null) return null;

  if (typeof value !== 'string') {
    throw new QrisClientError('invalid_qr');
  }

  const prefix =
    'https://api.sandbox.midtrans.com/v2/qris/';

  const suffix = '/qr-code';

  if (!value.startsWith(prefix) ||
      !value.endsWith(suffix) ||
      !validUuid(
        value.slice(prefix.length, -suffix.length)
      )) {
    throw new QrisClientError('invalid_qr');
  }

  return value;
}

const SAFE_ERRORS = new Set([
  'checkout_locked',
  'login_required',
  'account_session_mismatch',
  'request_forbidden',
  'not_eligible',
  'rate_limit',
  'nonce_conflict',
  'order_unavailable',
  'reconciliation_required',
  'existing_order_requires_reconciliation',
  'service_unavailable'
]);

export async function requestQris(
  action: QrisAction,
  intent: QrisIntent
): Promise<QrisOrder> {
  if (action !== 'start' && action !== 'status') {
    throw new QrisClientError('invalid_request');
  }

  const stored = readQrisIntent(
    intent.account, intent.listing
  );

  if (!stored ||
      stored.account !== intent.account ||
      stored.nonce !== intent.nonce ||
      stored.plan !== intent.plan) {
    throw new QrisClientError(
      'transaction_identity_mismatch'
    );
  }

  let response: Response;

  try {
    response = await fetch('/api/cabuci-qris', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'X-Cabuci-Account-Id': stored.account
      },
      body: JSON.stringify({
        action,
        listing_id: stored.listing,
        plan: stored.plan,
        nonce: stored.nonce
      }),
      signal: AbortSignal.timeout(125000)
    });
  } catch {
    // Preserve nonce. No automatic retry or recharge.
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  if (!response.ok || data?.ok !== true) {
    throw new QrisClientError(
      typeof data?.code === 'string' &&
      SAFE_ERRORS.has(data.code)
        ? data.code
        : 'reconciliation_required'
    );
  }

  if (data.scope !== 'preview' ||
      data.sandbox_only !== true ||
      typeof data.id !== 'string' ||
      !data.id.startsWith('CB28-') ||
      !validUuid(data.id.slice(5)) ||
      data.listing_id !== stored.listing ||
      data.plan !== stored.plan ||
      data.amount !== PRICES[stored.plan] ||
      !STATES.has(data.state) ||
      data.live_payment !== false ||
      data.payment_authorized !== false ||
      data.promotion_activated !== false ||
      data.ranking_enabled !== false ||
      typeof data.reconciliation_required !== 'boolean' ||
      typeof data.checkout_expired !== 'boolean' ||
      typeof data.dispatch_claimed !== 'boolean') {
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  if (typeof data.expires_at !== 'string' ||
      data.expires_at.length > 64) {
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  const expiresAt = Date.parse(data.expires_at);

  if (!Number.isFinite(expiresAt) ||
      expiresAt <= 0) {
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  const qr = safeQr(data.qr);

  if (qr !== null &&
      (data.state !== 'pending' ||
       data.reconciliation_required ||
       data.checkout_expired ||
       !data.dispatch_claimed)) {
    throw new QrisClientError(
      'reconciliation_required'
    );
  }

  return {
    id: data.id,
    plan: stored.plan,
    amount: data.amount,
    state: data.state,
    qr: expiresAt <= Date.now() ? null : qr,
    reconciliationRequired:
      data.reconciliation_required ||
      (data.state === 'pending' &&
       expiresAt <= Date.now()),
    checkoutExpired:
      data.checkout_expired ||
      expiresAt <= Date.now(),
    expiresAt,
    dispatchClaimed: data.dispatch_claimed
  };
}