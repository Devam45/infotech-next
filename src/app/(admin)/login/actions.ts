"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { isOwnerEmail } from "@/infrastructure/auth/owner-guard";
import { container } from "@/infrastructure/container";
import { extractClientIp } from "@/lib/http-utils";
import { logger } from "@/lib/logger";

/** Shape returned to useActionState in the login page for inline error display. */
export interface LoginFormState {
  /** Translation key for the error, resolved by the client. */
  error: "invalid" | "credentials" | "throttled" | null;
  retryAfterSeconds?: number;
}

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function loginAction(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "invalid" };
  }

  // Throttle by IP + email so one attacker can't brute-force a password,
  // and a shared IP (shop Wi-Fi) doesn't lock out other accounts; then per
  // account across all IPs, so a botnet gets no more tries than one machine.
  const ip = extractClientIp({ headers: await headers() });
  const email = parsed.data.email.toLowerCase();
  const perIp = await container.loginRateLimiter.check(`${ip}:${email}`);
  const throttle = perIp.allowed ? await container.accountLoginRateLimiter.check(email) : perIp;
  if (!throttle.allowed) {
    logger.warn("[loginAction] throttled", { ip });
    return { error: "throttled", retryAfterSeconds: Math.ceil(throttle.retryAfterMs / 1000) };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Deliberately generic message — don't leak whether the email exists.
    logger.warn("[loginAction] sign-in failed", { reason: error.message });
    return { error: "credentials" };
  }

  // A valid Supabase account is not enough: it must be on the owner allowlist.
  if (!isOwnerEmail(data.user?.email)) {
    await supabase.auth.signOut();
    logger.warn("[loginAction] non-owner account rejected", { userId: data.user?.id });
    return { error: "credentials" };
  }

  // Force layouts to re-evaluate now that the user is authenticated, then
  // hand off to the admin dashboard.
  revalidatePath("/", "layout");
  redirect("/admin");
}
