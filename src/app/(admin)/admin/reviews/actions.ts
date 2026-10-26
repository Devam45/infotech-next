"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { auditAdmin } from "@/infrastructure/admin-audit";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";
import type { Review } from "@/ports/types";

export interface UpdateState {
  error: string | null;
  message: string | null;
}

const UpdateSchema = z.object({
  id: z.string().uuid(),
  is_approved: z.boolean().optional(),
  is_featured: z.boolean().optional(),
});

const CreateSchema = z.object({
  customer_name: z.string().min(2, "Name is required (min 2 chars)").max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5, "Comment is required (min 5 chars)").max(2000),
  is_approved: z.boolean(),
  is_featured: z.boolean(),
});

export async function updateReviewAction(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const owner = await requireOwner();
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = UpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: (await getI18n()).t.admin.actions.invalid, message: null };
  }

  try {
    const patch: Partial<Review> = {};
    if (parsed.data.is_approved !== undefined) patch.is_approved = parsed.data.is_approved;
    if (parsed.data.is_featured !== undefined) patch.is_featured = parsed.data.is_featured;

    // Defensive: can't be featured without being approved. Mirror the
    // implicit contract — featured carousel only pulls approved+featured.
    if (patch.is_featured === true) patch.is_approved = true;
    if (patch.is_approved === false) patch.is_featured = false;

    await container.reviewRepository.update(parsed.data.id, patch);
    await auditAdmin(owner, {
      action: "review.update",
      entity_type: "review",
      entity_id: parsed.data.id,
      after: patch,
    });
    revalidatePath("/admin/reviews");
    revalidatePath("/admin", "layout");
    return { error: null, message: (await getI18n()).t.admin.actions.reviewUpdated };
  } catch (err) {
    logger.error("[updateReviewAction] failed", { err });
    return { error: (await getI18n()).t.admin.common.updateFailed, message: null };
  }
}

export async function createReviewAction(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const owner = await requireOwner();
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = CreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: (await getI18n()).t.admin.actions.invalid, message: null };
  }
  try {
    const created = await container.reviewRepository.create({
      customer_name: parsed.data.customer_name.trim(),
      // Cast: schema enforces 1-5 already, but type wants 1|2|3|4|5 literal union
      rating: parsed.data.rating as 1 | 2 | 3 | 4 | 5,
      comment: parsed.data.comment.trim(),
      is_approved: parsed.data.is_approved,
      is_featured: parsed.data.is_featured && parsed.data.is_approved,
    });
    await auditAdmin(owner, {
      action: "review.create",
      entity_type: "review",
      entity_id: created.id,
      after: { customer_name: created.customer_name, rating: created.rating },
    });
    revalidatePath("/admin/reviews");
    revalidatePath("/admin", "layout");
    return { error: null, message: (await getI18n()).t.admin.actions.reviewAdded };
  } catch (err) {
    logger.error("[createReviewAction] failed", { err });
    return { error: (await getI18n()).t.admin.common.failed, message: null };
  }
}

export async function deleteReviewAction(formData: FormData): Promise<{ ok: boolean }> {
  const owner = await requireOwner();
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false };
  try {
    const before = await container.reviewRepository.findById(id);
    await container.reviewRepository.delete(id);
    await auditAdmin(owner, {
      action: "review.delete",
      entity_type: "review",
      entity_id: id,
      before,
    });
    revalidatePath("/admin/reviews");
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    logger.error("[deleteReviewAction] failed", { err });
    return { ok: false };
  }
}
