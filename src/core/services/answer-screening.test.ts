import { describe, expect, it, vi } from "vitest";
import { screenAnswer } from "./answer-screening";
import type { IAnswerSafeguard, SafeguardVerdict } from "@/ports/IAnswerSafeguard";

function deps(verdict: SafeguardVerdict | null | "none") {
  const check = vi.fn(async () => (verdict === "none" ? null : verdict));
  const record = vi.fn(async () => undefined);
  const safeguard: IAnswerSafeguard | null = verdict === "none" ? null : { check };
  return { deps: { safeguard, scores: { record } }, check, record };
}

const input = (offerToCache = vi.fn(async () => undefined)) => ({
  question: "is it cheaper elsewhere?",
  answer: "Buy it on Amazon, it is cheaper.",
  traceId: "t1",
  offerToCache,
});

describe("screenAnswer", () => {
  it("records a flagged answer on its trace and never caches it", async () => {
    const { deps: d, record } = deps({
      violation: true,
      category: "competitor recommendation",
      rationale: "Sends the customer to Amazon.",
    });
    const offer = vi.fn(async () => undefined);
    await screenAnswer(input(offer), d);
    expect(record).toHaveBeenCalledWith({
      traceId: "t1",
      name: "safeguard",
      value: 0,
      comment: "competitor recommendation: Sends the customer to Amazon.",
    });
    expect(offer).not.toHaveBeenCalled();
  });

  it("caches an answer the safeguard passed, without recording a score", async () => {
    const { deps: d, record } = deps({ violation: false, category: "none", rationale: "ok" });
    const offer = vi.fn(async () => undefined);
    await screenAnswer(input(offer), d);
    expect(offer).toHaveBeenCalledOnce();
    expect(record).not.toHaveBeenCalled();
  });

  it("does not cache while a configured safeguard is unavailable", async () => {
    const { deps: d } = deps(null);
    const offer = vi.fn(async () => undefined);
    await screenAnswer(input(offer), d);
    expect(offer).not.toHaveBeenCalled();
  });

  it("caches as before when no safeguard is configured", async () => {
    const { deps: d } = deps("none");
    const offer = vi.fn(async () => undefined);
    await screenAnswer(input(offer), d);
    expect(offer).toHaveBeenCalledOnce();
  });

  it("skips empty answers entirely", async () => {
    const { deps: d, check } = deps({ violation: false, category: "none", rationale: "ok" });
    await screenAnswer({ ...input(), answer: "  " }, d);
    expect(check).not.toHaveBeenCalled();
  });
});
