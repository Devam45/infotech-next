import { describe, expect, it, vi } from "vitest";
import { simulateReadableStream, type UIMessage } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { AgentOrchestrator } from "../AgentOrchestrator";
import type { ToolDispatcher } from "../ToolDispatcher";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";
import { makeShopSettings } from "@/test-utils/fixtures";
import { MultiAgentOrchestrator, TRANSFER_TOOL } from "./MultiAgentOrchestrator";
import { TurnMetricsCollector } from "../turn-metrics";

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 5, text: 5, reasoning: 0 },
};

type Part = Record<string, unknown>;

const textParts = (text: string): Part[] => [
  { type: "stream-start", warnings: [] },
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta: text },
  { type: "text-end", id: "t" },
  { type: "finish", usage, finishReason: { unified: "stop", raw: "stop" } },
];

const transferParts = (to: string): Part[] => [
  { type: "stream-start", warnings: [] },
  {
    type: "tool-call",
    toolCallId: "call-1",
    toolName: TRANSFER_TOOL,
    input: JSON.stringify({ specialist: to, reason: "repair need" }),
  },
  { type: "finish", usage, finishReason: { unified: "tool-calls", raw: "tool_calls" } },
];

/** A model that plays back one scripted response per call. */
function scriptedModel(script: Part[][]) {
  const calls: Array<{ system?: string; tools: string[] }> = [];
  const model = new MockLanguageModelV4({
    doStream: async (options) => {
      const system = options.prompt.find((m) => m.role === "system");
      calls.push({
        system: system && typeof system.content === "string" ? system.content : undefined,
        tools: (options.tools ?? []).map((t) => t.name),
      });
      const parts = script.shift() ?? textParts("(no script)");
      return { stream: simulateReadableStream({ chunks: parts as never }) };
    },
  });
  return { model, calls };
}

function setup(route: string, script: Part[][]) {
  const { model, calls } = scriptedModel(script);
  const base = new AgentOrchestrator({
    model,
    languageDetector: {
      detect: vi.fn(async () => ({ language: "en" as const, confidence: 0.9 })),
    } as unknown as ILanguageDetector,
    toolDispatcher: {
      guidesFor: vi.fn(async () => null),
      queryKnowledge: vi.fn(),
      searchInventory: vi.fn(),
      createLead: vi.fn(),
      createTicket: vi.fn(),
    } as unknown as ToolDispatcher,
    getShopSettings: async () => makeShopSettings(),
  });
  const generateObject = vi.fn(async () => ({ object: { specialist: route, reason: "r" } }));
  const multi = new MultiAgentOrchestrator({
    base,
    model,
    routerModel: model,
    generateObject: generateObject as never,
  });
  return { multi, calls, generateObject };
}

const user = (text: string) =>
  ({ id: "u1", role: "user", parts: [{ type: "text", text }] }) as UIMessage;

describe("MultiAgentOrchestrator", () => {
  it("routes to one specialist, which only gets its own tools", async () => {
    const { multi, calls } = setup("sales", [textParts("We have the Acer Nitro V 15.")]);
    const turn = await multi.process({ messages: [user("gaming laptop?")], conversationId: null });
    const out = await turn.result.collect();

    expect(out.text).toBe("We have the Acer Nitro V 15.");
    expect(turn.agentMode).toBe("multi");
    expect(turn.agentRoute()).toBe("sales");
    expect(calls[0]!.tools.sort()).toEqual(
      ["ask_choices", "create_lead", "query_knowledge", "search_inventory", TRANSFER_TOOL].sort(),
    );
    expect(calls[0]!.system).toContain("You are the Sales advisor");
  });

  it("counts the questions it asks to tap as its answer, and stops there", async () => {
    const input = { questions: [{ question: "Which use?", options: ["College", "Gaming"] }] };
    const { multi, calls } = setup("sales", [
      [
        { type: "stream-start", warnings: [] },
        {
          type: "tool-call",
          toolCallId: "call-1",
          toolName: "ask_choices",
          input: JSON.stringify(input),
        },
        { type: "finish", usage, finishReason: { unified: "tool-calls", raw: "tool_calls" } },
      ],
    ]);
    const turn = await multi.process({ messages: [user("help me choose")], conversationId: null });
    const out = await turn.result.collect();

    expect(out.text).toBe("Which use? (College / Gaming)");
    expect(out.tools).toEqual(["ask_choices"]);
    expect(calls).toHaveLength(1);
  });

  it("hands off mid-turn and the next specialist continues the same reply", async () => {
    const { multi, calls } = setup("sales", [
      transferParts("repair"),
      textParts("A cracked hinge is usually ₹1,500–₹3,000 to fix."),
    ]);
    const turn = await multi.process({
      messages: [user("my laptop hinge broke")],
      conversationId: null,
    });
    const out = await turn.result.collect();

    expect(out.text).toBe("A cracked hinge is usually ₹1,500–₹3,000 to fix.");
    expect(out.tools).toEqual([]); // the transfer itself is not a business tool
    expect(turn.agentRoute()).toBe("sales>repair");
    expect(calls[1]!.system).toContain("You are the Repair diagnostician");
    // Only one handoff per turn: the second specialist cannot transfer again.
    expect(calls[1]!.tools).not.toContain(TRANSFER_TOOL);
  });

  it("streams a handoff as ONE assistant message to the browser, with metrics", async () => {
    const { multi } = setup("sales", [transferParts("repair"), textParts("Repair answer.")]);
    const metrics = new TurnMetricsCollector();
    const turn = await multi.process({
      messages: [user("hinge broke")],
      conversationId: null,
      metrics,
    });
    let ended: { isAborted: boolean; responseMessage: UIMessage } | null = null;
    const res = turn.result.toUIMessageStreamResponse({
      originalMessages: [user("hinge broke")],
      generateMessageId: () => "reply-1",
      onEnd: (e) => {
        ended = e;
      },
      onError: () => "err",
    });
    const body = await res.text();
    expect(body.match(/"type":"start"/g)).toHaveLength(1);
    expect(body.match(/"type":"finish"/g)).toHaveLength(1);
    const streamedText = [...body.matchAll(/"delta":"([^"]*)"/g)].map((m) => m[1]).join("");
    expect(streamedText).toBe("Repair answer.");
    expect(ended!.responseMessage.id).toBe("reply-1");
    expect(metrics.finish().stepCount).toBe(2);
  });

  it("falls back to the general specialist when routing fails", async () => {
    const { multi, generateObject } = setup("sales", [textParts("We open at 10 am.")]);
    generateObject.mockRejectedValueOnce(new Error("quota"));
    const turn = await multi.process({ messages: [user("timings?")], conversationId: null });
    await turn.result.collect();
    expect(turn.agentRoute()).toBe("general");
  });
});
