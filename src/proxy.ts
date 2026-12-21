// Content Security Policy for pages: scripts only from this site with a fresh nonce per request.
import { NextResponse, type NextRequest } from 'next/server';

function csp(nonce: string): string {
  const dev = process.env.NODE_ENV === 'development';
  const preview = process.env.VERCEL_ENV === 'preview';
  const supa = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supaWs = supa?.replace(/^https:/, 'wss:');
  // Vercel's comment toolbar on preview deployments.
  const live = preview ? ' https://vercel.live' : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}${live}`,
    // React renders style attributes on the server; inline styles cannot run code.
    `style-src 'self' 'unsafe-inline'${live}`,
    `img-src 'self' data: blob:${live ? ' https://vercel.live https://vercel.com' : ''}`,
    `font-src 'self'${live ? ' https://vercel.live' : ''}`,
    `connect-src 'self'${supa ? ` ${supa} ${supaWs}` : ''}${live ? ' https://vercel.live wss://ws-us3.pusher.com' : ''}`,
    `frame-src ${live ? 'https://vercel.live' : "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(process.env.VERCEL ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = csp(nonce);
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not the API, Next's static files or files from /public (they have an extension).
      source: '/((?!api/|_next/static|_next/image|.*\\..*).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
