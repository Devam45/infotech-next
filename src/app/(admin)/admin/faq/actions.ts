"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { logger } from "@/lib/logger";
import type { FaqEntryInput, FaqCategoryId } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";

export interface FaqActionState {
  error: string | null;
  message: string | null;
}

const CategorySchema = z.enum(FAQ_CATEGORY_IDS as readonly [FaqCategoryId, ...FaqCategoryId[]]);

const CreateSchema = z.object({
  category: CategorySchema,
  question: z.string().min(5, "Question is required (min 5 chars)").max(500),
  answer: z.string().min(10, "Answer is required (min 10 chars)").max(5000),
  sort_order: z.number().int().min(0).max(9999),
  is_published: z.boolean(),
});

const UpdateSchema = CreateSchema.partial().extend({
  id: z.string().uuid(),
});

/**
 * Create a new FAQ. If sort_order is 0, auto-assigns next-available
 * within the category (max + 1) so newly-added Q&As land at the end of
 * their category by default. Owner can override by entering a specific
 * value in the form.
 */
export async function createFaqAction(
  _prev: FaqActionState,
  formData: FormData,
): Promise<FaqActionState> {
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = CreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input", message: null };
  }

  try {
    let sortOrder = parsed.data.sort_order;
    if (sortOrder === 0) {
      const max = await container.faqRepository.getMaxSortOrderInCategory(parsed.data.category);
      sortOrder = max + 1;
    }

    const input: FaqEntryInput = {
      category: parsed.data.category,
      question: parsed.data.question.trim(),
      answer: parsed.data.answer.trim(),
      sort_order: sortOrder,
      is_published: parsed.data.is_published,
    };

    await container.faqRepository.create(input);
    revalidatePath("/admin/faq");
    revalidatePath("/admin", "layout");
    revalidatePath("/faq");
    return { error: null, message: "FAQ created." };
  } catch (err) {
    logger.error("[createFaqAction] failed", { err });
    return { error: err instanceof Error ? err.message : "Create failed", message: null };
  }
}

export async function updateFaqAction(
  _prev: FaqActionState,
  formData: FormData,
): Promise<FaqActionState> {
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = UpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input", message: null };
  }

  try {
    const patch: Partial<FaqEntryInput> = {};
    if (parsed.data.category !== undefined) patch.category = parsed.data.category;
    if (parsed.data.question !== undefined) patch.question = parsed.data.question.trim();
    if (parsed.data.answer !== undefined) patch.answer = parsed.data.answer.trim();
    if (parsed.data.sort_order !== undefined) patch.sort_order = parsed.data.sort_order;
    if (parsed.data.is_published !== undefined) patch.is_published = parsed.data.is_published;

    await container.faqRepository.update(parsed.data.id, patch);
    revalidatePath("/admin/faq");
    revalidatePath("/admin", "layout");
    revalidatePath("/faq");
    return { error: null, message: "FAQ updated." };
  } catch (err) {
    logger.error("[updateFaqAction] failed", { err });
    return { error: err instanceof Error ? err.message : "Update failed", message: null };
  }
}

/**
 * Inline toggle from the list view — no full form, just flip is_published.
 * Bound to a small <form> next to each FAQ row.
 */
export async function togglePublishedAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("next") ?? "") === "true";
  if (!id) return;
  try {
    await container.faqRepository.update(id, { is_published: next });
    revalidatePath("/admin/faq");
    revalidatePath("/admin", "layout");
    revalidatePath("/faq");
  } catch (err) {
    logger.error("[togglePublishedAction] failed", { err });
  }
}

export async function deleteFaqAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  try {
    await container.faqRepository.delete(id);
    revalidatePath("/admin/faq");
    revalidatePath("/admin", "layout");
    revalidatePath("/faq");
  } catch (err) {
    logger.error("[deleteFaqAction] failed", { err });
  }
}
