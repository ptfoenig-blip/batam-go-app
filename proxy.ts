import { NextRequest, NextResponse } from 'next/server';

// Current Marketplace project is preview-only. Do not reuse it for production.
const PREVIEW_ORIGIN = 'https://batam-go-app-git-staging-batam-go.vercel.app';
const PREVIEW_DB = 'https://fctgkpsdixykwctepgnv.supabase.co';
// CABUCI STEP15S8B legacy route guard
const RETIRED_LEGACY_ROUTES = new Set([
  '/api/chat',
  '/api/listings/lifecycle',
  '/api/object-dna',
  '/api/ownership',
  '/api/search',
  '/api/snap-sell',
  '/api/upload',
  '/api/upload/ads',
  '/api/verify',
]);
export function proxy(req: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (RETIRED_LEGACY_ROUTES.has(req.nextUrl.pathname.replace(/\/+$/, ''))) {
    return NextResponse.json({ ok: false, error: 'Tidak tersedia.' }, { status: 404, headers });
  }
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'staging' || req.nextUrl.origin !== PREVIEW_ORIGIN) {
    return NextResponse.json({ ok: false, error: 'Tidak tersedia.' }, { status: 404, headers });
  }
  if (process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/, '') !== PREVIEW_DB) {
    return NextResponse.json({ ok: false, error: 'Layanan belum tersedia.' }, { status: 503, headers });
  }
  return NextResponse.next();
}
// Explicit audited core routes only; admin, cron, commercial and static files retain their own guards.
export const config = { matcher: [
  '/api/chat',
  '/api/listings/lifecycle',
  '/api/object-dna',
  '/api/ownership',
  '/api/search',
  '/api/snap-sell',
  '/api/upload',
  '/api/upload/ads',
  '/api/verify',
  '/api/cabuci-account-auth', '/api/cabuci-email-otp-test',
  '/api/cabuci-listing-draft', '/api/cabuci-listing-publish',
  '/api/cabuci-marketplace-detail', '/api/cabuci-marketplace-feed', '/api/cabuci-marketplace-photo',
  '/api/cabuci-photo-upload', '/api/cabuci-seller-auth', '/api/cabuci-seller-draft',
  '/api/cabuci-seller-health', '/api/cabuci-seller-management', '/api/cabuci-seller-profile', '/api/cabuci-seller-studio',
  '/api/cabuci-chat', '/api/cabuci-chat-photo', '/api/cabuci-chat-voice',
  '/api/cabuci-radar', '/api/cabuci-wanted', '/api/cabuci-wanted-offers', '/api/cabuci-push-web'
] };
