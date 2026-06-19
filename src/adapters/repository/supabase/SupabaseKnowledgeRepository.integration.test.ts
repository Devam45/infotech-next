/**
 * Integration tests for the knowledge-base repositories.
 * Hits the REAL Supabase database — requires .env.local.
 *
 * Covers the idempotent-upsert acceptance criterion and atomic batch insert.
 */

import { describe, it, expect, afterAll } from "vitest";
import {
  SupabaseKnowledgeDocRepository,
  SupabaseKnowledgeChunkRepository,
} from "./SupabaseKnowledgeRepository";
import type { KnowledgeDocInput, KnowledgeChunkInput } from "@/ports/types";

const docs = new SupabaseKnowledgeDocRepository();
const chunks = new SupabaseKnowledgeChunkRepository();
const createdDocIds: string[] = [];

function sampleDoc(overrides?: Partial<KnowledgeDocInput>): KnowledgeDocInput {
  return {
    title: "Return Policy",
    category: "policy",
    language: "en",
    source_path: `en/policies/return-${Date.now()}-${Math.random().toString(36).slice(2)}.md`,
    // Pre-migration shape; null lets the script treat re-ingestion as
    // "mismatch, re-embed" — safe default for tests that don't care
    // about hash-based skip behaviour.
    content_hash: null,
    ...overrides,
  };
}

afterAll(async () => {
  // Deleting a doc cascades to its chunks (on delete cascade).
  for (const id of createdDocIds) {
    await docs.delete(id);
  }
});

describe("KnowledgeDoc repository (integration)", () => {
  it("create() inserts a doc", async () => {
    const doc = await docs.create(sampleDoc());
    createdDocIds.push(doc.id);
    expect(doc.id).toBeTruthy();
    expect(doc.category).toBe("policy");
  });

  it("findBySourcePath() returns the doc", async () => {
    const input = sampleDoc();
    const created = await docs.create(input);
    createdDocIds.push(created.id);
    const found = await docs.findBySourcePath(input.source_path);
    expect(found?.id).toBe(created.id);
  });

  // THE ACCEPTANCE CRITERION — idempotent upsert
  it("create() is idempotent on source_path (re-ingest updates, no duplicate)", async () => {
    const path = `en/policies/idem-${Date.now()}.md`;
    const first = await docs.create(sampleDoc({ source_path: path, title: "V1" }));
    createdDocIds.push(first.id);

    // Re-ingest the same path with a new title
    const second = await docs.create(sampleDoc({ source_path: path, title: "V2" }));

    // Same row (same id), updated title — NOT a duplicate
    expect(second.id).toBe(first.id);
    expect(second.title).toBe("V2");

    // Confirm only one row exists for that path
    const found = await docs.findBySourcePath(path);
    expect(found?.id).toBe(first.id);
    expect(found?.title).toBe("V2");
  });

  it("findAll() includes created docs", async () => {
    const created = await docs.create(sampleDoc());
    createdDocIds.push(created.id);
    const all = await docs.findAll();
    expect(all.some((d) => d.id === created.id)).toBe(true);
  });

  it("update() throws NotFoundError for a missing doc", async () => {
    await expect(
      docs.update("00000000-0000-0000-0000-000000000000", { title: "x" }),
    ).rejects.toThrow();
  });
});

describe("KnowledgeChunk repository (integration)", () => {
  function sampleChunks(docId: string, n: number): KnowledgeChunkInput[] {
    return Array.from({ length: n }, (_, i) => ({
      doc_id: docId,
      chunk_index: i,
      content: `Chunk number ${i} content.`,
      token_count: 10 + i,
    }));
  }

  it("createBatch() inserts all chunks atomically", async () => {
    const doc = await docs.create(sampleDoc());
    createdDocIds.push(doc.id);

    const inserted = await chunks.createBatch(sampleChunks(doc.id, 5));
    expect(inserted.length).toBe(5);
    expect(inserted.every((c) => c.doc_id === doc.id)).toBe(true);
  });

  it("createBatch() with empty array returns []", async () => {
    const result = await chunks.createBatch([]);
    expect(result).toEqual([]);
  });

  it("findByDocId() returns chunks ordered by chunk_index", async () => {
    const doc = await docs.create(sampleDoc());
    createdDocIds.push(doc.id);
    await chunks.createBatch(sampleChunks(doc.id, 4));

    const found = await chunks.findByDocId(doc.id);
    expect(found.length).toBe(4);
    expect(found.map((c) => c.chunk_index)).toEqual([0, 1, 2, 3]);
  });

  it("deleteByDocId() removes all chunks and returns the count", async () => {
    const doc = await docs.create(sampleDoc());
    createdDocIds.push(doc.id);
    await chunks.createBatch(sampleChunks(doc.id, 3));

    const deleted = await chunks.deleteByDocId(doc.id);
    expect(deleted).toBe(3);

    const remaining = await chunks.findByDocId(doc.id);
    expect(remaining.length).toBe(0);
  });
});
