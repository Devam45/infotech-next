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
  // SHA-256 hex digest of the body. Nullable because pre-migration rows
  // may not have a hash yet. See migration 0003.
  content_hash: z
    .string()
    .length(64)
    .regex(/^[0-9a-f]+$/)
    .nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const KnowledgeDocInputSchema = z.object({
  title: z.string().min(1).max(200),
  category: z.string().min(1).max(50),
  language: LanguageSchema.default("en"),
  source_path: z.string().min(1).max(300),
  // Required at the type level (Omit preserves it from KnowledgeDoc) but
  // can be explicitly null. The ingestion script always provides a real
  // 64-char hex digest; null is permitted for callers that haven't
  // computed a hash yet (e.g. tests).
  content_hash: z
    .string()
    .length(64)
    .regex(/^[0-9a-f]+$/)
    .nullable(),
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
  // Optional at the type level (the DB column is nullable too) but the
  // ingestion service enforces presence at runtime. Length is not
  // validated here — pgvector enforces vector(768) at insert time, so
  // dimension mismatches surface as a clear Postgres error rather than
  // a silent corruption.
  embedding: z.array(z.number()).optional(),
});

export type KnowledgeChunk = z.infer<typeof KnowledgeChunkSchema>;
export type KnowledgeChunkInput = z.infer<typeof KnowledgeChunkInputSchema>;

const _docCheck = {} as KnowledgeDoc satisfies KnowledgeDocPortType;
const _docInputCheck = {} as KnowledgeDocInput satisfies KnowledgeDocInputPortType;
const _chunkCheck = {} as KnowledgeChunk satisfies KnowledgeChunkPortType;
const _chunkInputCheck = {} as KnowledgeChunkInput satisfies KnowledgeChunkInputPortType;
