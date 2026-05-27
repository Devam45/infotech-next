/**
 * Supabase client for AUTH operations.
 *
 * Uses the anon (public) key, not the service-role key: auth is user-scoped
 * (sign in as the owner), not an admin bypass. A fresh client is created per
 * adapter instance so its in-memory session is isolated.
 *
 * Note on session persistence: real cross-request persistence for the Next.js
 * app uses cookie-based sessions via @supabase/ssr in middleware (wired in a
 * later phase). This client keeps the session in memory, which is what the
 * adapter's own methods (signIn -> getSession/getUser -> signOut) operate on.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/infrastructure/env";

export function createSupabaseAuthClient(): SupabaseClient {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false, // server-side; no localStorage. Session held in memory.
      autoRefreshToken: false,
    },
  });
}
