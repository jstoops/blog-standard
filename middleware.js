import { NextResponse } from 'next/server';
import { auth0 } from './lib/auth0';

const AUTH_ROUTES = [
  '/auth/login',
  '/auth/logout',
  '/auth/callback',
  '/auth/profile',
];

// Signs in and out, and keeps sessions alive. It protects nothing: each page and API route does that
// itself.
export async function middleware(request) {
  const { pathname } = request.nextUrl;
  // The package also has routes that this site doesn't use, such as signing in with a code by email
  if (pathname.startsWith('/auth/') && !AUTH_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }
  return auth0.middleware(request);
}

export const config = {
  // Not for files, Stripe's webhook, or `/me/` and `/my-org/`, which the package would pass on to Auth0
  matcher: [
    '/((?!_next/static|_next/image|api/webhooks/|me/|my-org/|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)',
  ],
};
