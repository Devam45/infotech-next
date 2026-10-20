import { describe, expect, it, vi } from "vitest";
import { FaqKnowledgeSync, faqSourcePath, faqToMarkdown } from "./FaqKnowledgeSync";
import { parseMarkdown } from "@/lib/markdown-parser";
import type { IKnowledgeChunkRepository, IKnowledgeDocRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { FaqEntry, KnowledgeDoc } from "@/ports/types";

const faq = (over: Partial<FaqEntry> = {}): FaqEntry => ({
  id: "f1",
  category: "payment" as FaqEntry["category"],
  question: 'Do you accept "UPI": GPay, PhonePe?',
  answer: "Yes — UPI, cards and cash.",
  sort_order: 1,
  is_published: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  ...over,
});

function fakes(existing: KnowledgeDoc[] = []) {
  const docs = {
    findBySourcePath: vi.fn(async (p: string) => existing.find((d) => d.source_path === p) ?? null),
    findAll: vi.fn(async () => existing),
    create: vi.fn(async (d: Omit<KnowledgeDoc, "id" | "created_at" | "updated_at">) => ({
      ...d,
      id: "doc-new",
      created_at: "",
      updated_at: "",
    })),
    update: vi.fn(async () => ({})),
    delete: vi.fn(async () => undefined),
    findById: vi.fn(),
  } as unknown as IKnowledgeDocRepository & Record<string, ReturnType<typeof vi.fn>>;
  const chunks = {
    deleteByDocId: vi.fn(async () => 1),
    createBatch: vi.fn(async () => []),
  } as unknown as IKnowledgeChunkRepository & Record<string, ReturnType<typeof vi.fn>>;
  const embeddings = {
    embed: vi.fn(),
    embedBatch: vi.fn(async (texts: string[]) => texts.map(() => new Array(768).fill(0.01))),
  } as unknown as IEmbeddingProvider;
  return { docs, chunks, embeddings, sync: new FaqKnowledgeSync(docs, chunks, embeddings) };
}

const doc = (path: string, id = "d-" + path): KnowledgeDoc => ({
  id,
  title: "t",
  category: "faq",
  language: "en",
  source_path: path,
  content_hash: "x",
  created_at: "",
  updated_at: "",
});

describe("faqToMarkdown", () => {
  it("produces frontmatter the knowledge parser accepts, even with quotes and colons", () => {
    const { frontmatter, body } = parseMarkdown(faqToMarkdown(faq()), "faq/f1.md");
    expect(frontmatter).toMatchObject({
      title: 'Do you accept "UPI": GPay, PhonePe?',
      category: "faq",
      language: "en",
    });
    expect(body).toContain("Yes — UPI, cards and cash.");
  });
});

describe("FaqKnowledgeSync", () => {
  it("ingests a published FAQ as a knowledge doc", async () => {
    const { sync, docs, chunks } = fakes();
    await sync.upsert(faq());
    expect(docs.create).toHaveBeenCalledWith(
      expect.objectContaining({ source_path: "faq/f1.md", category: "faq", language: "en" }),
    );
    expect(chunks.createBatch).toHaveBeenCalled();
  });

  it("removes an unpublished FAQ from the knowledge base", async () => {
    const { sync, docs, chunks } = fakes([doc(faqSourcePath("f1"), "d1")]);
    await sync.upsert(faq({ is_published: false }));
    expect(chunks.deleteByDocId).toHaveBeenCalledWith("d1");
    expect(docs.delete).toHaveBeenCalledWith("d1");
    expect(docs.create).not.toHaveBeenCalled();
  });

  it("syncAll removes FAQ docs that no longer exist and leaves guides alone", async () => {
    const { sync, docs } = fakes([
      doc("faq/gone.md", "d-gone"),
      doc("en/buying-guide.md", "d-guide"),
    ]);
    const result = await sync.syncAll([faq(), faq({ id: "f2", is_published: false })]);
    expect(result).toEqual({ upserted: 1, removed: 1 });
    expect(docs.delete).toHaveBeenCalledWith("d-gone");
    expect(docs.delete).not.toHaveBeenCalledWith("d-guide");
  });
});
