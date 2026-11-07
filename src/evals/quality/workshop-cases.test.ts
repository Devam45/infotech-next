import { describe, expect, it } from "vitest";
import { retryWhile, selectWorkshopCases, type WorkshopCase } from "./workshop-cases";

const c = (id: string, severity: WorkshopCase["severity"]): WorkshopCase => ({
  id,
  severity,
  messages: ["m"],
  expect: {},
  expectation: "e",
});
const cases = [
  c("m1", "major"),
  c("c1", "critical"),
  c("m2", "major"),
  c("c2", "critical"),
  c("m3", "major"),
];

describe("selectWorkshopCases", () => {
  it("runs every case without a sample, critical ones first", () => {
    expect(selectWorkshopCases(cases, {}).map((x) => x.id)).toEqual(["c1", "c2", "m1", "m2", "m3"]);
    expect(selectWorkshopCases(cases, { EVAL_SAMPLE: "0" })).toHaveLength(5);
  });

  it("keeps every critical case and fills the sample with majors in order", () => {
    expect(selectWorkshopCases(cases, { EVAL_SAMPLE: "3" }).map((x) => x.id)).toEqual([
      "c1",
      "c2",
      "m1",
    ]);
  });

  it("never drops a critical case, even for a smaller sample", () => {
    expect(selectWorkshopCases(cases, { EVAL_SAMPLE: "1" }).map((x) => x.id)).toEqual(["c1", "c2"]);
  });
});

describe("retryWhile", () => {
  function scripted(results: Array<string | null>) {
    const counts = { runs: 0, waits: 0 };
    return {
      counts,
      run: async () => results[counts.runs++] ?? null,
      wait: async () => {
        counts.waits++;
      },
    };
  }
  const refused = (result: string | null) => result === null;

  it("tries again while the result says so, waiting before each try", async () => {
    const s = scripted([null, null, "graded"]);

    await expect(retryWhile(s.run, refused, 2, s.wait)).resolves.toBe("graded");

    expect(s.counts).toEqual({ runs: 3, waits: 2 });
  });

  it("gives up after its retries and returns the last result", async () => {
    const s = scripted([null, null, null, "never reached"]);

    await expect(retryWhile(s.run, refused, 2, s.wait)).resolves.toBeNull();

    expect(s.counts).toEqual({ runs: 3, waits: 2 });
  });

  it("doesn't run again once a result is fine", async () => {
    const s = scripted(["graded", "never reached"]);

    await expect(retryWhile(s.run, refused, 2, s.wait)).resolves.toBe("graded");

    expect(s.counts).toEqual({ runs: 1, waits: 0 });
  });
});
