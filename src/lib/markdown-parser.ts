/**
 * Markdown frontmatter parser for the knowledge base.
 *
 * Pure function — no I/O. The caller reads the file from disk and passes
 * the raw string here. This separation makes the parser trivially testable
 * (no fs mocking needed) and reusable in non-ingestion contexts.
 *
 * Used by:
 *  - KnowledgeIngestionService (INF-069) — main consumer
 *  - Potentially a future "validate KB content" CLI check
 *
 * Why we don't write our own YAML parser:
 *  Battle-tested libraries exist for this exact problem. Gray-matter is used
 *  by Astro, Next.js content modules, and every major static-site generator.
 *  Rolling our own would invite subtle bugs around escaping, multi-line
 *  strings, and edge-case YAML constructs.
 *
 * Why we validate with Zod (not gray-matter's loose typing):
 *  Gray-matter returns `data: { [key: string]: unknown }` — a wide-open
 *  object. Without validation, `language: "english"` would silently parse
 *  but blow up at insert time when Postgres rejects the lang_code enum.
 *  Failing at the parser boundary with a clear message is much better
 *  than discovering the bad data three layers downstream.
 *
 * Why we normalize line endings:
 *  The body returned here will be hashed for idempotency (INF-069). If a
 *  file is edited on Windows (CRLF) vs Linux/Mac (LF), naive hashing
 *  produces different digests for identical content — a phantom
 *  "doc changed" signal that wastes embedding API calls. Normalizing
 *  to LF at the parser boundary means everything downstream sees
 *  canonical content regardless of the file's actual line endings.
 */

import matter from "gray-matter";
import { z } from "zod";

/**
 * Schema for the user-authored frontmatter block.
 *
 * This is a SUBSET of KnowledgeDocInput — the parser doesn't see
 * `source_path` (caller knows that from the file path) or
 * `content_hash` (caller computes that from the body). Just the
 * three fields a content author writes by hand.
 *
 * `status` is accepted silently for backwards compatibility with
 * docs that may have used the old `_pending/` workflow; it's not
 * used by ingestion.
 */
const FrontmatterSchema = z.object({
  title: z.string().min(1).max(200),
  category: z.string().min(1).max(50),
  language: z.enum(["en", "hi", "mr"]).default("en"),
  status: z.string().optional(),
});

export type ParsedFrontmatter = z.infer<typeof FrontmatterSchema>;

export interface ParsedMarkdown {
  frontmatter: ParsedFrontmatter;
  body: string;
}

/**
 * Parses a markdown string with YAML frontmatter.
 *
 * @param raw - The full file content (frontmatter block + body).
 * @param sourcePath - Used only in error messages so the user can find
 *                     the offending file. Format e.g. "en/specs-ram.md".
 * @returns Parsed `{ frontmatter, body }` where body is LF-normalized
 *          and trimmed of leading/trailing whitespace.
 * @throws Error with a human-readable message if the frontmatter is
 *         missing or fails schema validation.
 */
export function parseMarkdown(raw: string, sourcePath: string): ParsedMarkdown {
  const parsed = matter(raw);

  // gray-matter returns `data: {}` and an empty body when no frontmatter
  // block is present. We require an explicit frontmatter block — every
  // KB doc must declare at least title, category, language.
  //
  // We check `data` (always populated) rather than the `matter` raw-string
  // field (which gray-matter v4 sometimes returns as null on cached/repeat
  // calls — even when frontmatter exists).
  if (Object.keys(parsed.data).length === 0) {
    throw new Error(
      `Missing YAML frontmatter in ${sourcePath}. ` +
        `Every KB doc must start with a --- ... --- block containing ` +
        `at least { title, category, language }.`,
    );
  }

  const result = FrontmatterSchema.safeParse(parsed.data);
  if (!result.success) {
    // Format Zod errors as a readable bullet list so the author can
    // see exactly which fields failed and why.
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid frontmatter in ${sourcePath}:\n${issues}`);
  }

  // Normalize line endings to LF and trim outer whitespace.
  // Trimming removes blank lines between the frontmatter block and the
  // first heading, which are visually invisible but would otherwise
  // create empty leading chunks.
  const body = parsed.content.replace(/\r\n/g, "\n").trim();

  return { frontmatter: result.data, body };
}
