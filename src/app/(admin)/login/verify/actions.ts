"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { checkOwner, verifiedFactors } from "@/infrastructure/auth/owner-guard";
import { container } from "@/infrastructure/container";
import { extractClientIp } from "@/lib/http-utils";
import { logger } from "@/lib/logger";

export interface VerifyFormState {
  /** Translation key under admin.login.verify.errors. */
  error: "invalid" | "code" | "throttled" | null;
  retryAfterSeconds?: number;
}

/** Second sign-in step: the 6-digit code from the owner's authenticator app. */
export async function verifyMfaAction(
  _prev: VerifyFormState,
  formData: FormData,
): Promise<VerifyFormState> {
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "invalid" };

  const access = await checkOwner();
  if (access.status === "owner") redirect("/admin");
  if (access.status !== "mfa_required") redirect("/login");

  // Same budget as password attempts: 1,000,000 codes vs a handful of tries,
  // per IP and then per account across all IPs.
  const ip = extractClientIp({ headers: await headers() });
  const perIp = await container.loginRateLimiter.check(`mfa:${ip}:${access.user.id}`);
  const throttle = perIp.allowed
    ? await container.accountLoginRateLimiter.check(`mfa:${access.user.id}`)
    : perIp;
  if (!throttle.allowed) {
    logger.warn("[verifyMfaAction] throttled", { ip });
    return { error: "throttled", retryAfterSeconds: Math.ceil(throttle.retryAfterMs / 1000) };
  }

  const supabase = await createServerSupabaseClient();
  // A backup phone is a second factor: the code matches one of them.
  for (const factor of verifiedFactors(access.user)) {
    if (factor.factor_type !== "totp") continue;
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (!error) {
      revalidatePath("/", "layout");
      redirect("/admin");
    }
  }
  logger.warn("[verifyMfaAction] wrong code", { userId: access.user.id });
  return { error: "code" };
}
