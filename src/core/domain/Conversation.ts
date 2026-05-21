/**
 * Conversation domain schema and validation.
 * The full message history of a single chat session.
 */

import { z } from "zod";
import type {
  Conversation as ConversationPortType,
  ConversationInput as ConversationInputPortType,
} from "@/ports/types";

export const LanguageSchema = z.enum(["en", "hi", "mr"]);
export type Language = z.infer<typeof LanguageSchema>;

export const ConversationSchema = z.object({
  id: z.string().uuid(),
  session_id: z.string().min(1).max(100),
  messages: z.array(z.unknown()),
  language: LanguageSchema,
  detected_intent: z.string().max(100).nullable(),
  message_count: z.number().int().nonnegative(),
  customer_name: z.string().max(50).nullable(),
  customer_phone: z.string().max(20).nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const ConversationInputSchema = z.object({
  session_id: z.string().min(1).max(100),
  messages: z.array(z.unknown()).default([]),
  language: LanguageSchema.default("en"),
  detected_intent: z.string().max(100).nullable().default(null),
  message_count: z.number().int().nonnegative().default(0),
  customer_name: z.string().max(50).nullable().default(null),
  customer_phone: z.string().max(20).nullable().default(null),
});

export type Conversation = z.infer<typeof ConversationSchema>;
export type ConversationInput = z.infer<typeof ConversationInputSchema>;

const _typeCheck = {} as Conversation satisfies ConversationPortType;
const _inputCheck = {} as ConversationInput satisfies ConversationInputPortType;
