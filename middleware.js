import { NextResponse } from 'next/server';

/**
 * Lightweight middleware:
 * - Skip static assets / image optimizer / public files
 * - Keep HTML responses uncacheable so nginx never serves stale chunk references after deploy
 */
export function middleware(request) {
  const response = NextResponse.next();
  const pathname = request.nextUrl.pathname;

  const isDocument =
    !pathname.startsWith('/_next/') &&
    !pathname.startsWith('/api/') &&
    !pathname.includes('.');

  if (isDocument) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match page routes only — skip static files, images, and Next internals.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)',
  ],
};
