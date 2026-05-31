/**
 * Refreshes the Supabase session cookie on each request, so an expiring JWT
 * is silently rotated and the user stays signed in. Required by @supabase/ssr.
 *
 * The matcher excludes static assets and Next internals — middleware runs only
 * on real navigations and API calls.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createMiddlewareSupabaseClient } from "@/adapters/auth/supabase/ssr";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = createMiddlewareSupabaseClient(request, response);
  // Touching getUser() forces the SDK to refresh the cookie if needed.
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    // Run on everything except static files and the favicon.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
