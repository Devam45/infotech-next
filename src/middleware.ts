/**
 * Refreshes the Supabase session cookie on each request, so an expiring JWT
 * is silently rotated and the user stays signed in. Required by @supabase/ssr.
 *
 * Only the admin area and login use the session, so public pages and the
 * chat API skip this auth round trip entirely.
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
  matcher: ["/admin/:path*", "/api/admin/:path*", "/login/:path*"],
};
