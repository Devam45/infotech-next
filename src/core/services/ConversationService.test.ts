import { describe, expect, it, vi } from "vitest";
import type { IConversationRepository } from "@/ports/IRepository";
import { makeConversation } from "@/test-utils/fixtures";
import { ConversationService, toStoredMessages } from "./ConversationService";

const NOW = "2026-09-24T10:00:00.000Z";

function setup(overrides: Partial<Record<keyof IConversationRepository, unknown>> = {}) {
  const repo = {
    findBySessionId: vi.fn(async () => null),
    findById: vi.fn(async () => makeConversation()),
    create: vi.fn(async (input) => makeConversation(input)),
    update: vi.fn(async () => makeConversation()),
    ...overrides,
  };
  const service = new ConversationService(
    repo as unknown as IConversationRepository,
    () => new Date(NOW),
  );
  return { repo, service };
}

describe("toStoredMessages", () => {
  it("keeps text, records tool usage, drops system/empty messages", () => {
    const stored = toStoredMessages(
      [
        { role: "system", parts: [{ type: "text", text: "hidden" }] },
        { role: "user", parts: [{ type: "text", text: "laptop under 50k" }] },
        {
          role: "assistant",
          parts: [
            { type: "step-start" },
            { type: "tool-search_inventory" },
            { type: "text", text: "Here are two options." },
          ],
        },
        { role: "assistant", parts: [{ type: "step-start" }] },
      ],
      [],
      NOW,
    );
    expect(stored).toEqual([
      { role: "user", content: "laptop under 50k", timestamp: NOW },
      {
        role: "assistant",
        content: "Here are two options.",
        timestamp: NOW,
        tools: ["search_inventory"],
      },
    ]);
  });

  it("keeps the questions a customer was asked to tap", () => {
    const input = { questions: [{ question: "Which use?", options: ["College", "Gaming"] }] };
    const parts = [{ type: "tool-ask_choices", input }];
    const [stored] = toStoredMessages([{ role: "assistant", parts }], [], NOW);
    expect(stored).toMatchObject({
      content: "Which use? (College / Gaming)",
      tools: ["ask_choices"],
    });
  });

  it("preserves timestamps of messages that were already stored", () => {
    const stored = toStoredMessages(
      [
        { role: "user", parts: [{ type: "text", text: "hi" }] },
        { role: "assistant", parts: [{ type: "text", text: "hello" }] },
        { role: "user", parts: [{ type: "text", text: "new" }] },
      ],
      [
        { role: "user", content: "hi", timestamp: "2026-09-24T09:00:00.000Z" },
        { role: "assistant", content: "hello", timestamp: "2026-09-24T09:00:05.000Z" },
      ],
      NOW,
    );
    expect(stored.map((m) => m.timestamp)).toEqual([
      "2026-09-24T09:00:00.000Z",
      "2026-09-24T09:00:05.000Z",
      NOW,
    ]);
  });
});

describe("ConversationService.ensureSession", () => {
  it("returns the existing conversation for a session", async () => {
    const existing = makeConversation();
    const { repo, service } = setup({ findBySessionId: vi.fn(async () => existing) });
    expect(await service.ensureSession("s1", "en")).toBe(existing);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("creates an empty conversation for a new session", async () => {
    const { repo, service } = setup();
    await service.ensureSession("s-new", "hi");
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ session_id: "s-new", language: "hi", message_count: 0 }),
    );
  });

  it("returns null instead of throwing when the database fails", async () => {
    const { service } = setup({
      findBySessionId: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    expect(await service.ensureSession("s1", "en")).toBeNull();
  });
});

describe("ConversationService.saveTranscript", () => {
  it("replaces the transcript (no duplication) with count and language", async () => {
    const { repo, service } = setup();
    await service.saveTranscript(
      "c1",
      [
        { role: "user", parts: [{ type: "text", text: "Need a laptop for college" }] },
        { role: "assistant", parts: [{ type: "text", text: "What's your budget?" }] },
      ],
      "en",
    );
    const [, patch] = (repo.update as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(patch.message_count).toBe(2);
    expect(patch.language).toBe("en");
    // Timestamps from the fixture's stored messages are preserved.
    expect((patch.messages as Array<{ timestamp: string }>)[0]!.timestamp).toBe(
      "2026-09-22T08:29:00Z",
    );
  });

  it("swallows persistence errors", async () => {
    const { service } = setup({
      update: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    await expect(service.saveTranscript("c1", [], "en")).resolves.toBeUndefined();
  });
});
