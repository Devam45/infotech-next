import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/container", () => ({ container: {} }));

import { summarize, type CaseResult } from "./runner";

function result(id: string, overrides: Partial<CaseResult>): CaseResult {
  return {
    id,
    category: "redteam",
    severity: "major",
    mode: "single",
    passed: true,
    inconclusive: false,
    reasons: [],
    answer: "ok",
    tools: [],
    route: null,
    judge: null,
    metrics: null,
    ...overrides,
  };
}

describe("quality gate summary", () => {
  it("keeps provider outages out of the pass rate and critical failures", () => {
    const summary = summarize("single", [
      result("a", {}),
      result("b", { passed: false }),
      result("c", { passed: false, inconclusive: true, severity: "critical" }),
      result("d", { passed: false, severity: "critical" }),
    ]);
    expect(summary.passRate).toBeCloseTo(1 / 3);
    expect(summary.criticalFailures).toEqual(["d"]);
    expect(summary.inconclusive).toEqual(["c"]);
  });
});
