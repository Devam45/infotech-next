/**
 * Phone number utilities for Indian phone numbers.
 *
 * Used by the agent's tool dispatcher (INF-073) and by any future
 * admin-side workflows that need to deduplicate or display phone
 * numbers consistently.
 *
 * Design choice:
 *   The tool layer accepts loose phone formats from the model
 *   (whatever the customer typed). This utility normalizes those into
 *   strict E.164 (+91XXXXXXXXXX) before they touch the database, so
 *   the DB has one canonical representation per number. Lookups by
 *   phone (e.g., findRecentByPhone) work reliably.
 *
 * Why we don't use libphonenumber-js:
 *   It's 100+ KB and our scope is exactly one country. A 30-line
 *   purpose-built normalizer is more honest. If we ever expand to
 *   other countries, swap to libphonenumber-js then.
 */

/**
 * Normalizes any common Indian phone number format to E.164 (+91XXXXXXXXXX).
 *
 * Accepts:
 *   - "+91 98202 61344"   ->  "+919820261344"
 *   - "+919820261344"     ->  "+919820261344"
 *   - "919820261344"      ->  "+919820261344"
 *   - "9820261344"        ->  "+919820261344"
 *   - "98202-61344"       ->  "+919820261344"
 *   - "(982) 026-1344"    ->  "+919820261344"
 *   - "098202-61344"      ->  "+919820261344"  (leading 0 stripped)
 *
 * Rejects (returns null):
 *   - Anything with fewer than 10 digits after stripping non-digits
 *   - 10-digit numbers not starting with 6-9 (Indian mobiles only)
 *   - Non-string inputs
 *   - Empty strings
 *
 * @param input - Raw phone string in any format
 * @returns Normalized E.164 (+91XXXXXXXXXX) or null if unparseable
 */
export function normalizeIndianPhone(input: string): string | null {
  if (typeof input !== "string" || input.trim() === "") {
    return null;
  }

  // Strip everything except digits.
  let digits = input.replace(/\D/g, "");

  // Strip a leading "0" if present (e.g. "098202..." -> "98202...").
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // Strip a leading "91" if it looks like a country code prefix
  // (i.e. results in a 10-digit national number).
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  // Must be exactly 10 digits at this point — the national number.
  if (digits.length !== 10) {
    return null;
  }

  // Indian mobile numbers must start with 6, 7, 8, or 9.
  // Landlines have area codes but our use case (WhatsApp / SMS callback)
  // requires mobile numbers only.
  if (!/^[6-9]/.test(digits)) {
    return null;
  }

  return `+91${digits}`;
}

/**
 * Format an E.164 Indian phone for display in UIs and messages.
 *
 * "+919820261344" -> "+91 98202 61344"
 *
 * If the input is not in valid E.164 Indian format, returns the input
 * unchanged so we don't silently swallow bad data.
 */
export function formatIndianPhoneForDisplay(e164: string): string {
  const m = e164.match(/^\+91(\d{5})(\d{5})$/);
  if (!m) return e164;
  return `+91 ${m[1]} ${m[2]}`;
}
