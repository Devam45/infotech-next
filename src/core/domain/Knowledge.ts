/**
 * Knowledge base domain schemas and validation.
 *
 * Two related entities:
 * - KnowledgeDoc: a source document (one markdown file)
 * - KnowledgeChunk: an embedded, searchable piece of a document
 */

import { z } from "zod";
import type {
  KnowledgeDoc as KnowledgeDocPortType,
  KnowledgeDocInput as KnowledgeDocInputPortType,
  KnowledgeChunk as KnowledgeChunkPortType,
  KnowledgeChunkInput as KnowledgeChunkInputPortType,
} from "@/ports/types";
import { LanguageSchema } from "./Conversation";

// ---------- KnowledgeDoc ----------

export const KnowledgeDocSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  category: z.string().min(1).max(50),
  language: LanguageSchema,
  source_path: z.string().min(1).max(300),
  created_at: z.string(),
  updated_at: z.string(),
});

export const KnowledgeDocInputSchema = z.object({
  title: z.string().min(1).max(200),
  category: z.string().min(1).max(50),
  language: LanguageSchema.default("en"),
  source_path: z.string().min(1).max(300),
});

export type KnowledgeDoc = z.infer<typeof KnowledgeDocSchema>;
export type KnowledgeDocInput = z.infer<typeof KnowledgeDocInputSchema>;

// ---------- KnowledgeChunk ----------

export const KnowledgeChunkSchema = z.object({
  id: z.string().uuid(),
  doc_id: z.string().uuid(),
  chunk_index: z.number().int().nonnegative(),
  content: z.string().min(1),
  token_count: z.number().int().nonnegative(),
  created_at: z.string(),
});

export const KnowledgeChunkInputSchema = z.object({
  doc_id: z.string().uuid(),
  chunk_index: z.number().int().nonnegative(),
  content: z.string().min(1),
  token_count: z.number().int().nonnegative(),
});

export type KnowledgeChunk = z.infer<typeof KnowledgeChunkSchema>;
export type KnowledgeChunkInput = z.infer<typeof KnowledgeChunkInputSchema>;

const _docCheck = {} as KnowledgeDoc satisfies KnowledgeDocPortType;
const _docInputCheck = {} as KnowledgeDocInput satisfies KnowledgeDocInputPortType;
const _chunkCheck = {} as KnowledgeChunk satisfies KnowledgeChunkPortType;
const _chunkInputCheck = {} as KnowledgeChunkInput satisfies KnowledgeChunkInputPortType;
