/**
 * Unit tests for the chunker.
 *
 * Pure function = pure tests. No mocks, no fixtures on disk, no DB.
 * Just input -> expected output assertions.
 *
 * Coverage strategy: every public option, every code path, every
 * defensive branch in the algorithm.
 */

import { describe, it, expect } from "vitest";
import { chunkText, estimateTokens, DEFAULT_CHUNK_OPTIONS } from "./chunker";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a paragraph of approximately N tokens (~4 chars per token).
 * Uses a repeating filler so word boundaries exist and overlap tests work.
 */
function makeParagraph(approxTokens: number, marker = "x"): string {
  const targetChars = approxTokens * 4;
  // 5-char word ("xxxx ") repeated.
  const word = `${marker}${marker}${marker}${marker} `;
  const repeats = Math.ceil(targetChars / word.length);
  return word.repeat(repeats).trim();
}

// ---------------------------------------------------------------------------
// estimateTokens
// ---------------------------------------------------------------------------

describe("estimateTokens", () => {
  it("returns 0 for empty string", () => {
    expect(estimateTokens("")).toBe(0);
  });

  it("returns 1 for a 1-3 char string (ceil)", () => {
    expect(estimateTokens("hi")).toBe(1);
    expect(estimateTokens("abc")).toBe(1);
  });

  it("uses 4 chars per token", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("abcdefgh")).toBe(2);
  });

  it("rounds up for partial tokens", () => {
    expect(estimateTokens("abcde")).toBe(2); // 5/4 = 1.25 -> ceil = 2
  });
});

// ---------------------------------------------------------------------------
// chunkText — basic cases
// ---------------------------------------------------------------------------

describe("chunkText — basic cases", () => {
  it("returns empty array for empty input", () => {
    expect(chunkText("")).toEqual([]);
  });

  it("returns empty array for whitespace-only input", () => {
    expect(chunkText("   \n\n   \n  ")).toEqual([]);
  });

  it("returns a single chunk for a short single paragraph", () => {
    const body = "This is a short paragraph that fits well under the target.";
    const chunks = chunkText(body);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toBe(body);
  });

  it("keeps multiple short paragraphs in one chunk when under target", () => {
    const body = "First paragraph.\n\nSecond paragraph.\n\nThird paragraph.";
    const chunks = chunkText(body);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain("First paragraph");
    expect(chunks[0]).toContain("Third paragraph");
  });

  it("preserves paragraph separators (blank lines) within a chunk", () => {
    const body = "Para one.\n\nPara two.";
    const chunks = chunkText(body);
    expect(chunks[0]).toBe("Para one.\n\nPara two.");
  });
});

// ---------------------------------------------------------------------------
// chunkText — paragraph splitting behaviour
// ---------------------------------------------------------------------------

describe("chunkText — paragraph splitting", () => {
  it("splits when accumulated content exceeds maxTokens", () => {
    // Three paragraphs of ~300 tokens each. Total ~900 tokens.
    // With default target=500, max=800, we expect 2 chunks.
    const para = makeParagraph(300);
    const body = `${para}\n\n${para}\n\n${para}`;
    const chunks = chunkText(body);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
  });

  it("creates multiple chunks for long input", () => {
    // 10 paragraphs of ~200 tokens = ~2000 tokens. Default target=500.
    const paragraphs = Array.from({ length: 10 }, (_, i) =>
      makeParagraph(200, String.fromCharCode(97 + i)),
    );
    const body = paragraphs.join("\n\n");
    const chunks = chunkText(body);
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks.length).toBeLessThanOrEqual(6);
  });

  it("respects custom maxTokens", () => {
    const para = makeParagraph(100);
    const body = `${para}\n\n${para}\n\n${para}\n\n${para}`;
    // Default would fit all 4 (~400 tokens) into one chunk.
    // With maxTokens=200, we expect at least 2 chunks.
    const chunksDefault = chunkText(body);
    const chunksSmall = chunkText(body, { maxTokens: 200, targetTokens: 150 });
    expect(chunksDefault.length).toBeLessThan(chunksSmall.length);
  });
});

// ---------------------------------------------------------------------------
// chunkText — oversized paragraph fallback
// ---------------------------------------------------------------------------

describe("chunkText — oversized paragraph fallback", () => {
  it("splits a paragraph larger than maxTokens on sentence boundaries", () => {
    // Build a single paragraph with many sentences, well above maxTokens.
    // Each sentence is ~80 chars (~20 tokens). 60 of them = ~1200 tokens.
    const sentences: string[] = [];
    for (let i = 0; i < 60; i++) {
      sentences.push(
        `Sentence number ${i} describes an interesting concept in some detail for the reader.`,
      );
    }
    const oneGiantPara = sentences.join(" ");
    expect(estimateTokens(oneGiantPara)).toBeGreaterThan(DEFAULT_CHUNK_OPTIONS.maxTokens);

    const chunks = chunkText(oneGiantPara);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    // Every chunk should be within bounds (allowing some slack for the
    // last piece which may exceed if a sentence is itself huge).
    for (const c of chunks.slice(0, -1)) {
      expect(estimateTokens(c)).toBeLessThanOrEqual(DEFAULT_CHUNK_OPTIONS.maxTokens * 1.1);
    }
  });

  it("falls back to character-bounded splitting if no sentence boundaries exist", () => {
    // Build a single oversized "paragraph" with no sentence punctuation.
    const noBoundaries = "x".repeat(DEFAULT_CHUNK_OPTIONS.maxTokens * 4 * 3);
    const chunks = chunkText(noBoundaries);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// chunkText — overlap behaviour
// ---------------------------------------------------------------------------

describe("chunkText — overlap", () => {
  it("includes tail of previous chunk at start of next, aligned to word boundary", () => {
    // Two paragraphs that together exceed maxTokens.
    const para1Words = "alpha beta gamma delta epsilon zeta eta theta iota kappa "
      .repeat(50)
      .trim();
    const para2Words = "rho sigma tau upsilon phi chi psi omega ".repeat(50).trim();
    const body = `${para1Words}\n\n${para2Words}`;

    const chunks = chunkText(body, { targetTokens: 200, maxTokens: 300, overlapChars: 50 });
    expect(chunks.length).toBeGreaterThanOrEqual(2);

    // The second chunk should start with text that appeared in the first.
    const firstChunkTail = chunks[0].slice(-DEFAULT_CHUNK_OPTIONS.overlapChars);
    const secondChunkStart = chunks[1].slice(0, DEFAULT_CHUNK_OPTIONS.overlapChars);
    const overlap = firstChunkTail.split(" ").filter((w) => w.length > 0);
    const startWords = secondChunkStart.split(/\s+/).filter((w) => w.length > 0);
    // At least one word from the overlap region should appear in the next chunk's start.
    expect(overlap.some((w) => startWords.includes(w))).toBe(true);
  });

  it("does not start the next chunk mid-word", () => {
    const para = makeParagraph(300);
    const body = `${para}\n\n${para}\n\n${para}`;
    const chunks = chunkText(body, { targetTokens: 300, maxTokens: 400 });
    // No chunk after the first should start with a non-whitespace, non-word-start character.
    for (let i = 1; i < chunks.length; i++) {
      const firstChar = chunks[i][0];
      // First char should be a printable character starting a word
      expect(firstChar).toMatch(/[a-zA-Z0-9]/);
    }
  });

  it("can be disabled by setting overlapChars to 0", () => {
    const para1 = makeParagraph(400, "a");
    const para2 = makeParagraph(400, "b");
    const body = `${para1}\n\n${para2}`;
    const chunks = chunkText(body, {
      targetTokens: 300,
      maxTokens: 400,
      overlapChars: 0,
    });
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    // Second chunk should start with marker 'b', not 'a' (no overlap from first).
    expect(chunks[1][0]).toBe("b");
  });
});

// ---------------------------------------------------------------------------
// chunkText — whitespace handling
// ---------------------------------------------------------------------------

describe("chunkText — whitespace handling", () => {
  it("collapses multiple blank lines as a single paragraph boundary", () => {
    const body = "Para one.\n\n\n\n\nPara two.";
    const chunks = chunkText(body);
    expect(chunks).toHaveLength(1);
    // Should NOT produce empty paragraphs from extra blank lines.
    expect(chunks[0]).not.toContain("\n\n\n");
  });

  it("trims paragraph whitespace", () => {
    const body = "  Para one.  \n\n  Para two.  ";
    const chunks = chunkText(body);
    expect(chunks[0]).toContain("Para one.");
    expect(chunks[0]).toContain("Para two.");
    // Inner content should not have leading/trailing spaces.
    expect(chunks[0]).not.toMatch(/^\s/);
    expect(chunks[0]).not.toMatch(/\s$/);
  });

  it("handles tabs and unusual whitespace in blank lines", () => {
    const body = "Para one.\n\t\nPara two.";
    const chunks = chunkText(body);
    expect(chunks).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// chunkText — configuration
// ---------------------------------------------------------------------------

describe("chunkText — configuration", () => {
  it("uses defaults when no options passed", () => {
    const body = makeParagraph(600);
    const chunks = chunkText(body);
    expect(chunks.length).toBeGreaterThanOrEqual(1);
  });

  it("merges partial options with defaults", () => {
    const para = makeParagraph(100);
    const body = Array(5).fill(para).join("\n\n");
    const chunks = chunkText(body, { maxTokens: 250 });
    // Only maxTokens overridden; targetTokens/minTokens/overlapChars use defaults.
    expect(chunks.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// chunkText — realistic markdown input
// ---------------------------------------------------------------------------

describe("chunkText — realistic markdown", () => {
  it("chunks a real KB doc structure (headings, lists, paragraphs)", () => {
    const body = `# Buying a Laptop for Students

A laptop is going to live with a student for four or five years, so spending a little extra now usually saves money later.

## What actually matters

**Battery life** matters more than people expect. A college student moves between classes, the library, and home — a laptop that needs to be plugged in every two hours becomes a constant frustration.

**Weight** matters second. Anything above 1.7 kg starts to feel heavy in a bag carried all day.

**RAM** should be 8 GB minimum, and 16 GB if the budget allows. 8 GB will work fine today but feels tight by year three.

## Common budget brackets

Up to ₹35,000 — entry-level. Pick carefully.

₹40,000 to ₹55,000 — the sweet spot for most students.

₹60,000 to ₹80,000 — premium build, lighter weight, longer battery.`;

    const chunks = chunkText(body);
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    // Every chunk should be non-empty.
    for (const c of chunks) {
      expect(c.trim().length).toBeGreaterThan(0);
    }
    // The combined content should still contain the key topics.
    const combined = chunks.join("\n");
    expect(combined).toContain("Battery life");
    expect(combined).toContain("budget brackets");
  });

  it("handles markdown with code-block-like patterns", () => {
    const body = `Here is a paragraph.

\`\`\`
function example() {
  return 42;
}
\`\`\`

And another paragraph.`;
    const chunks = chunkText(body);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain("function example");
  });
});
