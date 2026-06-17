/**
 * Paragraph-aware text chunker for the knowledge base.
 *
 * Pure function. No I/O. Easy to test exhaustively.
 *
 * The chunker turns a body of text into a sequence of overlapping
 * chunks suitable for embedding. The goal is chunks that are:
 *   - Coherent (don't split mid-sentence or mid-thought)
 *   - Appropriately sized (~500 tokens; not too small, not too large)
 *   - Overlapping (so concepts spanning boundaries are preserved)
 *
 * Why paragraph-aware splitting (not character-naive):
 *  Splitting every N characters lands chunk boundaries in arbitrary
 *  positions — mid-sentence, mid-word, mid-thought. The embedding
 *  for a chunk ending in "...the most important consideration when"
 *  is meaningless and pollutes retrieval. Paragraphs (separated by
 *  blank lines in markdown) are natural semantic boundaries; authors
 *  group related sentences into them deliberately.
 *
 * Why ~500 tokens per chunk:
 *  - Below 200 tokens: chunks lack context. "The cost is around ₹50,000"
 *    is useless without the surrounding paragraph explaining what.
 *  - Above 1000 tokens: chunks span multiple topics; the embedding
 *    becomes an average of unrelated content; retrieval gets noisy.
 *  - 500 is the sweet spot most production RAG systems converge on.
 *
 * Why overlap:
 *  When a concept spans a chunk boundary ("RAM is 16GB. Going beyond
 *  16GB rarely helps."), without overlap the second chunk loses the
 *  word "RAM" and becomes unretrievable for RAM queries. ~50 chars of
 *  tail-of-previous prepended to next chunk preserves enough context.
 *
 * Why we use approximate tokens (chars / 4) instead of a real tokenizer:
 *  Real tokenizers (tiktoken, sentencepiece) are large dependencies.
 *  The 4-char-per-token rule is accurate enough for chunk sizing —
 *  being off by ±20% on chunk size barely affects retrieval quality.
 *  This estimate is also what the ingestion service stores in the
 *  `token_count` column, so downstream consumers see consistent numbers.
 */

// ============================================================================
// CONFIGURABLE OPTIONS
// ============================================================================

export interface ChunkOptions {
  /**
   * Target chunk size in tokens. The algorithm tries to land near this
   * but will go larger to keep a paragraph intact (up to maxTokens) and
   * smaller for the final chunk of a doc.
   * Default: 500
   */
  targetTokens?: number;

  /**
   * Hard upper bound on chunk size. If a single paragraph exceeds this,
   * it's split on sentence boundaries as a fallback. If a chunk would
   * grow past this by adding the next paragraph, we emit the current
   * chunk first.
   * Default: 800
   */
  maxTokens?: number;

  /**
   * Hard lower bound on chunk size. Chunks below this get merged with
   * the next paragraph rather than emitted as undersized. The exception
   * is the FINAL chunk of a doc — if it's smaller than minTokens, we
   * still emit it (better than losing content).
   * Default: 100
   */
  minTokens?: number;

  /**
   * Number of characters to carry over from the end of one chunk into
   * the start of the next. Preserves context across chunk boundaries.
   * Default: 50
   */
  overlapChars?: number;
}

export const DEFAULT_CHUNK_OPTIONS: Required<ChunkOptions> = {
  targetTokens: 500,
  maxTokens: 800,
  minTokens: 100,
  overlapChars: 50,
};

// ============================================================================
// TOKEN ESTIMATION
// ============================================================================

/**
 * Estimate token count for a string.
 *
 * Uses the standard "4 characters per token" approximation that holds
 * reasonably well across modern English tokenizers (GPT-4, Gemini,
 * Claude). For Hindi/Marathi content this overestimates somewhat
 * (Devanagari uses more bytes per character) — acceptable for our
 * needs since the chunker is primarily English-targeted.
 *
 * Exported so the ingestion service can populate the `token_count`
 * column with the same estimate used during chunking.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

// ============================================================================
// MAIN ENTRY POINT
// ============================================================================

/**
 * Split a text body into overlapping chunks.
 *
 * Input is expected to be LF-normalized (no CRLF) — the markdown-parser
 * handles this. Paragraphs are recognized by one or more blank lines.
 *
 * @param body - The text to chunk.
 * @param options - Optional overrides for chunk size, overlap, etc.
 * @returns Array of chunk strings. Empty array if body is empty.
 */
export function chunkText(body: string, options: ChunkOptions = {}): string[] {
  const opts: Required<ChunkOptions> = { ...DEFAULT_CHUNK_OPTIONS, ...options };

  // Defensive: empty body produces no chunks.
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];

  // Split on one or more blank lines. Multiple blank lines collapse to
  // a single boundary — authors sometimes leave extra spacing around
  // headings or lists; we don't want that to fragment chunks.
  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) return [];

  const chunks: string[] = [];
  let currentChunk = "";

  /**
   * Pulls the last `overlapChars` worth of context from a chunk,
   * aligned to a word boundary so we don't start the next chunk
   * mid-word. Returns empty string if the chunk is too short.
   */
  function carryOverlap(fromChunk: string): string {
    if (opts.overlapChars <= 0 || fromChunk.length <= opts.overlapChars) {
      return "";
    }
    const tail = fromChunk.slice(-opts.overlapChars);
    // Align to a word boundary: find the first space and drop everything
    // before it. Prevents starting the next chunk with "...mething" when
    // the boundary fell mid-word.
    const firstSpace = tail.indexOf(" ");
    return firstSpace === -1 ? "" : tail.slice(firstSpace + 1);
  }

  /**
   * Splits an oversized paragraph (one exceeding maxTokens) into
   * sentence-bounded pieces. This is the fallback for long lists,
   * code blocks, or unbroken prose that doesn't have paragraph breaks.
   *
   * Sentence-end detection is conservative: period/question/exclamation
   * followed by space and an uppercase or numeric character. We accept
   * imperfect splits here — this is already a fallback.
   */
  function splitOversizedParagraph(para: string): string[] {
    const sentences = para.split(/(?<=[.!?])\s+(?=[A-Z0-9])/);
    if (sentences.length <= 1) {
      // No sentence boundaries found — last resort, split on character
      // count at maxTokens. Not ideal but better than emitting one
      // monster chunk that breaks downstream.
      const pieces: string[] = [];
      const maxChars = opts.maxTokens * 4;
      for (let i = 0; i < para.length; i += maxChars) {
        pieces.push(para.slice(i, i + maxChars));
      }
      return pieces;
    }
    // Reassemble sentences into chunks under maxTokens.
    const pieces: string[] = [];
    let buffer = "";
    for (const sentence of sentences) {
      const candidate = buffer ? `${buffer} ${sentence}` : sentence;
      if (estimateTokens(candidate) > opts.maxTokens && buffer) {
        pieces.push(buffer);
        buffer = sentence;
      } else {
        buffer = candidate;
      }
    }
    if (buffer) pieces.push(buffer);
    return pieces;
  }

  for (const para of paragraphs) {
    const paraTokens = estimateTokens(para);

    // Case 1: paragraph alone exceeds maxTokens. Split it on sentences
    // and process each piece as a sub-paragraph.
    if (paraTokens > opts.maxTokens) {
      // Flush any in-progress chunk first.
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = "";
      }
      const pieces = splitOversizedParagraph(para);
      for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i];
        const isLast = i === pieces.length - 1;
        if (isLast) {
          // Last piece becomes the seed of the next regular chunk so
          // following paragraphs can join it.
          currentChunk = piece;
        } else {
          chunks.push(piece);
        }
      }
      continue;
    }

    // Case 2: empty chunk — just start with this paragraph.
    if (!currentChunk) {
      currentChunk = para;
      continue;
    }

    // Case 3: adding this paragraph would exceed maxTokens. Emit the
    // current chunk, start a new one with overlap + this paragraph.
    const combined = `${currentChunk}\n\n${para}`;
    if (estimateTokens(combined) > opts.maxTokens) {
      chunks.push(currentChunk);
      const overlap = carryOverlap(currentChunk);
      currentChunk = overlap ? `${overlap}\n\n${para}` : para;
      continue;
    }

    // Case 4: we're past the target but still under max. If adding
    // would push us further past target without compelling reason,
    // emit and start fresh. The "compelling reason" is: the current
    // chunk is already past minTokens and adding would only modestly
    // increase size.
    if (
      estimateTokens(currentChunk) >= opts.targetTokens &&
      estimateTokens(currentChunk) >= opts.minTokens
    ) {
      chunks.push(currentChunk);
      const overlap = carryOverlap(currentChunk);
      currentChunk = overlap ? `${overlap}\n\n${para}` : para;
      continue;
    }

    // Case 5: default — append and continue building.
    currentChunk = combined;
  }

  // Emit the final chunk if any content remains. We allow this to be
  // under minTokens because losing content would be worse than having
  // a small tail chunk.
  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}
