import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth-cookie'

// First, optimistic check: admin pages and the food truck's point of sale redirect to the login
// when there is no session cookie (the login then sends back to the page asked for).
// The signature is verified again in every admin page and Server Action (requireAdmin).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/admin/login') return NextResponse.next()
  if (!request.cookies.has(SESSION_COOKIE)) {
    const login = new URL('/admin/login', request.url)
    if (pathname.startsWith('/foodtruck')) login.searchParams.set('next', pathname)
    return NextResponse.redirect(login)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin/:path*', '/foodtruck/:path*'] }
