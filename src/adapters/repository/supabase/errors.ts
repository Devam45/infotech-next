/**
 * Translates Supabase/PostgREST errors into domain errors.
 * Keeps vendor-specific error shapes out of the core/business layer.
 */

import { ExternalServiceError, ConflictError } from "@/lib/errors";
import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Convert a Supabase PostgrestError into the appropriate DomainError.
 *
 * @param error - The error returned by a Supabase query
 * @param operation - Human-readable description (e.g., "create product")
 */
export function translateSupabaseError(error: PostgrestError, operation: string): never {
  // Postgres unique-violation error code is 23505
  if (error.code === "23505") {
    throw new ConflictError(`${operation} failed: ${error.message}`, {
      cause: error,
    });
  }

  // Everything else is treated as a transient/infrastructure failure
  throw new ExternalServiceError("supabase", `${operation} failed: ${error.message}`, {
    retryable: true,
    cause: error,
  });
}
