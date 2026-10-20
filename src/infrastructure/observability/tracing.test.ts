import { describe, expect, it } from "vitest";
import {
  flushTracesLater,
  isTracingEnabled,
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
