/**
 * @supabase/ssr clients for Next.js App Router — cookie-backed sessions.
 *
 * Why this exists alongside SupabaseAuthAdapter:
 *  - SupabaseAuthAdapter (INF-040) keeps sessions in memory; suitable for
 *    background jobs, tests, and stateless server checks.
 *  - The Next.js app needs sessions that survive across HTTP requests, which
 *    means cookies. @supabase/ssr handles the cookie set/refresh dance.
 *  - This file is the ONLY place outside the existing adapter that imports
 *    @supabase/ssr, keeping the vendor boundary tight.
 *
 * Two factories for the two Next.js contexts they're called from:
 *   - createServerSupabaseClient(): Server Components, Server Actions, Route Handlers
 *   - createMiddlewareSupabaseClient(): the middleware (gets req+res to write cookies)
 *
 * Sessions are only ever read on the server, so the auth cookies are
 * httpOnly: script in the page (an XSS bug included) cannot read the token.
 */

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/infrastructure/env";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

/** Server Components, Server Actions, Route Handlers. */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // setAll is called from a Server Component — Next forbids cookie
          // writes there. The middleware refreshes the session, so ignoring
          // these writes is safe.
        }
      },
    },
  });
}

/** Middleware — receives the NextRequest/NextResponse to write cookies through. */
export function createMiddlewareSupabaseClient(req: NextRequest, res: NextResponse) {
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookieOptions,
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          req.cookies.set(name, value);
          res.cookies.set(name, value, options as CookieOptions);
        }
      },
    },
  });
}
