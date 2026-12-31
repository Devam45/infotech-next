import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import type { ReplyRequest } from "@/ports/IConversationIntelligence";
import { LlmReplyWriter, type GenerateReplyFn } from "./LlmReplyWriter";

const request: ReplyRequest = {
  shopContext: "Open 10 am to 8 pm",
  customer: "Asha",
  need: "Laptop gets hot",
  chat: [{ role: "user", content: `old ${"x".repeat(9_000)} it shuts down` }],
};
const setup = (generate: (p: { prompt: string }) => Promise<{ object: { message: string } }>) => {
  const spy = vi.fn(generate);
  return {
    spy,
    writer: new LlmReplyWriter({} as LanguageModel, spy as unknown as GenerateReplyFn),
  };
};

describe("LlmReplyWriter", () => {
  it("writes from the shop's facts, the request and the end of the chat", async () => {
    const { spy, writer } = setup(async () => ({ object: { message: " Hi Asha " } }));
    expect(await writer.write({ ...request, unsupported: "a free pickup" })).toBe("Hi Asha");
    const { prompt } = spy.mock.calls[0]![0];
    expect(prompt).toContain("Open 10 am to 8 pm");
    expect(prompt).toContain("Laptop gets hot");
    expect(prompt).toContain("it shuts down");
    expect(prompt).not.toContain("old x");
    expect(prompt).toContain("Leave them out: a free pickup");
  });

  it("gives nothing rather than an error when the models are busy or say nothing", async () => {
    const busy = setup(async () => Promise.reject(new Error("429")));
    expect(await busy.writer.write(request)).toBeNull();
    const silent = setup(async () => ({ object: { message: "  " } }));
    expect(await silent.writer.write(request)).toBeNull();
  });
});
