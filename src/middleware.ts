/**
 * Refreshes the Supabase session cookie on each request, so an expiring JWT
 * is silently rotated and the user stays signed in. Required by @supabase/ssr.
 *
 * Only the admin area and login use the session, so public pages and the
 * chat API skip this auth round trip entirely.
 *
 * Admin and login pages also get the strict script policy: a fresh nonce per
 * request, which Next stamps on its own scripts (read from the request's
 * CSP header). It replaces the site-wide CSP header from next.config.mjs, so
 * it is the same policy (content-security-policy.mjs) with the nonce added.
 * Public pages keep the site-wide policy so they stay cacheable.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createMiddlewareSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { contentSecurityPolicy } from "../content-security-policy.mjs";

export async function middleware(request: NextRequest) {
  const isPage = !request.nextUrl.pathname.startsWith("/api/");
  const requestHeaders = new Headers(request.headers);
  let policy: string | null = null;
  if (isPage) {
    const nonce = btoa(crypto.randomUUID());
    policy = contentSecurityPolicy({ nonce });
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("content-security-policy", policy);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (policy) response.headers.set("Content-Security-Policy", policy);

  const supabase = createMiddlewareSupabaseClient(request, response);
  // Refreshes the cookie if the token expired, then checks the token against
  // the project's public signing key locally: no auth round trip per click.
  // The admin layout and API guards still call getUser() (owner allowlist,
  // live 2-step factors, revoked sessions).
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/login/:path*"],
};
