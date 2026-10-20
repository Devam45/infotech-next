/**
 * Zod schema for ProductInput — used by both the form (client-side validation
 * via zodResolver) and the server action (defense-in-depth, always re-validates
 * before the service call). Same schema, same rules, no drift.
 *
 * Design note: input type == output type. We avoid preprocess() and .default()
 * because they make the schema's input type differ from its output, which
 * react-hook-form's typed generic can't reconcile cleanly. Empty-string -> null
 * coercion for number inputs happens at the form layer via setValueAs.
 */

import { z } from "zod";

// Validation messages are error codes; the admin UI maps them to the
// visitor's language (admin.productForm.errors).

/** A single spec row in the dynamic key-value list. */
export const SpecRowSchema = z.object({
  key: z.string().min(1, "spec_key_required"),
  value: z.string().min(1, "spec_value_required"),
});

export const ProductFormSchema = z
  .object({
    name: z.string().min(2, "name_required").max(200),
    brand: z.string().max(100).optional().or(z.literal("")),
    model: z.string().max(100).optional().or(z.literal("")),
    category_id: z.string().uuid("category_required").nullable(),
    condition: z.enum(["new", "refurbished"]),
    price_min: z.number().int().nonnegative().nullable(),
    price_max: z.number().int().nonnegative().nullable(),
    quantity: z.number().int().nonnegative(),
    description: z.string().max(2000).optional().or(z.literal("")),
    is_active: z.boolean(),
    is_featured: z.boolean(),
    specs: z.array(SpecRowSchema),
  })
  .refine((d) => d.price_min === null || d.price_max === null || d.price_min <= d.price_max, {
    message: "price_order",
    path: ["price_min"],
  });

export type ProductFormValues = z.infer<typeof ProductFormSchema>;
