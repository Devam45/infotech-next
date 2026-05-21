/**
 * Gallery item domain schema and validation.
 * A before/after repair showcase entry.
 */

import { z } from "zod";
import type {
  GalleryItem as GalleryItemPortType,
  GalleryItemInput as GalleryItemInputPortType,
} from "@/ports/types";
import { DeviceTypeSchema } from "./Ticket";

export const GalleryItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(150),
  description: z.string().max(2000).nullable(),
  device_type: DeviceTypeSchema,
  before_image_path: z.string().min(1),
  after_image_path: z.string().min(1),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0),
  created_at: z.string(),
});

export const GalleryItemInputSchema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(2000).nullable().default(null),
  device_type: DeviceTypeSchema,
  before_image_path: z.string().min(1),
  after_image_path: z.string().min(1),
  is_published: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
});

export type GalleryItem = z.infer<typeof GalleryItemSchema>;
export type GalleryItemInput = z.infer<typeof GalleryItemInputSchema>;

const _typeCheck = {} as GalleryItem satisfies GalleryItemPortType;
const _inputCheck = {} as GalleryItemInput satisfies GalleryItemInputPortType;
