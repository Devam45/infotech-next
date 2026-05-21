/**
 * Product domain schema and validation.
 *
 * The most complex entity — products have specs, price ranges,
 * conditions, and feature flags. This is the heart of the inventory.
 */

import { z } from "zod";
import type {
  Product as ProductPortType,
  ProductInput as ProductInputPortType,
  ProductFilter as ProductFilterPortType,
} from "@/ports/types";

/** Condition of a product: brand new or refurbished. */
export const ProductConditionSchema = z.enum(["new", "refurbished"]);
export type ProductCondition = z.infer<typeof ProductConditionSchema>;

export const ProductSchema = z.object({
  id: z.string().uuid(),
  category_id: z.string().uuid().nullable(),
  name: z.string().min(1, "Product name is required").max(200),
  brand: z.string().max(100).nullable(),
  model: z.string().max(100).nullable(),
  specs: z.record(z.string(), z.unknown()),
  description: z.string().max(5000).nullable(),
  price_min: z.number().int().nonnegative().nullable(),
  price_max: z.number().int().nonnegative().nullable(),
  quantity: z.number().int().nonnegative(),
  condition: ProductConditionSchema,
  is_featured: z.boolean(),
  is_active: z.boolean(),
  embedding_text: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const ProductInputSchema = z
  .object({
    category_id: z.string().uuid().nullable(),
    name: z.string().min(1, "Product name is required").max(200),
    brand: z.string().max(100).nullable(),
    model: z.string().max(100).nullable(),
    specs: z.record(z.string(), z.unknown()).default({}),
    description: z.string().max(5000).nullable(),
    price_min: z.number().int().nonnegative().nullable(),
    price_max: z.number().int().nonnegative().nullable(),
    quantity: z.number().int().nonnegative().default(0),
    condition: ProductConditionSchema.default("new"),
    is_featured: z.boolean().default(false),
    is_active: z.boolean().default(true),
    embedding_text: z.string().nullable().default(null),
  })
  .refine(
    (data) =>
      data.price_min === null || data.price_max === null || data.price_min <= data.price_max,
    {
      message: "price_min must be less than or equal to price_max",
      path: ["price_min"],
    },
  );

export const ProductFilterSchema = z.object({
  category_id: z.string().uuid().optional(),
  brand: z.string().optional(),
  condition: ProductConditionSchema.optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  in_stock: z.boolean().optional(),
  price_min: z.number().int().nonnegative().optional(),
  price_max: z.number().int().nonnegative().optional(),
  limit: z.number().int().positive().max(100).optional(),
  offset: z.number().int().nonnegative().optional(),
});

export type Product = z.infer<typeof ProductSchema>;
export type ProductInput = z.infer<typeof ProductInputSchema>;
export type ProductFilter = z.infer<typeof ProductFilterSchema>;

const _typeCheck = {} as Product satisfies ProductPortType;
const _inputCheck = {} as ProductInput satisfies ProductInputPortType;
const _filterCheck = {} as ProductFilter satisfies ProductFilterPortType;
