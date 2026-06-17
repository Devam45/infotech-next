/**
 * Unit tests for KnowledgeIngestionService.
 *
 * Strategy: inline fakes built with vi.fn() and Partial<IPort> casts
 * (matching the convention from ProductService.test.ts). The
 * filesystem dependency is injected through the constructor — tests
 * pass a plain function that returns whatever content the test wants.
 * No vi.mock of fs needed.
 *
 * Coverage focuses on:
 *  - Each of the four primary paths (create / update / unchanged / force)
 *  - The self-healing guarantee: when embedding fails, the doc's
 *    content_hash is NEVER finalized — proven by asserting
 *    docs.update was not called with a hash
 *  - Defensive checks (mismatched vector count throws)
 *  - Edge case (empty body)
 *  - Error propagation from upstream collaborators (parser failure)
 */

import { describe, it, expect, vi } from "vitest";
import { KnowledgeIngestionService, type ReadFileFn } from "./KnowledgeIngestionService";
import type { IKnowledgeDocRepository, IKnowledgeChunkRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { KnowledgeDoc } from "@/ports/types";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

const SAMPLE_MARKDOWN = `---
title: Sample Doc
category: buying-guide
language: en
---

First paragraph of body content.

Second paragraph with more detail.`;

function makeDoc(over?: Partial<KnowledgeDoc>): KnowledgeDoc {
  return {
    id: "doc-uuid-1",
    title: "Sample Doc",
    category: "buying-guide",
    language: "en",
    source_path: "en/sample.md",
    content_hash: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

interface Fakes {
  docs: {
    findBySourcePath: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  chunks: {
    deleteByDocId: ReturnType<typeof vi.fn>;
    createBatch: ReturnType<typeof vi.fn>;
  };
  embeddings: {
    embedBatch: ReturnType<typeof vi.fn>;
    getDimensions: ReturnType<typeof vi.fn>;
  };
  readFile: ReturnType<typeof vi.fn>;
}

/**
 * Build a fresh set of fakes for each test. Vitest's vi.fn() tracks
 * calls per instance, so each test gets clean tracking.
 */
function makeFakes(
  opts: {
    existingDoc?: KnowledgeDoc | null;
    fileContent?: string;
    embedBatchImpl?: (texts: string[]) => Promise<number[][]>;
  } = {},
): {
  fakes: Fakes;
  service: KnowledgeIngestionService;
} {
  const existingDoc = opts.existingDoc ?? null;
  const fileContent = opts.fileContent ?? SAMPLE_MARKDOWN;

  const fakes: Fakes = {
    docs: {
      findBySourcePath: vi.fn(async () => existingDoc),
      // Default: returns a doc that mirrors the upsert input.
      create: vi.fn(async (input) =>
        makeDoc({
          id: existingDoc?.id ?? "doc-uuid-new",
          title: input.title,
          category: input.category,
          language: input.language,
          source_path: input.source_path,
          content_hash: input.content_hash,
        }),
      ),
      update: vi.fn(async (id, patch) =>
        makeDoc({
          id,
          ...patch,
        }),
      ),
    },
    chunks: {
      deleteByDocId: vi.fn(async () => 0),
      createBatch: vi.fn(async (chunks) => chunks),
    },
    embeddings: {
      embedBatch:
        opts.embedBatchImpl !== undefined
          ? vi.fn(opts.embedBatchImpl)
          : vi.fn(async (texts: string[]) =>
              // Default: return one fake 768-dim vector per text.
              texts.map((_, i) => Array(768).fill(i / 100)),
            ),
      getDimensions: vi.fn(() => 768),
    },
    readFile: vi.fn(async () => fileContent),
  };

  const readFile: ReadFileFn = fakes.readFile as unknown as ReadFileFn;

  const service = new KnowledgeIngestionService(
    fakes.docs as unknown as IKnowledgeDocRepository,
    fakes.chunks as unknown as IKnowledgeChunkRepository,
    fakes.embeddings as unknown as IEmbeddingProvider,
    readFile,
  );

  return { fakes, service };
}

// ---------------------------------------------------------------------------
// Happy path: new doc
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — create path", () => {
  it("creates a new doc and inserts chunks when source_path is unknown", async () => {
    const { fakes, service } = makeFakes({ existingDoc: null });

    const result = await service.ingestFile("/abs/path/sample.md", {
      sourcePath: "en/sample.md",
    });

    expect(result.kind).toBe("created");
    if (result.kind !== "created") throw new Error("type narrow");
    expect(result.sourcePath).toBe("en/sample.md");
    expect(result.chunkCount).toBeGreaterThanOrEqual(1);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);

    // Phase 1: doc upsert happened with frontmatter values and null hash
    expect(fakes.docs.create).toHaveBeenCalledOnce();
    expect(fakes.docs.create).toHaveBeenCalledWith({
      title: "Sample Doc",
      category: "buying-guide",
      language: "en",
      source_path: "en/sample.md",
      content_hash: null, // deferred — set in Phase 3
    });

    // Phase 2: no delete (this is a new doc), embed called, chunks inserted
    expect(fakes.chunks.deleteByDocId).not.toHaveBeenCalled();
    expect(fakes.embeddings.embedBatch).toHaveBeenCalledOnce();
    expect(fakes.chunks.createBatch).toHaveBeenCalledOnce();

    // Phase 3: hash finalized
    expect(fakes.docs.update).toHaveBeenCalledOnce();
    const [, patch] = fakes.docs.update.mock.calls[0];
    expect(patch.content_hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

// ---------------------------------------------------------------------------
// Skip path: unchanged content
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — unchanged-skip path", () => {
  it("returns 'unchanged' and writes nothing when hashes match", async () => {
    // Capture the hash that the service computes for SAMPLE_MARKDOWN's body
    // by running a probe ingestion and intercepting the final update call.
    let capturedHash = "";
    const probeService = makeFakes({ existingDoc: null });
    probeService.fakes.docs.update.mockImplementationOnce(
      async (_id: string, patch: { content_hash?: string }) => {
        if (patch.content_hash) capturedHash = patch.content_hash;
        return makeDoc({ id: _id, ...patch });
      },
    );
    await probeService.service.ingestFile("/abs/sample.md", {
      sourcePath: "en/sample.md",
    });
    expect(capturedHash).toMatch(/^[0-9a-f]{64}$/);

    // Now the real test: existing doc with that hash should be skipped.
    const { fakes, service } = makeFakes({
      existingDoc: makeDoc({ content_hash: capturedHash }),
    });

    const result = await service.ingestFile("/abs/sample.md", {
      sourcePath: "en/sample.md",
    });

    expect(result.kind).toBe("unchanged");
    expect(fakes.docs.create).not.toHaveBeenCalled();
    expect(fakes.chunks.deleteByDocId).not.toHaveBeenCalled();
    expect(fakes.embeddings.embedBatch).not.toHaveBeenCalled();
    expect(fakes.chunks.createBatch).not.toHaveBeenCalled();
    expect(fakes.docs.update).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Update path: hash mismatch
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — update path", () => {
  it("deletes old chunks and re-embeds when hashes differ", async () => {
    const { fakes, service } = makeFakes({
      existingDoc: makeDoc({
        id: "existing-doc-id",
        content_hash: "0000000000000000000000000000000000000000000000000000000000000000",
      }),
    });

    const result = await service.ingestFile("/abs/sample.md", {
      sourcePath: "en/sample.md",
    });

    expect(result.kind).toBe("updated");
    if (result.kind !== "updated") throw new Error("type narrow");
    expect(result.docId).toBe("existing-doc-id");

    // Phase 1: upsert with OLD hash preserved (not new hash yet)
    const [createArg] = fakes.docs.create.mock.calls[0];
    expect(createArg.content_hash).toBe(
      "0000000000000000000000000000000000000000000000000000000000000000",
    );

    // Phase 2: old chunks deleted, new chunks inserted
    expect(fakes.chunks.deleteByDocId).toHaveBeenCalledWith("existing-doc-id");
    expect(fakes.chunks.createBatch).toHaveBeenCalledOnce();

    // Phase 3: new hash finalized
    const [, updatePatch] = fakes.docs.update.mock.calls[0];
    expect(updatePatch.content_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(updatePatch.content_hash).not.toBe(
      "0000000000000000000000000000000000000000000000000000000000000000",
    );
  });
});

// ---------------------------------------------------------------------------
// Force path: bypass hash check
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — force path", () => {
  it("re-processes even when hash matches if force is true", async () => {
    // Grab the canonical hash via a probe run
    let capturedHash = "";
    const probeService = makeFakes({ existingDoc: null });
    probeService.fakes.docs.update.mockImplementationOnce(
      async (_id: string, patch: { content_hash?: string }) => {
        if (patch.content_hash) capturedHash = patch.content_hash;
        return makeDoc({ id: _id, ...patch });
      },
    );
    await probeService.service.ingestFile("/abs/sample.md", {
      sourcePath: "en/sample.md",
    });

    const { fakes, service } = makeFakes({
      existingDoc: makeDoc({ content_hash: capturedHash }),
    });

    const result = await service.ingestFile("/abs/sample.md", {
      sourcePath: "en/sample.md",
      force: true,
    });

    expect(result.kind).toBe("updated");
    expect(fakes.chunks.createBatch).toHaveBeenCalledOnce();
    expect(fakes.embeddings.embedBatch).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// Self-healing: embedding failure leaves hash unchanged
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — self-healing on embedding failure", () => {
  it("does NOT update content_hash when embedding fails mid-flight", async () => {
    const { fakes, service } = makeFakes({
      existingDoc: null,
      embedBatchImpl: async () => {
        throw new Error("Gemini API rate limit");
      },
    });

    await expect(
      service.ingestFile("/abs/sample.md", { sourcePath: "en/sample.md" }),
    ).rejects.toThrow(/rate limit/);

    // Critical assertion: the hash-finalizing update was NEVER called.
    // This proves the self-healing claim — on next run, the doc will
    // still have its old/null hash and will be re-processed.
    expect(fakes.docs.update).not.toHaveBeenCalled();

    // The doc upsert DID happen (Phase 1 ran), but with null hash.
    expect(fakes.docs.create).toHaveBeenCalledOnce();
    const [createArg] = fakes.docs.create.mock.calls[0];
    expect(createArg.content_hash).toBe(null);
  });

  it("does NOT update content_hash when chunk insertion fails", async () => {
    const { fakes, service } = makeFakes({ existingDoc: null });
    fakes.chunks.createBatch.mockRejectedValueOnce(new Error("DB constraint violation"));

    await expect(
      service.ingestFile("/abs/sample.md", { sourcePath: "en/sample.md" }),
    ).rejects.toThrow(/constraint/);

    expect(fakes.docs.update).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Defensive: embedding returns wrong count
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — defensive checks", () => {
  it("throws and inserts nothing when embedding adapter returns wrong vector count", async () => {
    const { fakes, service } = makeFakes({
      existingDoc: null,
      embedBatchImpl: async (texts: string[]) =>
        // Return one fewer than expected — simulates adapter bug
        texts.slice(0, -1).map(() => Array(768).fill(0.1)),
    });

    await expect(
      service.ingestFile("/abs/sample.md", { sourcePath: "en/sample.md" }),
    ).rejects.toThrow(/Refusing to insert mismatched data/);

    expect(fakes.chunks.createBatch).not.toHaveBeenCalled();
    expect(fakes.docs.update).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Chunk wiring: indices, embeddings, and shape are correct
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — chunk wiring", () => {
  it("assigns chunk_index starting at 0 and increasing, with matching embeddings", async () => {
    const { fakes, service } = makeFakes({
      existingDoc: null,
      // Return vectors where each one's first element matches its index.
      // Lets us verify chunk_index N got vector N.
      embedBatchImpl: async (texts: string[]) => texts.map((_, i) => [i, ...Array(767).fill(0)]),
    });

    await service.ingestFile("/abs/sample.md", { sourcePath: "en/sample.md" });

    const [chunkInputs] = fakes.chunks.createBatch.mock.calls[0];
    for (let i = 0; i < chunkInputs.length; i++) {
      expect(chunkInputs[i].chunk_index).toBe(i);
      expect(chunkInputs[i].embedding?.[0]).toBe(i);
      expect(chunkInputs[i].doc_id).toBe("doc-uuid-new");
      expect(chunkInputs[i].token_count).toBeGreaterThan(0);
      expect(chunkInputs[i].content.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Edge case: empty body
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — empty body", () => {
  it("handles a doc with frontmatter but no body content", async () => {
    const emptyBodyContent = `---
title: Empty
category: test
language: en
---
`;
    const { fakes, service } = makeFakes({
      existingDoc: null,
      fileContent: emptyBodyContent,
    });

    const result = await service.ingestFile("/abs/empty.md", {
      sourcePath: "en/empty.md",
    });

    expect(result.kind).toBe("created");
    if (result.kind !== "created") throw new Error("type narrow");
    expect(result.chunkCount).toBe(0);

    // Doc was upserted, no chunks inserted, hash still finalized.
    expect(fakes.docs.create).toHaveBeenCalledOnce();
    expect(fakes.embeddings.embedBatch).not.toHaveBeenCalled();
    expect(fakes.chunks.createBatch).not.toHaveBeenCalled();
    expect(fakes.docs.update).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// Error propagation: parser failure aborts cleanly
// ---------------------------------------------------------------------------

describe("KnowledgeIngestionService — parser failure", () => {
  it("propagates parser errors without touching the DB", async () => {
    const { fakes, service } = makeFakes({
      existingDoc: null,
      fileContent: "no frontmatter here, just a body",
    });

    await expect(service.ingestFile("/abs/bad.md", { sourcePath: "en/bad.md" })).rejects.toThrow(
      /Missing YAML frontmatter/,
    );

    // The DB was never touched.
    expect(fakes.docs.findBySourcePath).not.toHaveBeenCalled();
    expect(fakes.docs.create).not.toHaveBeenCalled();
    expect(fakes.docs.update).not.toHaveBeenCalled();
    expect(fakes.chunks.deleteByDocId).not.toHaveBeenCalled();
    expect(fakes.chunks.createBatch).not.toHaveBeenCalled();
    expect(fakes.embeddings.embedBatch).not.toHaveBeenCalled();
  });
});
