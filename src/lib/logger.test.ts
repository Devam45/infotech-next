import { afterEach, describe, expect, it, vi } from "vitest";

describe("setLogSink", () => {
  afterEach(() => vi.restoreAllMocks());

  // Next bundles instrumentation.ts (which sets the sink) apart from the
  // routes, so each side gets its own copy of the logger module.
  it("receives warnings logged through another copy of the module", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const startup = await import("./logger");
    vi.resetModules();
    const route = await import("./logger");
    expect(route.logger).not.toBe(startup.logger);

    const sink = vi.fn();
    startup.setLogSink(sink);
    route.logger.warn("model failover", { from: "a" });
    expect(sink).toHaveBeenCalledWith("warn", "model failover", { from: "a" });

    startup.setLogSink(null);
    route.logger.warn("after");
    expect(sink).toHaveBeenCalledTimes(1);
  });
});
