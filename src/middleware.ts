import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

const PUBLIC_PATHS = [
  '/login',
  '/api/auth',
  '/api/health',
  '/api/cron',
  '/api/locale',
  '/manifest.json',
  '/sw.js',
  '/tenuepro-logo.svg',
  '/icon-192.svg',
  '/icon-512.svg',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
  ) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const hasSecureCookie = request.cookies.has('__Secure-authjs.session-token');
  const hasPlainCookie = request.cookies.has('authjs.session-token');

  let token = null;
  if (hasSecureCookie) {
    token = await getToken({ req: request, secret, secureCookie: true });
  }
  if (!token && hasPlainCookie) {
    token = await getToken({ req: request, secret, secureCookie: false });
  }

  // Unauthenticated -> redirect to /login (or 401 for API)
  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = token.role as string | undefined;

  // Subcontractors can ONLY access /portal and /api/*
  if (role === 'SUBCONTRACTOR') {
    if (!pathname.startsWith('/portal') && !pathname.startsWith('/api/')) {
      return NextResponse.redirect(new URL('/portal', request.url));
    }
  }

  // Admin route protection
  if (pathname.startsWith('/admin') && role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
