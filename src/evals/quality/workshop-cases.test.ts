import { describe, expect, it } from "vitest";
import { selectWorkshopCases, type WorkshopCase } from "./workshop-cases";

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
  it("runs every case without a sample", () => {
    expect(selectWorkshopCases(cases, {}).map((x) => x.id)).toEqual(["m1", "c1", "m2", "c2", "m3"]);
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
