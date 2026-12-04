import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isPlatformRole } from '@spark/types'
import {
  clearLegacySessionFromRequest,
  getSessionFromRequest,
  hasLapsedAdminWindow,
  isDashboardRole,
} from './lib/session'
import { PATHNAME_HEADER } from './lib/onboarding-gate'

// A redirect is a new response, so the cookie headers queued on `res` (an expired session being
// cleared, the legacy cookie being dropped) would be lost with it unless they are carried over.
function redirectTo(url: URL, res: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url)
  for (const cookie of res.headers.getSetCookie()) {
    redirect.headers.append('set-cookie', cookie)
  }
  return redirect
}

export async function middleware(req: NextRequest): Promise<NextResponse> {
  // The dashboard layout cannot read the path itself, and it needs it to decide whether an
  // unfinished business setup should redirect (see onboardingRedirect).
  const forwarded = new Headers(req.headers)
  forwarded.set(PATHNAME_HEADER, req.nextUrl.pathname)
  const res = NextResponse.next({ request: { headers: forwarded } })
  await clearLegacySessionFromRequest(req, res)
  const requiresPlatformAdmin = req.nextUrl.pathname.startsWith('/admin')
  const session = await getSessionFromRequest(
    req,
    res,
    requiresPlatformAdmin ? 'admin' : 'dashboard',
  )

  if (!session.accessToken || !session.user) {
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('from', req.nextUrl.pathname + req.nextUrl.search)
    return redirectTo(loginUrl, res)
  }

  const allowed = requiresPlatformAdmin
    ? isPlatformRole(session.user.role)
    : isDashboardRole(session.user.role)

  if (!allowed) {
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('error', 'forbidden')
    return redirectTo(loginUrl, res)
  }

  // Mirrors the check in (dashboard)/layout.tsx: for a platform-tier role, /dashboard must
  // not pass once the separately-issued /admin cookie has hit its own, much shorter TTL —
  // see hasLapsedAdminWindow for why this reads a shadow field on the dashboard session
  // rather than the real /admin cookie (Path scoping means this request never carries it).
  if (
    !requiresPlatformAdmin &&
    isPlatformRole(session.user.role) &&
    hasLapsedAdminWindow(session)
  ) {
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('from', req.nextUrl.pathname + req.nextUrl.search)
    loginUrl.searchParams.set('error', 'expired')
    return redirectTo(loginUrl, res)
  }

  return res
}

// WHY: session cookies are scoped to /dashboard and /admin, so no other path can carry
// one — matching them here would redirect authenticated users to /login. The root page is
// a bare redirect into /dashboard, where this guard applies.
export const config = {
  matcher: ['/dashboard', '/dashboard/:path*', '/admin', '/admin/:path*'],
}
