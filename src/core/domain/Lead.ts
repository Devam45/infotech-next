/**
 * Lead domain schema and validation.
 * A customer's buying intent, captured by the AI agent for the owner to follow up.
 */

import { z } from "zod";
import type {
  Lead as LeadPortType,
  LeadInput as LeadInputPortType,
  LeadStatus as LeadStatusPortType,
} from "@/ports/types";

/** Indian phone number in E.164 format: +91 followed by a 10-digit number starting 6-9. */
export const IndianPhoneSchema = z
  .string()
  .regex(/^\+91[6-9]\d{9}$/, "Must be a valid Indian phone number (+91XXXXXXXXXX)");

export const LeadStatusSchema = z.enum(["new", "contacted", "qualified", "lost", "won"]);

export const LeadSchema = z.object({
  id: z.string().uuid(),
  conversation_id: z.string().uuid().nullable(),
  suggested_product_id: z.string().uuid().nullable(),
  customer_name: z.string().min(2).max(50),
  customer_phone: IndianPhoneSchema,
  intent: z.string().min(1).max(500),
  requirements: z.record(z.string(), z.unknown()),
  notes: z.string().max(2000).nullable(),
  owner_notes: z.string().max(2000).nullable(),
  status: LeadStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
});

export const LeadInputSchema = z.object({
  conversation_id: z.string().uuid().nullable(),
  suggested_product_id: z.string().uuid().nullable(),
  customer_name: z.string().min(2).max(50),
  customer_phone: IndianPhoneSchema,
  intent: z.string().min(1).max(500),
  requirements: z.record(z.string(), z.unknown()).default({}),
  notes: z.string().max(2000).nullable().default(null),
  owner_notes: z.string().max(2000).nullable().default(null),
  status: LeadStatusSchema.default("new"),
});

export type LeadStatus = z.infer<typeof LeadStatusSchema>;
export type Lead = z.infer<typeof LeadSchema>;
export type LeadInput = z.infer<typeof LeadInputSchema>;

const _statusCheck = {} as LeadStatus satisfies LeadStatusPortType;
const _typeCheck = {} as Lead satisfies LeadPortType;
const _inputCheck = {} as LeadInput satisfies LeadInputPortType;
