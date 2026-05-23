/**
 * Shared Supabase client for repository adapters.
 *
 * Uses the SERVICE ROLE key — this bypasses Row Level Security and must
 * ONLY ever run server-side. Repository adapters are invoked from API
 * routes and server components, never from the browser.
 *
 * This is one of the few modules permitted to import the Supabase SDK
 * (adapters layer only, per the hexagonal boundary rules).
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/infrastructure/env";

let cached: SupabaseClient | null = null;

/**
 * Get the shared service-role Supabase client (singleton).
 * Lazily created on first use so env validation runs first.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (cached) return cached;

  cached = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      // Server-side: no session persistence, no token auto-refresh
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cached;
}
