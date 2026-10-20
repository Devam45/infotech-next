/**
 * FaqKnowledgeSync — keeps owner-written FAQs in the knowledge base.
 *
 * FAQs used to be pasted into every chat prompt (~1.6k tokens per model
 * call). They now live in the knowledge base like the markdown guides:
 * the agent retrieves the relevant ones with query_knowledge, so prompts
 * are smaller and the FAQ list can grow without cost.
 *
 * Each published FAQ becomes one knowledge doc (source_path faq/<id>.md,
 * category "faq"); unpublished or deleted FAQs are removed. Re-syncing is
 * idempotent (content hash — unchanged FAQs are not re-embedded).
 */

import type { IKnowledgeChunkRepository, IKnowledgeDocRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { FaqEntry } from "@/ports/types";
import { KnowledgeIngestionService } from "./KnowledgeIngestionService";

export const FAQ_SOURCE_PREFIX = "faq/";

export function faqSourcePath(faqId: string): string {
  return `${FAQ_SOURCE_PREFIX}${faqId}.md`;
}

/** Markdown with the frontmatter the ingestion parser requires. */
export function faqToMarkdown(faq: Pick<FaqEntry, "question" | "answer" | "category">): string {
  // JSON strings are valid YAML double-quoted scalars (safe for quotes/colons).
  return [
    "---",
    // The parser caps titles at 200 chars; the full question is in the body.
    `title: ${JSON.stringify(faq.question.trim().slice(0, 200))}`,
    "category: faq",
    "language: en",
    `faq_category: ${JSON.stringify(faq.category)}`,
    "---",
    "",
    `**Q: ${faq.question.trim()}**`,
    "",
    faq.answer.trim(),
    "",
  ].join("\n");
}

export class FaqKnowledgeSync {
  constructor(
    private readonly docs: IKnowledgeDocRepository,
    private readonly chunks: IKnowledgeChunkRepository,
    private readonly embeddings: IEmbeddingProvider,
  ) {}

  /** Add/refresh one FAQ (or remove it when unpublished). */
  async upsert(faq: FaqEntry): Promise<void> {
    if (!faq.is_published) {
      await this.remove(faq.id);
      return;
    }
    const markdown = faqToMarkdown(faq);
    const ingestion = new KnowledgeIngestionService(
      this.docs,
      this.chunks,
      this.embeddings,
      async () => markdown,
    );
    await ingestion.ingestFile(faqSourcePath(faq.id), { sourcePath: faqSourcePath(faq.id) });
  }

  async remove(faqId: string): Promise<void> {
    const doc = await this.docs.findBySourcePath(faqSourcePath(faqId));
    if (!doc) return;
    await this.chunks.deleteByDocId(doc.id);
    await this.docs.delete(doc.id);
  }

  /** Make the knowledge base match the given FAQ list exactly. */
  async syncAll(faqs: FaqEntry[]): Promise<{ upserted: number; removed: number }> {
    let upserted = 0;
    let removed = 0;
    const keep = new Set<string>();
    for (const faq of faqs) {
      if (faq.is_published) {
        await this.upsert(faq);
        keep.add(faqSourcePath(faq.id));
        upserted++;
      }
    }
    for (const doc of await this.docs.findAll()) {
      if (doc.source_path.startsWith(FAQ_SOURCE_PREFIX) && !keep.has(doc.source_path)) {
        await this.chunks.deleteByDocId(doc.id);
        await this.docs.delete(doc.id);
        removed++;
      }
    }
    return { upserted, removed };
  }
}
