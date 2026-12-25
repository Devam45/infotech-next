import { describe, expect, it, vi } from "vitest";
import { SemanticCacheService } from "./SemanticCacheService";
import type { ICacheJudge, ISemanticCacheRepository } from "@/ports/ISemanticCache";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";

function setup(opts: { fits?: boolean[]; reusable?: boolean; enabled?: boolean } = {}) {
  const repo = {
    match: vi.fn(async () => [
      {
        id: "c1",
        question: "Do you offer EMI?",
        answer: "Yes, EMI on cards above ₹10,000.",
        similarity: 0.95,
      },
      { id: "c2", question: "EMI options?", answer: "EMI via Bajaj Finserv.", similarity: 0.93 },
    ]),
    insert: vi.fn(async () => undefined),
    recordHit: vi.fn(async () => undefined),
    clear: vi.fn(async () => undefined),
    deleteExpired: vi.fn(async () => 3),
  } satisfies ISemanticCacheRepository;
  const fits = [...(opts.fits ?? [true])];
  const judge = {
    fits: vi.fn(async () => fits.shift() ?? false),
    isReusable: vi.fn(async () => opts.reusable ?? true),
  } satisfies ICacheJudge;
  const embeddings = {
    embed: vi.fn(async () => [0.1, 0.2]),
    embedBatch: vi.fn(),
  } as unknown as IEmbeddingProvider;
  const service = new SemanticCacheService(
    repo,
    judge,
    embeddings,
    { enabled: opts.enabled ?? true, ttlHours: 72, minSimilarity: 0.9 },
    () => new Date("2026-09-24T10:00:00Z"),
  );
  return { repo, judge, embeddings, service };
}

describe("SemanticCacheService.lookup", () => {
  it("returns the first candidate the AI check accepts and counts the hit", async () => {
    const { service, repo, judge } = setup({ fits: [false, true] });
    const hit = await service.lookup("EMI milega kya?", "hi");
    expect(hit).toEqual({ id: "c2", answer: "EMI via Bajaj Finserv.", similarity: 0.93 });
    expect(repo.match).toHaveBeenCalledWith([0.1, 0.2], "hi", 0.9, 3);
    expect(judge.fits).toHaveBeenCalledTimes(2);
    expect(repo.recordHit).toHaveBeenCalledWith("c2");
  });

  it("returns null when no candidate fits", async () => {
    const { service, repo } = setup({ fits: [false, false] });
    expect(await service.lookup("EMI?", "en")).toBeNull();
    expect(repo.recordHit).not.toHaveBeenCalled();
  });

  it("does nothing when disabled, and never throws on failures", async () => {
    const off = setup({ enabled: false });
    expect(await off.service.lookup("EMI?", "en")).toBeNull();
    expect(off.embeddings.embed).not.toHaveBeenCalled();

    const broken = setup();
    broken.repo.match.mockRejectedValueOnce(new Error("db down"));
    expect(await broken.service.lookup("EMI?", "en")).toBeNull();
  });
});

describe("SemanticCacheService.offer", () => {
  const answer = "Yes — EMI is available on most cards above ₹10,000.";

  it("stores reusable knowledge-base answers with a TTL", async () => {
    const { service, repo } = setup();
    const stored = await service.offer({
      question: "Do you offer EMI?",
      answer,
      language: "en",
      messageId: "m1",
      tools: ["query_knowledge"],
    });
    expect(stored).toBe(true);
    expect(repo.insert).toHaveBeenCalledWith({
      language: "en",
      question: "Do you offer EMI?",
      answer,
      embedding: [0.1, 0.2],
      source_message_id: "m1",
      expires_at: "2026-09-27T10:00:00.000Z",
    });
  });

  it("never caches answers that used live stock, leads or tickets", async () => {
    const { service, judge, repo } = setup();
    for (const tool of [
      "search_inventory",
      "create_lead",
      "create_ticket",
      "check_repair_status",
    ]) {
      expect(
        await service.offer({
          question: "q?",
          answer,
          language: "en",
          messageId: null,
          tools: [tool],
        }),
      ).toBe(false);
    }
    expect(judge.isReusable).not.toHaveBeenCalled();
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("respects the AI reusability check (e.g. time-dependent answers)", async () => {
    const { service, repo } = setup({ reusable: false });
    expect(
      await service.offer({
        question: "Open now?",
        answer: "We're closed right now, open at 10.",
        language: "en",
        messageId: null,
        tools: [],
      }),
    ).toBe(false);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("skips trivial or oversized answers", async () => {
    const { service, judge } = setup();
    expect(
      await service.offer({
        question: "hi",
        answer: "Hello!",
        language: "en",
        messageId: null,
        tools: [],
      }),
    ).toBe(false);
    expect(
      await service.offer({
        question: "q",
        answer: "x".repeat(9000),
        language: "en",
        messageId: null,
        tools: [],
      }),
    ).toBe(false);
    expect(judge.isReusable).not.toHaveBeenCalled();
  });
});

describe("SemanticCacheService.clear", () => {
  it("never throws", async () => {
    const { service, repo } = setup();
    repo.clear.mockRejectedValueOnce(new Error("x"));
    await expect(service.clear()).resolves.toBeUndefined();
  });
});
