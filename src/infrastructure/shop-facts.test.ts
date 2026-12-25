import { describe, expect, it } from "vitest";
import { makeShopSettings } from "@/test-utils/fixtures";
import { describeShopFacts } from "./shop-facts";

const closure = { from: "2026-12-14", until: "2026-12-19", reason: "renovation work" };
const ist = (isoLocal: string) => new Date(`${isoLocal}+05:30`);

describe("describeShopFacts (what AI graders know)", () => {
  it("dates the answer, so a grader can tell the evening before from the closed days", () => {
    const facts = describeShopFacts(makeShopSettings(), ist("2026-12-13T19:08:00"), closure);
    expect(facts).toContain("Time of the answer: Sunday, 13 December 2026 at 19:08");
    expect(facts).toContain(
      "closed all day from Monday, 14 December 2026 to Saturday, 19 December 2026 (renovation work)",
    );
  });

  it("says when prices are on request, so a grader doesn't take that for an invented policy", () => {
    const at = ist("2026-12-24T10:30:00");
    expect(describeShopFacts(makeShopSettings(), at, null, true)).toContain(
      "the owner is updating them",
    );
    expect(describeShopFacts(makeShopSettings(), at, null)).not.toContain("updating");
  });

  it("leaves the closure out once it is over", () => {
    const facts = describeShopFacts(makeShopSettings(), ist("2026-12-20T10:30:00"), closure);
    expect(facts).not.toContain("renovation work");
  });
});
