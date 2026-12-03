// CABUCI V13.1 - retire the synthetic identity-document upload route.
// No request body, authentication token, environment secret or database access.
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function retired() {
  const staging = process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'staging';
  return Response.json(staging ? {
    ok: false,
    revision: 'V13.1_KYC_DISABLED',
    error: 'Pengajuan dokumen identitas dinonaktifkan. CABUCI tidak meminta KTP atau paspor.'
  } : { ok: false, error: 'Not found' }, {
    status: staging ? 410 : 404,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  });
}

export async function GET() { return retired(); }
export async function POST() { return retired(); }
