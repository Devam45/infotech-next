/**
 * Category domain schema and validation.
 * Product categories (laptops, desktops, printers, CCTV, accessories).
 */

import { z } from "zod";
import type { Category as CategoryPortType } from "@/ports/types";

export const CategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(50),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens only"),
  icon: z.string().nullable(),
  sort_order: z.number().int().min(0),
  is_active: z.boolean(),
});

export type Category = z.infer<typeof CategorySchema>;

const _typeCheck = {} as Category satisfies CategoryPortType;
