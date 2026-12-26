import {
  resolvePersistentSession,
  SessionError
} from '../../lib/cabuci-account-session-v132';

import {
  previewAllowed,
  isPlan,
  isUuid
} from '../../lib/cabuci-qris-checkout-j28r4';

import {
  runCheckout
} from '../../lib/cabuci-qris-engine-j28r4';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_BODY = 2048;

function reply(
  status: number,
  data: Record<string, unknown>
) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'Vary': 'Cookie, Origin',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin'
    }
  });
}

function locked() {
  return reply(403, {
    ok: false,
    code: 'checkout_locked',
    checkout_locked: true,
    live_payment: false,
    promotion_activated: false,
    ranking_enabled: false
  });
}

function reject(status: number, code: string) {
  return reply(status, {
    ok: false,
    code,
    live_payment: false,
    promotion_activated: false,
    ranking_enabled: false
  });
}

class RequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string
  ) {
    super(code);
  }
}

async function readBody(req: Request) {
  const contentType = req.headers
    .get('content-type')
    ?.split(';')[0].trim().toLowerCase();

  if (contentType !== 'application/json') {
    throw new RequestError(
      415, 'unsupported_content_type'
    );
  }

  const encoding = req.headers.get('content-encoding');

  if (encoding && encoding !== 'identity') {
    throw new RequestError(
      415, 'unsupported_content_encoding'
    );
  }

  const length = req.headers.get('content-length');

  if (length !== null &&
      (!/^\d+$/.test(length) ||
       Number(length) > MAX_BODY)) {
    throw new RequestError(413, 'request_too_large');
  }

  const reader = req.body?.getReader();

  if (!reader) {
    throw new RequestError(400, 'invalid_request');
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const {done, value} = await reader.read();

      if (done) break;

      total += value.byteLength;

      if (total > MAX_BODY) {
        await reader.cancel();
        throw new RequestError(
          413, 'request_too_large'
        );
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  let data: unknown;

  try {
    data = JSON.parse(
      new TextDecoder('utf-8', {fatal: true})
        .decode(Buffer.concat(chunks))
    );
  } catch {
    throw new RequestError(400, 'invalid_json');
  }

  if (!data || typeof data !== 'object' ||
      Array.isArray(data)) {
    throw new RequestError(400, 'invalid_request');
  }

  const body = data as Record<string, unknown>;
  const keys = Object.keys(body);

  if (keys.length !== 4 ||
      keys.some(k => ![
        'action', 'listing_id', 'plan', 'nonce'
      ].includes(k))) {
    throw new RequestError(400, 'invalid_request');
  }

  if ((body.action !== 'start' &&
       body.action !== 'status') ||
      !isUuid(body.listing_id) ||
      !isUuid(body.nonce) ||
      !isPlan(body.plan)) {
    throw new RequestError(400, 'invalid_request');
  }

  return {
    action: body.action,
    listing: body.listing_id.toLowerCase(),
    plan: body.plan,
    nonce: body.nonce.toLowerCase()
  } as const;
}

export async function POST(){
  return Response.json({ok:false,code:"seller_promotion_disabled",error:"Promosi berbayar penjual dinonaktifkan."},{status:403,headers:{"Cache-Control":"no-store"}});
}
async function archived_POST(req: Request) {
  // Fail closed. Sandbox checkout is disabled
  // unless all preview gates are explicitly enabled.
  if (!previewAllowed(req) ||
      process.env.CABUCI_QRIS_SANDBOX !== 'true' ||
      process.env.CABUCI_J28_SANDBOX_CHECKOUT_ENABLED
        !== 'true') {
    return locked();
  }

  const pilotListing =
    process.env.CABUCI_J28_SANDBOX_PILOT_LISTING_ID
      ?.trim().toLowerCase();

  if (!isUuid(pilotListing)) {
    return locked();
  }

  try {
    const input = await readBody(req);

    const session = await resolvePersistentSession(req);

    if (!session || !isUuid(session.actor)) {
      return reject(401, 'login_required');
    }

    const expectedAccount =
      req.headers.get('x-cabuci-account-id');

    if (!isUuid(expectedAccount) ||
        expectedAccount.toLowerCase() !==
          session.actor.toLowerCase()) {
      return reject(403, 'account_session_mismatch');
    }

    if (input.listing !== pilotListing) {
      return reject(403, 'request_forbidden');
    }

    const result = await runCheckout(
      input.action,
      {
        actor: session.actor.toLowerCase(),
        listing: input.listing,
        plan: input.plan,
        nonce: input.nonce
      }
    );

    if (result.ok === true) {
      return reply(200, result);
    }

    switch (result.code) {
      case 'rate_limit':
        return reject(429, result.code);

      case 'not_eligible':
      case 'scope_forbidden':
        return reject(403, result.code);

      case 'order_unavailable':
        return reject(404, result.code);

      case 'nonce_conflict':
      case 'reconciliation_required':
      case 'existing_order_requires_reconciliation':
        return reject(409, result.code);

      default:
        return reject(503, 'service_unavailable');
    }

  } catch (error) {
    if (error instanceof RequestError) {
      return reject(error.status, error.code);
    }

    if (error instanceof SessionError) {
      if (error.status === 401) {
        return reject(401, 'login_required');
      }

      if (error.status === 403) {
        return reject(403, 'request_forbidden');
      }
    }

    return reject(503, 'service_unavailable');
  }
}