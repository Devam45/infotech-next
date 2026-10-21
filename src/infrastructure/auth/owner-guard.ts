/**
 * Owner authorization for every admin entry point.
 *
 * Why this exists:
 *   Server actions and route handlers are public HTTP endpoints — the
 *   /admin layout redirect does NOT protect them. Every admin mutation
 *   therefore calls one of the guards below before touching data.
 *
 *   A Supabase session alone is also not enough: if public sign-up is
 *   enabled, anyone can create an account. The guard additionally checks
 *   the signed-in email against the configured allowlist
 *   (ADMIN_EMAILS, falling back to OWNER_EMAIL).
 *
 * Usage:
 *   - Server Components / layouts: `const owner = await getOwner()`
 *   - Server actions:              `await requireOwner()` (throws)
 *   - Route handlers:              `const denied = await ownerGuardResponse(); if (denied) return denied;`
 */

import { cache } from "react";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { env } from "@/infrastructure/env";
import { isAllowedAdminEmail, parseAdminEmails } from "@/lib/admin-emails";
import { UnauthorizedError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const allowlist = parseAdminEmails(env.ADMIN_EMAILS ?? env.OWNER_EMAIL);

/** True when the email may access the admin area. */
export function isOwnerEmail(email: string | null | undefined): boolean {
  return isAllowedAdminEmail(email, allowlist);
}

export type OwnerCheck =
  | { status: "owner"; user: User }
  | { status: "anonymous" }
  | { status: "forbidden"; user: User };

/**
 * Resolve the current request's session against the owner allowlist.
 * Cached per server render, so the layout and the page share one Supabase
 * Auth call (actions and route handlers are separate requests anyway).
 */
export const checkOwner = cache(async (): Promise<OwnerCheck> => {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "anonymous" };
  if (!isOwnerEmail(user.email)) {
    logger.warn("admin access denied: signed-in user is not on the allowlist", {
      userId: user.id,
    });
    return { status: "forbidden", user };
  }
  return { status: "owner", user };
});

/** Returns the owner user, or null for anonymous / non-allowlisted sessions. */
export async function getOwner(): Promise<User | null> {
  const result = await checkOwner();
  return result.status === "owner" ? result.user : null;
}

/** For server actions: throws UnauthorizedError unless the caller is the owner. */
export async function requireOwner(): Promise<User> {
  const owner = await getOwner();
  if (!owner) throw new UnauthorizedError("Owner sign-in required");
  return owner;
}

/** For route handlers: a 401/403 response to return, or null when allowed. */
export async function ownerGuardResponse(): Promise<NextResponse | null> {
  const result = await checkOwner();
  if (result.status === "anonymous") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (result.status === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}
