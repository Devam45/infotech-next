import { describe, expect, it } from "vitest";
import { summary } from "./summary";

describe("summary", () => {
  it("keeps short text as it is", () => {
    expect(summary("  Fast laptop.  ", 120)).toBe("Fast laptop.");
    expect(summary(null, 120)).toBe("");
  });

  it("cuts at a word boundary and adds an ellipsis, never mid-word", () => {
    const out = summary(
      "Strong 1080p gaming performance at this price point. 15.6 inch display",
      60,
    );
    expect(out).toBe("Strong 1080p gaming performance at this price point. 15.6…");
    expect(out.length).toBeLessThanOrEqual(60);
  });

  it("drops trailing punctuation before the ellipsis", () => {
    expect(summary("Core i5, RTX 3050, 16 GB RAM, fast SSD", 20)).toBe("Core i5, RTX 3050…");
  });

  it("still cuts text with no spaces", () => {
    expect(summary("a".repeat(30), 10)).toBe(`${"a".repeat(9)}…`);
  });
});
