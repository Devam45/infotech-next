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
 *
 * /hi/… and /mr/… show the normal public page in that language.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createMiddlewareSupabaseClient } from "@/adapters/auth/supabase/ssr";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_OPTIONS,
  LOCALE_HEADER,
  splitLocalePath,
  type Locale,
} from "@/i18n/config";
import { isPublicPath } from "@/lib/public-pages";
import { contentSecurityPolicy } from "../content-security-policy.mjs";

function localizedPage(request: NextRequest, locale: Locale, path: string): NextResponse {
  // Anything else is a 404: /hi/admin must not become a way around the admin rules below.
  if (!isPublicPath(path)) return NextResponse.next();
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const url = request.nextUrl.clone();
  url.pathname = path;
  const response = NextResponse.rewrite(url, { request: { headers } });
  // Links inside the page carry no language; the cookie keeps the visit in this one.
  if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { locale, path } = splitLocalePath(request.nextUrl.pathname);
  if (locale) return localizedPage(request, locale, path);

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
  matcher: ["/admin/:path*", "/api/admin/:path*", "/login/:path*", "/hi/:path*", "/mr/:path*"],
};
