import 'server-only';

import {
  FEES,
  isPlan,
  isUuid,
  reserve,
  orderStatus,
  claimDispatch,
  type Plan
} from './cabuci-qris-checkout-j28r4';

import {
  sandboxConfig,
  providerChargeOnce
} from './cabuci-qris-provider-j28r4';

import {
  verifyAndRecord
} from './cabuci-qris-ledger-j28r4';

type Input = {
  actor: string;
  listing: string;
  plan: Plan;
  nonce: string;
};

type Action = 'start' | 'status';

const SAFE_CODES = new Set([
  'not_eligible',
  'nonce_conflict',
  'rate_limit',
  'reconciliation_required',
  'existing_order_requires_reconciliation',
  'order_unavailable',
  'scope_forbidden'
]);

function fail(code: unknown) {
  return {
    ok: false as const,
    code: typeof code === 'string' &&
      SAFE_CODES.has(code)
        ? code
        : 'service_unavailable',
    live_payment: false,
    promotion_activated: false,
    ranking_enabled: false
  };
}

function validateInput(input: Input) {
  if (!isUuid(input.actor) ||
      !isUuid(input.listing) ||
      !isUuid(input.nonce) ||
      !isPlan(input.plan)) {
    throw new Error('invalid_request');
  }
}

function assertBinding(
  data: Record<string, unknown>,
  input: Input
) {
  if (data.listing_id !== input.listing ||
      data.plan !== input.plan ||
      data.price_idr !== FEES[input.plan]) {
    throw new Error('order_binding_failed');
  }
}

function present(
  data: Record<string, unknown>,
  input: Input
) {
  assertBinding(data, input);

  const pending = data.state === 'pending';
  const reconciliation =
    data.reconciliation_required === true ||
    (pending && data.checkout_expired === true);

  const qr =
    pending &&
    !reconciliation &&
    data.dispatch_claimed === true &&
    isUuid(data.transaction_id)
      ? 'https://api.sandbox.midtrans.com/v2/qris/' +
        data.transaction_id + '/qr-code'
      : null;

  return {
    ok: true as const,
    scope: 'preview',
    sandbox_only: true,
    id: data.order_id,
    listing_id: input.listing,
    plan: input.plan,
    amount: FEES[input.plan],
    state: data.state,
    qr,
    expires_at: data.expires_at,
    checkout_expired: data.checkout_expired,
    reconciliation_required: reconciliation,
    dispatch_claimed: data.dispatch_claimed,
    live_payment: false,
    payment_authorized: false,
    promotion_activated: false,
    ranking_enabled: false
  };
}

async function refresh(
  input: Input,
  known: Record<string, unknown>,
  chargeTx: string | null = null
) {
  assertBinding(known, input);

  if (known.dispatch_claimed !== true) {
    return present(known, input);
  }

  if (typeof known.order_id !== 'string') {
    throw new Error('invalid_order');
  }

  const storedTx = known.transaction_id;

  if (storedTx !== null && !isUuid(storedTx)) {
    throw new Error('invalid_transaction_binding');
  }

  if (storedTx !== null &&
      chargeTx !== null &&
      storedTx !== chargeTx) {
    return fail('reconciliation_required');
  }

  const verified = await verifyAndRecord(
    known.order_id,
    input.plan,
    storedTx ?? chargeTx
  );

  if (verified.kind === 'reconciliation_required') {
    return fail('reconciliation_required');
  }

  const current = await orderStatus(
    input.actor, input.nonce
  );

  if (current.ok !== true ||
      current.order_id !== known.order_id ||
      current.transaction_id !== verified.transactionId) {
    return fail('reconciliation_required');
  }

  return present(current, input);
}

export async function runCheckout(
  action: Action,
  input: Input
) {
  validateInput(input);

  if (action !== 'start' && action !== 'status') {
    return fail('invalid_request');
  }

  // Validate sandbox configuration before
  // any reservation or dispatch side effect.
  sandboxConfig();

  try {
    const existing = await orderStatus(
      input.actor, input.nonce
    );

    if (existing.ok === true) {
      assertBinding(existing, input);

      // Status requests can never reserve or charge.
      if (action === 'status') {
        return await refresh(input, existing);
      }

      // A previously dispatched order is status-only.
      if (existing.dispatch_claimed === true) {
        return await refresh(input, existing);
      }

      if (existing.state !== 'pending' ||
          existing.checkout_expired === true ||
          existing.reconciliation_required === true) {
        return present(existing, input);
      }
    } else {
      if (existing.code !== 'order_unavailable') {
        return fail(existing.code);
      }

      if (action === 'status') {
        return fail('order_unavailable');
      }
    }

    // Only an explicit start request reaches here.
    const reservation = await reserve(
      input.actor,
      input.listing,
      input.plan,
      input.nonce
    );

    if (reservation.ok !== true) {
      return fail(reservation.code);
    }

    const dispatch = await claimDispatch(
      input.actor,
      reservation.order_id,
      input.listing,
      input.plan
    );

    if (dispatch.ok !== true) {
      return fail(dispatch.code);
    }

    if (dispatch.dispatch_authorized === false &&
        dispatch.provider_method === 'status_only') {

      const current = await orderStatus(
        input.actor, input.nonce
      );

      if (current.ok !== true ||
          current.order_id !== reservation.order_id) {
        return fail('reconciliation_required');
      }

      return await refresh(input, current);
    }

    if (dispatch.dispatch_authorized !== true ||
        dispatch.provider_method !== 'charge_once') {
      return fail('reconciliation_required');
    }

    // The only charge call in the orchestrator.
    // No loop, retry, or fallback charge.
    const charged = await providerChargeOnce(
      dispatch,
      reservation.order_id,
      input.listing,
      input.plan
    );

    const current = await orderStatus(
      input.actor, input.nonce
    );

    if (current.ok !== true ||
        current.order_id !== reservation.order_id ||
        current.dispatch_claimed !== true) {
      return fail('reconciliation_required');
    }

    return await refresh(
      input,
      current,
      charged.transactionId
    );

  } catch {
    // Any uncertain outcome requires status
    // verification. Never retry charge here.
    return fail('reconciliation_required');
  }
}