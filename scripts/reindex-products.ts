/**
 * Re-embed every product for semantic search.
 *
 * Run after a bulk import, after changing the embedding model, or when
 * products were created before auto-embedding existed.
 *
 *   pnpm reindex:products
 *
 * Idempotent: each run recomputes embeddings from current product data.
 * Exits non-zero if any product failed so CI/scripts can detect it.
 */

import { container } from "@/infrastructure/container";

async function main() {
  const { total, failed } = await container.productService.reindexAll();
  console.log(`Re-embedded ${total - failed.length}/${total} products.`);
  for (const f of failed) console.error(`  FAILED ${f.id}: ${f.reason}`);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
