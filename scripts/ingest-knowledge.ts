/**
 * Knowledge-base ingestion CLI (INF-069).
 *
 * Walks `knowledge-base/{en,hi,mr}/`, finds every *.md file, and calls
 * KnowledgeIngestionService for each. Prints a one-line outcome per
 * file and a summary at the end. Exits non-zero if any file fails so
 * CI can detect partial failures.
 *
 * Run with:
 *   pnpm ingest:kb                    Normal run
 *   pnpm ingest:kb -- --dry-run       Show what would happen, no DB writes
 *   pnpm ingest:kb -- --force         Re-embed everything, ignoring hash
 *   pnpm ingest:kb -- --filter en/    Only ingest paths matching substring
 *
 * Environment:
 *   .env.local must define GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 *   The tsx --env-file flag (in the pnpm script) loads them before this runs.
 *
 * Folder conventions (see knowledge-base/README.md):
 *   - Files MUST live inside a language folder (en/, hi/, mr/).
 *   - Top-level files (README.md etc.) are ignored.
 *   - Folders prefixed with _ (e.g. _drafts/) are skipped.
 *
 * Exit codes:
 *   0 — all files processed successfully (created, updated, or unchanged)
 *   1 — one or more files failed; check the log for details
 */

import { parseArgs } from "node:util";
import { readdir } from "node:fs/promises";
import { resolve, relative, sep, join } from "node:path";
import { container } from "@/infrastructure/container";
import { KnowledgeIngestionService } from "@/core/services/KnowledgeIngestionService";

// ============================================================================
// CLI ARGUMENT PARSING
// ============================================================================

const { values: args } = parseArgs({
  options: {
    force: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    filter: { type: "string" },
    help: { type: "boolean", default: false, short: "h" },
  },
  strict: true,
  allowPositionals: false,
});

if (args.help) {
  console.log(`
Knowledge-base ingestion CLI

Usage:
  pnpm ingest:kb [-- options]

Options:
  --force            Re-embed every doc even if its content hash matches.
  --dry-run          List files that would be processed; make no DB writes.
  --filter <text>    Only process files whose source path contains <text>.
  --help, -h         Show this message.

Examples:
  pnpm ingest:kb
  pnpm ingest:kb -- --dry-run
  pnpm ingest:kb -- --filter en/specs
  pnpm ingest:kb -- --force
`);
  process.exit(0);
}

// ============================================================================
// CONSTANTS
// ============================================================================

const KB_ROOT = resolve(process.cwd(), "knowledge-base");

// ============================================================================
// FILE DISCOVERY
// ============================================================================

/**
 * Walk the knowledge-base folder for ingestable markdown files.
 *
 * Returns ABSOLUTE paths. The caller computes the relative `sourcePath`
 * when needed (we keep absolute and relative separated so the DI'd
 * readFile inside the service gets a path it can actually open).
 *
 * Filtering rules:
 *  - Files must end in .md
 *  - Files must live inside a language subfolder (not top-level)
 *  - Skip any path with a segment starting with "_" (e.g. _drafts/)
 *  - Skip README.md anywhere
 */
async function findMarkdownFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith(".md")) continue;
    if (entry.name.toLowerCase() === "readme.md") continue;

    // entry.parentPath gives the absolute directory of the file (Node 20+).
    const absDir = entry.parentPath;
    const relDir = relative(root, absDir);

    // Top-level files (relDir === "") are not in a language folder; skip.
    if (relDir === "") continue;

    // Any path segment starting with "_" disqualifies (e.g. _drafts/).
    const segments = relDir.split(sep);
    if (segments.some((s) => s.startsWith("_"))) continue;

    files.push(join(absDir, entry.name));
  }

  // Sort so output is deterministic across runs.
  return files.sort();
}

/**
 * Compute the canonical source path stored in the DB.
 * Normalizes Windows backslashes to forward slashes so the same file
 * has the same source_path regardless of which OS authored it.
 */
function toSourcePath(root: string, absolutePath: string): string {
  return relative(root, absolutePath).split(sep).join("/");
}

// ============================================================================
// OUTPUT FORMATTING
// ============================================================================

const PATH_WIDTH = 50;

function fmtPath(p: string): string {
  return p.length > PATH_WIDTH ? p.slice(0, PATH_WIDTH - 1) + "…" : p.padEnd(PATH_WIDTH);
}

function fmtDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

// ============================================================================
// MAIN
// ============================================================================

async function main(): Promise<void> {
  console.log(`\nIngesting knowledge base from ${KB_ROOT}\n`);

  let files = await findMarkdownFiles(KB_ROOT);
  if (files.length === 0) {
    console.log("No markdown files found.");
    return;
  }

  if (args.filter) {
    const before = files.length;
    files = files.filter((f) => toSourcePath(KB_ROOT, f).includes(args.filter!));
    console.log(`Filter "${args.filter}" matched ${files.length}/${before} files\n`);
    if (files.length === 0) return;
  }

  // Dry run: list what would be processed, exit cleanly.
  if (args["dry-run"]) {
    console.log(`Would process ${files.length} files:\n`);
    for (const f of files) {
      console.log(`  ${toSourcePath(KB_ROOT, f)}`);
    }
    console.log();
    return;
  }

  // Construct the service with real adapters from the container.
  // The container already validates env vars (GEMINI_API_KEY etc.) at
  // construction — if they're missing we'll get a clear error before
  // any files are touched.
  const service = new KnowledgeIngestionService(
    container.knowledgeDocRepository,
    container.knowledgeChunkRepository,
    container.embeddingProvider,
  );

  // Counters for the summary line.
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let failed = 0;
  const startedAt = Date.now();

  for (const absolutePath of files) {
    const sourcePath = toSourcePath(KB_ROOT, absolutePath);

    try {
      const result = await service.ingestFile(absolutePath, {
        sourcePath,
        force: args.force,
      });

      switch (result.kind) {
        case "created":
          created++;
          console.log(
            `✓ ${fmtPath(sourcePath)} ${String(result.chunkCount).padStart(3)} chunks  ${fmtDuration(result.durationMs)}`,
          );
          break;
        case "updated":
          updated++;
          console.log(
            `↻ ${fmtPath(sourcePath)} ${String(result.chunkCount).padStart(3)} chunks  ${fmtDuration(result.durationMs)}`,
          );
          break;
        case "unchanged":
          unchanged++;
          console.log(`· ${fmtPath(sourcePath)} unchanged`);
          break;
      }
    } catch (e) {
      failed++;
      const message = e instanceof Error ? e.message : String(e);
      console.error(`✗ ${sourcePath}`);
      // Indent the error so it's clearly attached to the file above.
      console.error(`  ${message.split("\n").join("\n  ")}`);
    }
  }

  const elapsed = fmtDuration(Date.now() - startedAt);
  console.log(
    `\nSummary: ${created} created, ${updated} updated, ${unchanged} unchanged, ${failed} failed in ${elapsed}\n`,
  );

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("\nFatal error during ingestion:");
  console.error(err instanceof Error ? err.stack : err);
  process.exit(1);
});
