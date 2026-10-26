"use server";

/**
 * Two-step sign-in (TOTP) setup for the owner account, on Supabase Auth.
 * Adding a second authenticator or removing one needs a fully verified
 * session (requireOwner rejects "mfa_required"), and Supabase itself
 * requires aal2 to remove a verified factor.
 */

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { requireOwner, verifiedFactors } from "@/infrastructure/auth/owner-guard";
import { auditAdmin } from "@/infrastructure/admin-audit";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { logger } from "@/lib/logger";

export type StartEnrollResult =
  | { ok: true; factorId: string; qrCode: string; secret: string }
  | { ok: false };

export async function startTotpEnrollAction(): Promise<StartEnrollResult> {
  const owner = await requireOwner();
  const supabase = await createServerSupabaseClient();
  try {
    // An abandoned setup leaves an unverified factor behind; clear it first.
    for (const factor of owner.factors ?? []) {
      if (factor.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const shop = await getShopSettings();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      // Shown in the authenticator app; must be unique per user.
      issuer: shop.short_name,
      friendlyName: `Authenticator ${new Date().toISOString()}`,
    });
    if (error || !data) throw error ?? new Error("no enrollment data");
    return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
  } catch (err) {
    logger.error("[startTotpEnrollAction] failed", { err });
    return { ok: false };
  }
}

const ConfirmSchema = z.object({ factorId: z.string().uuid(), code: z.string().regex(/^\d{6}$/) });

export async function confirmTotpEnrollAction(
  factorId: string,
  code: string,
): Promise<{ ok: boolean; wrongCode?: boolean }> {
  const owner = await requireOwner();
  const parsed = ConfirmSchema.safeParse({ factorId, code: code.replace(/\s/g, "") });
  if (!parsed.success) return { ok: false, wrongCode: true };
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify(parsed.data);
  if (error) {
    logger.warn("[confirmTotpEnrollAction] code rejected", { reason: error.message });
    return { ok: false, wrongCode: true };
  }
  await auditAdmin(owner, {
    action: "security.mfa_added",
    entity_type: "user",
    entity_id: owner.id,
    after: { factorId: parsed.data.factorId },
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function removeTotpFactorAction(factorId: string): Promise<{ ok: boolean }> {
  const owner = await requireOwner();
  if (!verifiedFactors(owner).some((f) => f.id === factorId)) return { ok: false };
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    logger.error("[removeTotpFactorAction] failed", { reason: error.message });
    return { ok: false };
  }
  await auditAdmin(owner, {
    action: "security.mfa_removed",
    entity_type: "user",
    entity_id: owner.id,
    before: { factorId },
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
