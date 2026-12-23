import 'server-only';
import {createHmac} from 'node:crypto';

import {
  FEES, isPlan, isUuid, rpc, type Plan
} from './cabuci-qris-checkout-j28r4';

import {
  providerStatus, sandboxConfig
} from './cabuci-qris-provider-j28r4';

const STATES = new Set([
  'pending', 'paid', 'review', 'closed', 'reversed'
]);

function validOrder(v: unknown): v is string {
  return typeof v === 'string' &&
    v.startsWith('CB28-') &&
    isUuid(v.slice(5));
}

export async function verifyAndRecord(
  orderId: string,
  plan: Plan,
  boundTx: string | null
) {
  if (!validOrder(orderId) ||
      !isPlan(plan) ||
      (boundTx !== null && !isUuid(boundTx))) {
    throw new Error('invalid_order_context');
  }

  const cfg = sandboxConfig();

  // Obtain a fresh database-generated observation time.
  const context = await rpc(
    'cabuci_qris_context_j28r4',
    {
      p_scope: 'preview',
      p_order_id: orderId
    }
  );

  if (context.ok !== true ||
      context.scope !== 'preview' ||
      context.order_id !== orderId ||
      context.price_idr !== FEES[plan] ||
      context.live_payment !== false ||
      context.payment_authorized !== false ||
      typeof context.observed_at !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/
        .test(context.observed_at) ||
      !Number.isFinite(Date.parse(context.observed_at))) {
    throw new Error('ledger_context_rejected');
  }

  // Always obtain independent provider status.
  // Never treat client input or charge response
  // as final settlement evidence.
  const verified = await providerStatus(
    orderId, plan, boundTx
  );

  if (verified.kind === 'reconciliation_required') {
    return {
      kind: 'reconciliation_required' as const,
      orderId
    };
  }

  const o = verified.observation;

  const payload = JSON.stringify({
    p_scope: 'preview',
    p_order_id: orderId,
    p_transaction_id: o.transactionId,
    p_amount_idr: o.amount,
    p_currency: 'IDR',
    p_merchant_id: 'M416068788',
    p_payment_type: 'qris',
    p_status: o.state,
    p_status_code: o.code,
    p_fraud_status: o.fraud,
    p_observed_at: context.observed_at
  });

  if (Buffer.byteLength(payload, 'utf8') > 2048) {
    throw new Error('ledger_payload_invalid');
  }

  const proof = createHmac('sha256', cfg.mac)
    .update('CABUCI_J28_R4G_B\n' + payload, 'utf8')
    .digest('hex');

  const receipt = await rpc(
    'cabuci_qris_record_j28r4',
    {
      p_payload: payload,
      p_proof: proof
    }
  );

  if (receipt.ok !== true ||
      receipt.scope !== 'preview' ||
      receipt.order_id !== orderId ||
      receipt.transaction_id !== o.transactionId ||
      receipt.price_idr !== FEES[plan] ||
      receipt.provider_status !== o.state ||
      !isUuid(receipt.event_id) ||
      !STATES.has(receipt.state) ||
      receipt.promotion_activated !== false ||
      receipt.ranking_changed !== false ||
      receipt.live_payment !== false ||
      receipt.provider_authentication_external !== true ||
      typeof receipt.event_written !== 'boolean' ||
      typeof receipt.order_changed !== 'boolean' ||
      typeof receipt.duplicate_event !== 'boolean' ||
      typeof receipt.reconciliation_required !== 'boolean' ||
      receipt.event_written === receipt.duplicate_event) {
    throw new Error('ledger_receipt_rejected');
  }

  if (receipt.duplicate_event &&
      receipt.order_changed &&
      !(o.state === 'pending' &&
        receipt.state === 'review' &&
        receipt.reconciliation_required === true &&
        receipt.reconciliation_event_written === true &&
        isUuid(receipt.reconciliation_event_id))) {
    throw new Error('duplicate_receipt_changed_order');
  }

  if (['review', 'reversed'].includes(receipt.state) &&
      receipt.reconciliation_required !== true) {
    throw new Error('reconciliation_contract_failed');
  }

  if (o.state === 'settlement' &&
      !['paid', 'review', 'reversed'].includes(
        receipt.state
      )) {
    throw new Error('settlement_state_invalid');
  }

  return {
    kind: 'recorded' as const,
    orderId,
    transactionId: o.transactionId,
    providerState: o.state,
    state: receipt.state as string,
    eventId: receipt.event_id as string,
    duplicate: receipt.duplicate_event as boolean,
    reconciliationRequired:
      receipt.reconciliation_required as boolean
  };
}