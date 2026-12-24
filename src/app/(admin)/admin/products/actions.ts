"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { auditAdmin } from "@/infrastructure/admin-audit";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { logger } from "@/lib/logger";
import { ProductFormSchema, type ProductFormValues } from "@/core/services/product-schema";
import type { ProductInput } from "@/ports/types";
import { z } from "zod";
import { readImageUpload } from "@/lib/image-upload";
import { MAX_PRODUCT_PHOTOS } from "@/ports/IProductPhotoReader";
import { productListUrl } from "./list-url";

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

/** Adds the photos picked while creating a product, in order: the first becomes the main one. */
async function addNewProductPhotos(productId: string, formData: FormData): Promise<boolean> {
  const files = formData.getAll("photo").filter((f) => f instanceof File);
  try {
    for (const file of files.slice(0, MAX_PRODUCT_PHOTOS)) {
      const upload = await readImageUpload(file);
      if ("error" in upload) throw new Error(upload.error);
      await container.productImageService.add({ productId, ...upload });
    }
    return true;
  } catch (err) {
    // The product itself is saved; the edit page asks for the photos again.
    logger.error("[saveProductAction] photo upload failed", { productId, err });
    return false;
  }
}

export async function saveProductAction(
  _prev: SaveProductState,
  formData: FormData,
): Promise<SaveProductState> {
  const owner = await requireOwner();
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
    return { ...INITIAL, error: (await getI18n()).t.admin.actions.invalid, fieldErrors };
  }

  const id = (formData.get("id") as string | null) || undefined;
  const back = formData.get("back") as string | null;
  const input = toProductInput(parsed.data);

  try {
    const before = id ? await container.productRepository.findById(id) : null;
    const result = await container.productService.saveProduct(input, id);
    await auditAdmin(owner, {
      action: id ? "product.update" : "product.create",
      entity_type: "product",
      entity_id: result.product.id,
      before,
      after: input,
    });
    const photosAdded = id ? true : await addNewProductPhotos(result.product.id, formData);
    revalidatePath("/admin/products");
    revalidatePath("/admin", "layout");
    revalidatePath(`/admin/products/${result.product.id}/edit`);

    if (!result.embedded) {
      // Persisted but search indexing failed — redirect with a warning sticky
      // via a URL param the destination can show.
      redirect(productListUrl(back, { embed_failed: result.product.id }));
    }
    // New products go straight to their edit page so photos can be added.
    redirect(
      id
        ? productListUrl(back, { saved: "1" })
        : `/admin/products/${result.product.id}/edit?saved=1${photosAdded ? "" : "&photos=failed"}`,
    );
  } catch (err) {
    // redirect() throws — propagate it. Don't swallow it as an error.
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    logger.error("[saveProductAction] failed", { err });
    return { ...INITIAL, error: (await getI18n()).t.admin.common.failed };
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
  const owner = await requireOwner();
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = BulkStockSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: (await getI18n()).t.admin.actions.invalid, message: null };
  }

  try {
    const updated = await container.productRepository.bulkToggleStock(
      parsed.data.ids,
      parsed.data.inStock,
    );
    await auditAdmin(owner, {
      action: "product.bulk_stock",
      entity_type: "product",
      entity_id: null,
      after: { ids: parsed.data.ids, inStock: parsed.data.inStock, updated },
    });
    revalidatePath("/admin/products");
    revalidatePath("/admin", "layout");
    const { t } = await getI18n();
    return {
      error: null,
      message: interpolate(t.admin.actions.bulkStock, {
        count: updated,
        state: parsed.data.inStock ? t.admin.actions.inStock : t.admin.actions.outOfStock,
      }),
    };
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    logger.error("[bulkStockAction] failed", { err });
    return { error: (await getI18n()).t.admin.common.updateFailed, message: null };
  }
}

const QuantitySchema = z.object({
  id: z.string().uuid(),
  quantity: z.number().int().min(0).max(100_000),
});

/** Sets one product's stock count (the +/- stepper on the product list). */
export async function setQuantityAction(id: string, quantity: number): Promise<{ ok: boolean }> {
  const owner = await requireOwner();
  const parsed = QuantitySchema.safeParse({ id, quantity });
  if (!parsed.success) return { ok: false };
  try {
    const before = await container.productRepository.findById(parsed.data.id);
    await container.productRepository.update(parsed.data.id, { quantity: parsed.data.quantity });
    await auditAdmin(owner, {
      action: "product.quantity",
      entity_type: "product",
      entity_id: parsed.data.id,
      before: before && { quantity: before.quantity },
      after: { quantity: parsed.data.quantity },
    });
    revalidatePath("/admin/products");
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    logger.error("[setQuantityAction] failed", { err });
    return { ok: false };
  }
}
