import { describe, expect, it } from "vitest";
import { knowledgeText } from "./price-passages";

const OPEN = "<!-- price -->";
const CLOSE = "<!-- /price -->";

describe("knowledgeText", () => {
  const text = `Ink tanks are cheap to run. ${OPEN}A bottle costs ₹400 to ₹700. ${CLOSE}It prints 4,000 pages.`;

  it("keeps the price passages and drops only the markers normally", () => {
    expect(knowledgeText(text, false)).toBe(
      "Ink tanks are cheap to run. A bottle costs ₹400 to ₹700. It prints 4,000 pages.",
    );
  });

  it("drops the price passages while prices are on request", () => {
    expect(knowledgeText(text, true)).toBe("Ink tanks are cheap to run. It prints 4,000 pages.");
  });

  it("handles a chunk that starts inside a passage, as overlapping chunks do", () => {
    const chunk = `₹6,500. ${CLOSE}Plug it in once a week.`;
    expect(knowledgeText(chunk, true)).toBe("Plug it in once a week.");
    expect(knowledgeText(chunk, false)).toBe("₹6,500. Plug it in once a week.");
  });

  it("handles a chunk that ends inside a passage", () => {
    expect(knowledgeText(`Small speakers are enough. ${OPEN}They cost ₹1,500`, true)).toBe(
      "Small speakers are enough.",
    );
  });

  it("ignores a marker cut in half where an overlapping chunk begins", () => {
    const chunk = `price -->₹4,000-6,500${CLOSE}. Plug it in.`;
    expect(knowledgeText(chunk, true)).toBe(". Plug it in.");
    expect(knowledgeText(chunk, false)).toBe("₹4,000-6,500. Plug it in.");
  });
});
