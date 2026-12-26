import { NextRequest, NextResponse } from 'next/server';

// Current Marketplace project is preview-only. Do not reuse it for production.
const PREVIEW_ORIGIN = 'https://batam-go-app-git-mobile-batam-go.vercel.app';
const PREVIEW_DB = 'https://fctgkpsdixykwctepgnv.supabase.co';
const routes = new Map<string,string[]>(Object.entries({
  "/api/cabuci-account-auth": [
    "GET",
    "POST"
  ],
  "/api/cabuci-ads": [
    "GET",
    "POST"
  ],
  "/api/cabuci-chat": [
    "GET",
    "POST"
  ],
  "/api/cabuci-chat-photo": [
    "POST"
  ],
  "/api/cabuci-chat-voice": [
    "POST"
  ],
  "/api/cabuci-commercial-inquiry": [
    "POST"
  ],
  "/api/cabuci-layout": [
    "GET"
  ],
  "/api/cabuci-listing-draft": [
    "GET",
    "POST"
  ],
  "/api/cabuci-listing-publish": [
    "GET",
    "POST"
  ],
  "/api/cabuci-marketplace-detail": [
    "GET"
  ],
  "/api/cabuci-marketplace-feed": [
    "GET","POST"
  ],
  "/api/cabuci-marketplace-photo": [
    "GET"
  ],
  "/api/cabuci-photo-upload": [
    "GET",
    "POST"
  ],
  "/api/cabuci-profile": [
    "GET",
    "POST"
  ],
  "/api/cabuci-qris": ["POST"],
  "/api/cabuci-qris-notify": ["POST"],
  "/api/cabuci-promotion-eligibility": [
    "GET"
  ],
  "/api/cabuci-promotion-entitlement": [
    "GET"
  ],
  "/api/cabuci-push-web": [
    "POST"
  ],
  "/api/cabuci-radar": [
    "POST"
  ],
  "/api/cabuci-seller-draft": [
    "GET"
  ],
  "/api/cabuci-seller-management": [
    "GET",
    "POST"
  ],
  "/api/cabuci-seller-studio": [
    "GET"
  ],
  "/api/cabuci-wanted": [
    "POST"
  ],
  "/api/cabuci-wanted-offers": [
    "POST"
  ]
}));
export function proxy(req:NextRequest) {
 const deny=(status:number)=>NextResponse.json({ok:false,error:'Tidak tersedia.'},{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='mobile'||req.nextUrl.origin!==PREVIEW_ORIGIN)return deny(404);
 if(req.nextUrl.pathname==='/'){
  if(!['GET','HEAD'].includes(req.method))return deny(405);
  const r=NextResponse.next();
  r.headers.set('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  r.headers.set('X-Content-Type-Options','nosniff');
  r.headers.set('X-Robots-Tag','noindex, nofollow');
  r.headers.set('X-Cabuci-Build',process.env.VERCEL_GIT_COMMIT_SHA||'local');
  r.headers.set('Referrer-Policy','same-origin');
  return r;
 }
 const allowed=routes.get(req.nextUrl.pathname);
 if(!allowed)return deny(404);
 if(!allowed.includes(req.method))return deny(405);
 const origin=req.headers.get('origin');
 if(req.nextUrl.pathname!=='/api/cabuci-qris-notify'&&(origin!==null||req.method!=='GET')&&origin!==PREVIEW_ORIGIN)return deny(403);
 if(req.headers.get('sec-fetch-site')==='cross-site')return deny(403);
 if(process.env.CABUCI_SELLER_SUPABASE_URL?.trim().replace(/\/$/,'')!==PREVIEW_DB)return deny(503);
 return NextResponse.next();
}
export const config={matcher:['/','/api/:path*']};
