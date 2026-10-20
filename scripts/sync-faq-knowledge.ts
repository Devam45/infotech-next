/**
 * Sync owner FAQs into the knowledge base (FaqKnowledgeSync).
 *
 *   pnpm sync:faq-kb
 *
 * Run once after deploying this change; afterwards FAQ edits sync
 * automatically and the nightly job self-heals. Idempotent.
 */

import { container } from "@/infrastructure/container";

async function main() {
  const faqs = await container.faqRepository.findAll();
  const { upserted, removed } = await container.faqKnowledgeSync.syncAll(faqs);
  await container.semanticCache.clear();
  console.log(`FAQ knowledge sync: ${upserted} published FAQs indexed, ${removed} stale removed.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
