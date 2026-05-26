/**
 * Integration tests for GeminiEmbeddingAdapter.
 * Calls the REAL Gemini API — requires GEMINI_API_KEY in .env.local.
 *
 * Proves the acceptance criterion: embeddings are 768-dimensional,
 * matching the pgvector schema.
 */

import { describe, it, expect } from "vitest";
import { GeminiEmbeddingAdapter } from "./GeminiEmbeddingAdapter";

const apiKey = process.env.GEMINI_API_KEY!;
const embedder = new GeminiEmbeddingAdapter(apiKey);

/** Retry on transient (retryable) provider errors. */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if ((err as { retryable?: boolean })?.retryable !== true) throw err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw lastErr;
}

describe("GeminiEmbeddingAdapter (integration)", () => {
  it("getDimensions() returns 768", () => {
    expect(embedder.getDimensions()).toBe(768);
  });

  it("embed() returns a 768-dim vector of numbers", async () => {
    const vec = await withRetry(() => embedder.embed("gaming laptop under 80000"));
    expect(Array.isArray(vec)).toBe(true);
    expect(vec.length).toBe(768);
    expect(vec.every((n) => typeof n === "number")).toBe(true);
  }, 20000);

  it("embed() rejects empty text", async () => {
    await expect(embedder.embed("   ")).rejects.toThrow();
  });

  it("embedBatch() returns one 768-dim vector per input, in order", async () => {
    const texts = ["laptop", "printer", "cctv camera"];
    const vecs = await withRetry(() => embedder.embedBatch(texts));
    expect(vecs.length).toBe(3);
    expect(vecs.every((v) => v.length === 768)).toBe(true);
  }, 20000);

  it("embedBatch() returns [] for empty input", async () => {
    const vecs = await embedder.embedBatch([]);
    expect(vecs).toEqual([]);
  });

  it("similar texts produce closer vectors than dissimilar ones", async () => {
    // A light sanity check that embeddings carry meaning.
    const [laptop, notebook, banana] = await withRetry(() =>
      embedder.embedBatch(["laptop computer", "notebook computer", "ripe banana"]),
    );
    const cosine = (a: number[], b: number[]) => {
      let dot = 0,
        na = 0,
        nb = 0;
      for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
      }
      return dot / (Math.sqrt(na) * Math.sqrt(nb));
    };
    const simRelated = cosine(laptop, notebook);
    const simUnrelated = cosine(laptop, banana);
    expect(simRelated).toBeGreaterThan(simUnrelated);
  }, 20000);
});
