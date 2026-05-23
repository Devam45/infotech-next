/**
 * Product image domain schema and validation.
 * Path-based image record; actual files live in Supabase Storage
 * bucket "product-images". One product has many images; at most one primary.
 */

import { z } from "zod";
import type {
  ProductImage as ProductImagePortType,
  ProductImageInput as ProductImageInputPortType,
} from "@/ports/types";

export const ProductImageSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  storage_path: z.string().min(1),
  alt_text: z.string().max(300).nullable(),
  is_primary: z.boolean(),
  sort_order: z.number().int().nonnegative(),
  created_at: z.string(),
});

export const ProductImageInputSchema = z.object({
  product_id: z.string().uuid(),
  storage_path: z.string().min(1),
  alt_text: z.string().max(300).nullable().default(null),
  is_primary: z.boolean().default(false),
  sort_order: z.number().int().nonnegative().default(0),
});

export type ProductImage = z.infer<typeof ProductImageSchema>;
export type ProductImageInput = z.infer<typeof ProductImageInputSchema>;

const _typeCheck = {} as ProductImage satisfies ProductImagePortType;
const _inputCheck = {} as ProductImageInput satisfies ProductImageInputPortType;
