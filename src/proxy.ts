import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const COOKIE_NAME = 'strot_session';

// Helper to decode JWT payload without Node.js crypto dependencies.
function decodeJwt(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    // Base64Url decode the payload
    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const { pathname } = request.nextUrl;

  // Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.redirect(new URL(`/login?redirect=${pathname}`, request.url));
    }

    const payload = decodeJwt(token);
    if (!payload || payload.role !== 'organizer') {
      // Redirect non-organizers to homepage or a safe page
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Protect event registration, team creation, and submission routes
  if (
    pathname.includes('/register') ||
    pathname.includes('/team') ||
    pathname.includes('/submit')
  ) {
    // Avoid protecting login, signup, static, api routes
    if (
      !pathname.startsWith('/api') &&
      !pathname.startsWith('/login') &&
      !pathname.startsWith('/signup') &&
      pathname !== '/events' // Make sure /events itself is public
    ) {
      if (!token) {
        return NextResponse.redirect(new URL(`/login?redirect=${pathname}`, request.url));
      }

      const payload = decodeJwt(token);
      if (!payload) {
        return NextResponse.redirect(new URL(`/login?redirect=${pathname}`, request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/events/:slug/register',
    '/events/:slug/team',
    '/events/:slug/submit',
  ],
};
