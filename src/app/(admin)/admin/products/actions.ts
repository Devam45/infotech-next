"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { container } from "@/infrastructure/container";
import { logger } from "@/lib/logger";
import { ProductFormSchema, type ProductFormValues } from "@/core/services/product-schema";
import type { ProductInput } from "@/ports/types";
import { z } from "zod";

export interface SaveProductState {
  error: string | null;
  warning: string | null;
  /** Field-level errors when client-side validation slipped through. */
  fieldErrors?: Record<string, string>;
}

const INITIAL: SaveProductState = { error: null, warning: null };

/**
 * Transform validated form values into a ProductInput that matches the DB
 * row shape. The form uses [{key,value}] for specs; the DB stores a record.
 */
function toProductInput(v: ProductFormValues): ProductInput {
  return {
    category_id: v.category_id,
    name: v.name.trim(),
    brand: v.brand?.trim() || null,
    model: v.model?.trim() || null,
    specs: Object.fromEntries(v.specs.map((s) => [s.key.trim(), s.value.trim()])),
    description: v.description?.trim() || null,
    price_min: v.price_min,
    price_max: v.price_max,
    quantity: v.quantity,
    condition: v.condition,
    is_featured: v.is_featured,
    is_active: v.is_active,
    embedding_text: null, // The service overwrites this implicitly via the vector upsert
  };
}

export async function saveProductAction(
  _prev: SaveProductState,
  formData: FormData,
): Promise<SaveProductState> {
  // formData carries values as strings; client-side already validated, but we
  // re-validate server-side with the SAME schema — never trust the client.
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = ProductFormSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      fieldErrors[key] = issue.message;
    }
    return { ...INITIAL, error: "Please fix the errors below", fieldErrors };
  }

  const id = (formData.get("id") as string | null) || undefined;
  const input = toProductInput(parsed.data);

  try {
    const result = await container.productService.saveProduct(input, id);
    revalidatePath("/admin/products");
    revalidatePath("/admin", "layout");
    revalidatePath(`/admin/products/${result.product.id}/edit`);

    if (!result.embedded) {
      // Persisted but search indexing failed — redirect with a warning sticky
      // via a URL param the destination can show.
      redirect(`/admin/products?embed_failed=${result.product.id}`);
    }
    redirect("/admin/products?saved=1");
  } catch (err) {
    // redirect() throws — propagate it. Don't swallow it as an error.
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    logger.error("[saveProductAction] failed", { err });
    return { ...INITIAL, error: err instanceof Error ? err.message : "Save failed" };
  }
}

const BulkStockSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "Pick at least one product"),
  inStock: z.boolean(),
});

export interface BulkStockState {
  error: string | null;
  message: string | null;
}

export async function bulkStockAction(
  _prev: BulkStockState,
  formData: FormData,
): Promise<BulkStockState> {
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = BulkStockSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input", message: null };
  }

  try {
    const updated = await container.productRepository.bulkToggleStock(
      parsed.data.ids,
      parsed.data.inStock,
    );
    revalidatePath("/admin/products");
    revalidatePath("/admin", "layout");
    return {
      error: null,
      message: `${updated} ${updated === 1 ? "product" : "products"} marked ${
        parsed.data.inStock ? "in stock" : "out of stock"
      }.`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    logger.error("[bulkStockAction] failed", { err });
    return { error: err instanceof Error ? err.message : "Bulk update failed", message: null };
  }
}
