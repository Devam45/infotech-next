/**
 * Ticket domain schema and validation.
 * A repair or installation request (laptop, desktop, printer, CCTV).
 */

import { z } from "zod";
import type {
  Ticket as TicketPortType,
  TicketInput as TicketInputPortType,
  TicketStatus as TicketStatusPortType,
  DeviceType as DeviceTypePortType,
} from "@/ports/types";
import { IndianPhoneSchema } from "./Lead";

export const DeviceTypeSchema = z.enum(["laptop", "desktop", "printer", "cctv"]);
export const TicketStatusSchema = z.enum(["new", "in_progress", "completed", "cancelled"]);
export const UrgencySchema = z.enum(["low", "medium", "high"]);

export const TicketSchema = z.object({
  id: z.string().uuid(),
  conversation_id: z.string().uuid().nullable(),
  customer_name: z.string().min(2).max(50),
  customer_phone: IndianPhoneSchema,
  device_type: DeviceTypeSchema,
  brand_model: z.string().max(100).nullable(),
  problem_description: z.string().min(1).max(2000),
  urgency: UrgencySchema,
  estimated_price_min: z.number().int().nonnegative().nullable(),
  estimated_price_max: z.number().int().nonnegative().nullable(),
  preferred_time: z.string().max(100).nullable(),
  is_installation: z.boolean(),
  status: TicketStatusSchema,
  owner_notes: z.string().max(2000).nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const TicketInputSchema = z.object({
  conversation_id: z.string().uuid().nullable(),
  customer_name: z.string().min(2).max(50),
  customer_phone: IndianPhoneSchema,
  device_type: DeviceTypeSchema,
  brand_model: z.string().max(100).nullable().default(null),
  problem_description: z.string().min(1).max(2000),
  urgency: UrgencySchema.default("medium"),
  estimated_price_min: z.number().int().nonnegative().nullable().default(null),
  estimated_price_max: z.number().int().nonnegative().nullable().default(null),
  preferred_time: z.string().max(100).nullable().default(null),
  is_installation: z.boolean().default(false),
  status: TicketStatusSchema.default("new"),
  owner_notes: z.string().max(2000).nullable().default(null),
});

export type DeviceType = z.infer<typeof DeviceTypeSchema>;
export type TicketStatus = z.infer<typeof TicketStatusSchema>;
export type Urgency = z.infer<typeof UrgencySchema>;
export type Ticket = z.infer<typeof TicketSchema>;
export type TicketInput = z.infer<typeof TicketInputSchema>;

const _deviceCheck = {} as DeviceType satisfies DeviceTypePortType;
const _statusCheck = {} as TicketStatus satisfies TicketStatusPortType;
const _typeCheck = {} as Ticket satisfies TicketPortType;
const _inputCheck = {} as TicketInput satisfies TicketInputPortType;
