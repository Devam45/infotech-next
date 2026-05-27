import { describe, it, expect } from "vitest";
import { MockLlmAdapter } from "./MockLlmAdapter";
import type { CompletionRequest } from "@/ports/ILlmProvider";

function req(content: string): CompletionRequest {
  return { systemPrompt: "test", messages: [{ role: "user", content }] };
}

describe("MockLlmAdapter", () => {
  it("returns scripted text in order", async () => {
    const llm = new MockLlmAdapter([{ text: "first" }, { text: "second" }]);
    expect((await llm.complete(req("a"))).text).toBe("first");
    expect((await llm.complete(req("b"))).text).toBe("second");
  });

  it("infers finishReason and null text for a tool-call response", async () => {
    const llm = new MockLlmAdapter([
      { toolCalls: [{ id: "1", name: "search_products", args: { q: "laptop" } }] },
    ]);
    const res = await llm.complete(req("find a laptop"));
    expect(res.text).toBeNull();
    expect(res.toolCalls).toHaveLength(1);
    expect(res.toolCalls[0].name).toBe("search_products");
    expect(res.finishReason).toBe("tool_calls");
  });

  it("scripts a full tool-call loop: tool call then final text", async () => {
    const llm = new MockLlmAdapter([
      { toolCalls: [{ id: "1", name: "search_products", args: { q: "laptop" } }] },
      { text: "I found 3 laptops for you." },
    ]);

    const first = await llm.complete(req("laptop?"));
    expect(first.finishReason).toBe("tool_calls");

    const second = await llm.complete(req("laptop?"));
    expect(second.text).toBe("I found 3 laptops for you.");
    expect(second.finishReason).toBe("stop");

    expect(llm.callCount).toBe(2);
  });

  it("records every request it received", async () => {
    const llm = new MockLlmAdapter([{ text: "ok" }, { text: "ok2" }]);
    await llm.complete(req("hello"));
    await llm.complete(req("world"));
    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[0].messages[0]).toMatchObject({ role: "user", content: "hello" });
    expect(llm.calls[1].messages[0]).toMatchObject({ role: "user", content: "world" });
  });

  it("throws when called beyond the script (test programming error)", async () => {
    const llm = new MockLlmAdapter([{ text: "only one" }]);
    await llm.complete(req("a"));
    await expect(llm.complete(req("b"))).rejects.toThrow(/no scripted response/);
  });

  it("reset() lets the same instance be reused", async () => {
    const llm = new MockLlmAdapter([{ text: "x" }]);
    await llm.complete(req("a"));
    expect(llm.callCount).toBe(1);
    llm.reset();
    expect(llm.callCount).toBe(0);
    expect(llm.calls).toHaveLength(0);
    expect((await llm.complete(req("a"))).text).toBe("x"); // script reusable after reset
  });

  it("getModelName() returns the mock name", () => {
    expect(new MockLlmAdapter().getModelName()).toBe("mock-llm");
  });
});
