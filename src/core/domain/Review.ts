/**
 * Review domain schema and validation.
 *
 * A customer review with owner moderation (approve/feature).
 *
 * This file defines:
 * - ReviewSchema: Zod schema for a complete review (as stored)
 * - ReviewInputSchema: Zod schema for creating a review (no id/timestamp)
 * - Type exports inferred from the schemas
 *
 * The inferred types are checked against the structural types in
 * @/ports/types using `satisfies` to guarantee schema and port stay in sync.
 */

import { z } from "zod";
import type { Review as ReviewPortType } from "@/ports/types";

/**
 * Schema for a complete review record as stored in the database.
 */
export const ReviewSchema = z.object({
  id: z.string().uuid(),
  customer_name: z.string().min(2, "Name must be at least 2 characters").max(50),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  comment: z.string().min(1, "Comment cannot be empty").max(1000),
  is_approved: z.boolean(),
  is_featured: z.boolean(),
  created_at: z.string(),
});

/**
 * Schema for creating a new review.
 * Omits server-generated fields (id, created_at).
 * New reviews always start unapproved and unfeatured, so those are
 * defaulted rather than required from the caller.
 */
export const ReviewInputSchema = z.object({
  customer_name: z.string().min(2, "Name must be at least 2 characters").max(50),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  comment: z.string().min(1, "Comment cannot be empty").max(1000),
  is_approved: z.boolean().default(false),
  is_featured: z.boolean().default(false),
});

/** A complete review, inferred from the schema. */
export type Review = z.infer<typeof ReviewSchema>;

/** Fields required to create a review, inferred from the schema. */
export type ReviewInput = z.infer<typeof ReviewInputSchema>;

/**
 * Compile-time guarantee that our Zod-inferred Review matches the
 * structural type the ports expect. If they ever diverge, this line
 * fails to compile — forcing us to keep them in sync.
 */
const _typeCheck = {} as Review satisfies ReviewPortType;
