import { afterEach, describe, expect, it, vi } from "vitest";
import { logger, setLogSink } from "@/lib/logger";
import { registerErrorLog, scrub, toErrorLogEntry } from "./error-log";

afterEach(() => setLogSink(null));

describe("toErrorLogEntry", () => {
  it("keeps the error text and routing facts, masking emails and phone numbers", () => {
    const entry = toErrorLogEntry(
      "warn",
      "model failover",
      {
        from: "groq:openai/gpt-oss-120b",
        err: new Error("Rate limit reached for owner@example.com, retry +91 98202 61344"),
        customerPhone: "+919820261344",
        message: "my name is Asha, call me",
      },
      "abc123",
    );
    expect(entry).toEqual({
      level: "warn",
      message: "model failover",
      detail:
        "err: Rate limit reached for [email], retry [number] · from: groq:openai/gpt-oss-120b",
      release: "abc123",
    });
  });

  it("stores no detail when the context has nothing on the allow-list", () => {
    expect(toErrorLogEntry("error", "boom", { customerName: "Asha" }, null).detail).toBeNull();
  });

  it("masks phone-like numbers but keeps short codes", () => {
    expect(scrub("HTTP 429 for 9820261344")).toBe("HTTP 429 for [number]");
  });
});

describe("registerErrorLog", () => {
  it("records warnings and errors from the logger, not info", async () => {
    const record = vi.fn(async () => {});
    registerErrorLog({ record, summarize: vi.fn() }, "rel");
    logger.info("routine");
    logger.warn("model failover", { reason: "timeout" });
    logger.error("chat failed", { err: new Error("x") });
    expect(record).toHaveBeenCalledTimes(2);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        level: "warn",
        message: "model failover",
        detail: "reason: timeout",
      }),
    );
  });

  it("caps entries per minute and never throws when storage fails", async () => {
    let t = 0;
    const record = vi.fn(async () => {
      throw new Error("db down");
    });
    registerErrorLog({ record, summarize: vi.fn() }, null, () => t);
    for (let i = 0; i < 40; i++) logger.error("crash loop");
    expect(record).toHaveBeenCalledTimes(30);
    t = 61_000;
    logger.error("crash loop");
    expect(record).toHaveBeenCalledTimes(31);
  });
});
