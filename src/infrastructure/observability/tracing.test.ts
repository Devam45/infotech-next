import { describe, expect, it } from "vitest";
import {
  flushTracesLater,
  isTracingEnabled,
  maskSpanInPlace,
  shouldExportTrace,
  startTurnTrace,
  traceSampleValue,
} from "./tracing";

describe("trace sampling", () => {
  it("always keeps chat traces", () => {
    expect(shouldExportTrace("abc", true, 0)).toBe(true);
  });

  it("samples background traces deterministically per trace id", () => {
    const id = "4bf92f3577b34da6a3ce929d0e0e4736";
    expect(traceSampleValue(id)).toBe(traceSampleValue(id));
    expect(shouldExportTrace(id, false, 1)).toBe(true);
    expect(shouldExportTrace(id, false, 0)).toBe(false);
  });

  it("keeps roughly the configured share of background traces", () => {
    let kept = 0;
    for (let i = 0; i < 2000; i++) {
      if (shouldExportTrace(`${i.toString(16)}f00d${i * 7919}`, false, 0.25)) kept++;
    }
    expect(kept / 2000).toBeGreaterThan(0.18);
    expect(kept / 2000).toBeLessThan(0.32);
  });
});

describe("without Langfuse keys", () => {
  it("is a no-op", async () => {
    expect(isTracingEnabled()).toBe(false);
    const trace = await startTurnTrace({
      name: "chat-turn",
      sessionId: "s",
      tags: [],
      metadata: {},
    });
    expect(trace.traceId).toBeNull();
    expect(trace.run(() => 42)).toBe(42);
    expect(() => trace.end({ ok: true })).not.toThrow();
    expect(() => flushTracesLater()).not.toThrow();
  });
});

describe("PII masking of exported spans", () => {
  it("masks AI SDK prompt, message and tool attributes but keeps ids", () => {
    const span = {
      attributes: {
        "ai.toolCall.args": JSON.stringify({
          customerPhone: "9876543210",
          intent: "gaming laptop",
        }),
        "ai.prompt.messages": JSON.stringify([{ role: "user", content: "call me on 9876543210" }]),
        "gen_ai.request.model": "openai/gpt-oss-120b",
        "session.id": "s-9876543210",
        "ai.usage.inputTokens": 4546,
      } as Record<string, unknown>,
      events: [
        { attributes: { "gen_ai.output": "Sure, mail me at a@b.com" } as Record<string, unknown> },
      ],
    };
    maskSpanInPlace(span);
    expect(JSON.parse(span.attributes["ai.toolCall.args"] as string)).toEqual({
      customerPhone: "[REDACTED]",
      intent: "gaming laptop",
    });
    expect(span.attributes["ai.prompt.messages"]).toContain("[PHONE]");
    expect(span.attributes["ai.prompt.messages"]).not.toContain("9876543210");
    expect(span.attributes["gen_ai.request.model"]).toBe("openai/gpt-oss-120b");
    expect(span.attributes["session.id"]).toBe("s-9876543210");
    expect(span.attributes["ai.usage.inputTokens"]).toBe(4546);
    expect(span.events[0]!.attributes["gen_ai.output"]).toBe("Sure, mail me at [EMAIL]");
  });
});
