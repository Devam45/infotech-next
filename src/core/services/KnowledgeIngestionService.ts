/**
 * KnowledgeIngestionService — orchestrates a single markdown file into
 * (knowledge_docs row, knowledge_chunks rows with embeddings).
 *
 * Why a service:
 *  Ingestion has multiple steps across multiple ports (filesystem read,
 *  parsing, hashing, repository writes, embedding API). Any partial state
 *  is incoherent: a doc row without chunks is unretrievable, chunks
 *  without embeddings are silently filtered from search. The service
 *  enforces ordering and a self-healing invariant so that mid-flight
 *  failures don't poison the DB.
 *
 * The self-healing design (important):
 *  `content_hash` on the doc row is only written AFTER chunks have been
 *  successfully embedded and inserted. If anything fails between
 *  upserting the doc and finalizing the hash, the row retains its OLD
 *  hash (or null for new docs). On the next run, the hash check sees a
 *  mismatch and re-processes the doc. No manual intervention needed,
 *  ever — re-running the ingestion script is always safe.
 *
 * The single-file API:
 *  This service processes ONE file per call. The CLI loops over the KB
 *  folder; the service stays focused. Per-file isolation makes retries
 *  trivial and keeps progress reporting clean.
 *
 * Logging strategy:
 *  All step-by-step messages are logged at debug level. High-level
 *  summaries are at info. The CLI controls verbosity by setting the
 *  logger level (--verbose flips it from "info" to "debug"). The
 *  service has no opinion about whether messages appear; it just
 *  emits them consistently.
 */

import { createHash } from "node:crypto";
import { readFile as nodeReadFile } from "node:fs/promises";
import type { IKnowledgeDocRepository, IKnowledgeChunkRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { KnowledgeChunkInput } from "@/ports/types";
import { logger } from "@/lib/logger";
import { parseMarkdown } from "@/lib/markdown-parser";
import { chunkText, estimateTokens, type ChunkOptions } from "@/lib/chunker";

// ============================================================================
// PUBLIC TYPES
// ============================================================================

/**
 * Filesystem read function. Injected so tests don't have to mock the
 * `node:fs/promises` module. Production uses Node's readFile via the
 * default; tests provide an in-memory implementation that returns
 * canned content.
 */
export type ReadFileFn = (path: string) => Promise<string>;

const defaultReadFile: ReadFileFn = (path) => nodeReadFile(path, "utf8");

export interface IngestFileOptions {
  /**
   * Canonical relative path stored in the DB and used for idempotency
   * lookups. Must be stable across runs — e.g. "en/specs-ram.md", NOT
   * the absolute filesystem path. The CLI computes this from the file's
   * location relative to the knowledge-base root.
   */
  sourcePath: string;

  /**
   * If true, bypass the hash check and always re-chunk + re-embed.
   * Useful when the embedding provider or chunking algorithm has
   * changed and you want to regenerate everything.
   */
  force?: boolean;

  /**
   * Override default chunker behaviour (chunk size, overlap, etc.).
   * Passed straight through to chunkText. Useful for eval experiments.
   */
  chunkOptions?: ChunkOptions;
}

/**
 * Discriminated result describing what happened to a single file.
 * The CLI matches on `kind` to print the right outcome line.
 */
export type IngestResult =
  | {
      kind: "created";
      sourcePath: string;
      docId: string;
      chunkCount: number;
      durationMs: number;
    }
  | {
      kind: "updated";
      sourcePath: string;
      docId: string;
      chunkCount: number;
      durationMs: number;
    }
  | {
      kind: "unchanged";
      sourcePath: string;
      docId: string;
    };

// ============================================================================
// SERVICE
// ============================================================================

export class KnowledgeIngestionService {
  constructor(
    private readonly docs: IKnowledgeDocRepository,
    private readonly chunks: IKnowledgeChunkRepository,
    private readonly embeddings: IEmbeddingProvider,
    /**
     * Filesystem read. Defaults to Node's readFile in UTF-8. Tests pass
     * an in-memory function to avoid mocking the fs module.
     */
    private readonly readFile: ReadFileFn = defaultReadFile,
  ) {}

  /**
   * Ingest a single markdown file end-to-end.
   *
   * @param absolutePath - Filesystem path; only used to read the file.
   * @param options - Includes the canonical sourcePath stored in DB.
   * @returns Result describing whether the doc was created, updated, or skipped.
   * @throws Propagates errors from any step; the CLI decides whether to
   *         abort or continue with remaining files.
   */
  async ingestFile(absolutePath: string, options: IngestFileOptions): Promise<IngestResult> {
    const start = Date.now();
    const { sourcePath, force = false } = options;

    logger.debug("reading file", { sourcePath, absolutePath });
    const raw = await this.readFile(absolutePath);

    logger.debug("parsing frontmatter and body", { sourcePath });
    const { frontmatter, body } = parseMarkdown(raw, sourcePath);

    const contentHash = sha256(body);

    logger.debug("looking up existing doc", { sourcePath });
    const existing = await this.docs.findBySourcePath(sourcePath);

    // Skip path: content unchanged and not forcing.
    if (existing && existing.content_hash === contentHash && !force) {
      logger.debug("hash matches, skipping", { sourcePath, hash: contentHash.slice(0, 8) });
      return { kind: "unchanged", sourcePath, docId: existing.id };
    }

    const isCreate = existing === null;

    // ----- PHASE 1: upsert doc, hash deferred -----
    //
    // We upsert the metadata (title/category/language) NOW but keep the
    // existing content_hash unchanged (or null for new docs). If
    // anything below this point fails, the next run will see a hash
    // mismatch and retry the whole flow. Self-healing.
    logger.debug("upserting doc row (hash deferred)", { sourcePath });
    const doc = await this.docs.create({
      title: frontmatter.title,
      category: frontmatter.category,
      language: frontmatter.language,
      source_path: sourcePath,
      content_hash: existing?.content_hash ?? null,
    });

    // ----- PHASE 2: replace chunks -----
    //
    // Delete old chunks first (if any), then chunk + embed + insert new.
    // There's a brief window between delete and insert where the doc has
    // no chunks. We accept this because re-running fixes it; the
    // alternative (transactional swap) isn't supported by the Supabase
    // client without raw SQL, and the failure mode is recoverable.
    if (existing) {
      logger.debug("deleting old chunks", { docId: doc.id });
      await this.chunks.deleteByDocId(doc.id);
    }

    logger.debug("chunking body", { sourcePath, bodyLength: body.length });
    const chunkStrings = chunkText(body, options.chunkOptions);

    // Edge case: frontmatter present, body empty. The doc row should
    // still exist (already upserted) but there's nothing to embed.
    // Mark the hash and return success — re-runs will see "unchanged"
    // and skip cleanly.
    if (chunkStrings.length === 0) {
      logger.warn("doc has no chunkable content; marking hash and returning", {
        sourcePath,
      });
      await this.docs.update(doc.id, { content_hash: contentHash });
      const durationMs = Date.now() - start;
      return isCreate
        ? { kind: "created", sourcePath, docId: doc.id, chunkCount: 0, durationMs }
        : { kind: "updated", sourcePath, docId: doc.id, chunkCount: 0, durationMs };
    }

    logger.debug("embedding chunks", {
      sourcePath,
      chunkCount: chunkStrings.length,
    });
    const vectors = await this.embeddings.embedBatch(chunkStrings);

    // Defensive: the adapter contract says one vector per text, in
    // order. If that's ever violated we'd silently corrupt data —
    // refuse to insert.
    if (vectors.length !== chunkStrings.length) {
      throw new Error(
        `Embedding provider returned ${vectors.length} vectors for ${chunkStrings.length} ` +
          `chunks in ${sourcePath}. Refusing to insert mismatched data.`,
      );
    }

    const chunkInputs: KnowledgeChunkInput[] = chunkStrings.map((content, idx) => ({
      doc_id: doc.id,
      chunk_index: idx,
      content,
      token_count: estimateTokens(content),
      embedding: vectors[idx],
    }));

    // Defensive: KnowledgeChunkInput.embedding is optional at the type
    // level (DB column is nullable) but ingestion always provides one.
    // If we ever ship chunks without embeddings, they're invisible to
    // retrieval and the doc is effectively broken. Fail loudly here.
    for (const c of chunkInputs) {
      if (!c.embedding) {
        throw new Error(
          `Chunk ${c.chunk_index} for ${sourcePath} has no embedding. ` +
            `This should never happen — refusing to insert.`,
        );
      }
    }

    logger.debug("inserting new chunks", {
      sourcePath,
      count: chunkInputs.length,
    });
    await this.chunks.createBatch(chunkInputs);

    // ----- PHASE 3: finalize content_hash -----
    //
    // Only NOW do we write the new hash, signalling "fully embedded and
    // stored". Before this point, any failure leaves the doc with the
    // old (or null) hash so the next run reprocesses.
    logger.debug("finalizing content_hash", { sourcePath });
    await this.docs.update(doc.id, { content_hash: contentHash });

    const durationMs = Date.now() - start;
    logger.info(isCreate ? "ingested new doc" : "ingested updated doc", {
      sourcePath,
      chunkCount: chunkInputs.length,
      durationMs,
    });

    return isCreate
      ? {
          kind: "created",
          sourcePath,
          docId: doc.id,
          chunkCount: chunkInputs.length,
          durationMs,
        }
      : {
          kind: "updated",
          sourcePath,
          docId: doc.id,
          chunkCount: chunkInputs.length,
          durationMs,
        };
  }
}

// ============================================================================
// INTERNAL
// ============================================================================

/**
 * SHA-256 hex digest of a string, computed from UTF-8 bytes.
 * Deterministic across operating systems and Node versions; produces
 * exactly 64 lowercase hex characters which matches our content_hash
 * column's validation regex.
 */
function sha256(s: string): string {
  return createHash("sha256").update(s, "utf8").digest("hex");
}
