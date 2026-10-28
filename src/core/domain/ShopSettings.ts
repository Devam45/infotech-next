/**
 * ShopSettings domain schema — validates owner edits from /admin/settings
 * and rows read back from the database.
 */

import { z } from "zod";
import type {
  ShopSettings as ShopSettingsPortType,
  ShopSettingsInput as ShopSettingsInputPortType,
} from "@/ports/types";

const TimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24h HH:MM");

export const OpeningWindowSchema = z.object({ open: TimeSchema, close: TimeSchema });

export const WeeklyHoursSchema = z.object({
  mon: z.array(OpeningWindowSchema),
  tue: z.array(OpeningWindowSchema),
  wed: z.array(OpeningWindowSchema),
  thu: z.array(OpeningWindowSchema),
  fri: z.array(OpeningWindowSchema),
  sat: z.array(OpeningWindowSchema),
  sun: z.array(OpeningWindowSchema),
});

const isValidTimeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const ShopSettingsInputSchema = z.object({
  shop_name: z.string().trim().min(2).max(120),
  short_name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(120),
  quality_policy: z.string().trim().max(500),
  owner_name: z.string().trim().min(2).max(80),
  founded_year: z.number().int().min(1900).max(2100),
  phone_mobile: z.string().regex(/^\+\d{10,15}$/, "Use international format, e.g. +919820261344"),
  phone_landline: z.string().trim().max(30).nullable(),
  email: z.string().trim().email().nullable(),
  address_street: z.string().trim().min(3).max(200),
  address_locality: z.string().trim().min(2).max(80),
  address_region: z.string().trim().min(2).max(80),
  postal_code: z.string().trim().min(3).max(12),
  country: z.string().trim().length(2),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  service_area: z.string().trim().max(120),
  time_zone: z.string().refine(isValidTimeZone, "Unknown time zone"),
  brand_partners: z.array(z.string().trim().min(1).max(40)).max(30),
  instagram_url: z.string().trim().url().nullable(),
  facebook_url: z.string().trim().url().nullable(),
  /** Owner's kill switch for the public AI assistant (migration 0008). */
  assistant_enabled: z.boolean().default(true),
  weekly_hours: WeeklyHoursSchema,
});

export const ShopSettingsSchema = ShopSettingsInputSchema.extend({
  updated_at: z.string(),
});

export type ShopSettings = z.infer<typeof ShopSettingsSchema>;
export type ShopSettingsInput = z.infer<typeof ShopSettingsInputSchema>;

const _typeCheck = {} as ShopSettings satisfies ShopSettingsPortType;
const _inputCheck = {} as ShopSettingsInput satisfies ShopSettingsInputPortType;
