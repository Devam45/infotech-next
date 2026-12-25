import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import type { TranscriptLine } from "@/ports/IConversationIntelligence";
import { LlmKnowledgeGapFinder, type GenerateGapsFn } from "./LlmKnowledgeGapFinder";

const model = {} as LanguageModel;
const chat = (question: string, answer = "Please ask the owner."): TranscriptLine[] => [
  { role: "user", content: question },
  { role: "assistant", content: answer },
];

function setup(gaps: Array<{ question: string; reason: string; chats: number[] }>) {
  const generate = vi.fn(async (_params: { prompt: string }) => ({ object: { gaps } }));
  const finder = new LlmKnowledgeGapFinder(model, generate as unknown as GenerateGapsFn);
  return { finder, prompt: () => generate.mock.calls[0]![0].prompt };
}

describe("LlmKnowledgeGapFinder", () => {
  it("numbers the chats, lists the known FAQs, and puts the most-asked gap first", async () => {
    const { finder, prompt } = setup([
      { question: "Do you rent laptops?", reason: "deflected", chats: [2] },
      { question: "Do you buy old laptops?", reason: "didn't know", chats: [1, 3, 3] },
    ]);
    const out = await finder.find(
      [chat("sell my old laptop?"), chat("laptop on rent?"), chat("exchange old laptop?")],
      ["Do you offer EMI?"],
    );
    expect(prompt()).toContain("- Do you offer EMI?");
    expect(prompt()).toContain("Chat 2\nCustomer: laptop on rent?");
    expect(out).toEqual({
      chatsRead: 3,
      gaps: [
        { question: "Do you buy old laptops?", reason: "didn't know", chats: 2 },
        { question: "Do you rent laptops?", reason: "deflected", chats: 1 },
      ],
    });
  });

  it("drops a gap that points at no real chat", async () => {
    const { finder } = setup([{ question: "Invented?", reason: "-", chats: [0, 9] }]);
    expect((await finder.find([chat("hi")], []))!.gaps).toEqual([]);
  });

  it("reads only the newest chats that fit one call, and reports how many", async () => {
    const { finder, prompt } = setup([]);
    const many = Array.from({ length: 200 }, (_, i) => chat(`question ${i} ${"x".repeat(200)}`));
    const out = await finder.find(many, []);
    expect(prompt().length).toBeLessThan(16_000);
    expect(prompt()).toContain("question 0 ");
    expect(prompt()).not.toContain("question 199 ");
    expect(out!.chatsRead).toBeGreaterThan(10);
    expect(out!.chatsRead).toBeLessThan(200);
  });

  it("returns null when the model is unavailable", async () => {
    const finder = new LlmKnowledgeGapFinder(
      model,
      vi.fn(async () => {
        throw new Error("quota");
      }) as unknown as GenerateGapsFn,
    );
    expect(await finder.find([chat("hi")], [])).toBeNull();
  });
});
