/**
 * Owner allowlist helpers.
 *
 * Supabase Auth answers "is this person signed in?", but any visitor can
 * create an account if public sign-up is enabled. Admin access therefore
 * requires BOTH a valid session AND an email on this allowlist.
 *
 * The allowlist comes from configuration (ADMIN_EMAILS, falling back to
 * OWNER_EMAIL) — never from code — so adding a second staff member is an
 * env change, not a deploy.
 */

/**
 * Parse a comma-separated list of emails into a normalized set.
 * Whitespace and casing are ignored; empty entries are dropped.
 */
export function parseAdminEmails(raw: string | undefined | null): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0),
  );
}

/** True when `email` is present in the allowlist (case-insensitive). */
export function isAllowedAdminEmail(
  email: string | undefined | null,
  allowlist: ReadonlySet<string>,
): boolean {
  if (!email) return false;
  return allowlist.has(email.trim().toLowerCase());
}
