import { describe, expect, it } from "vitest";
import { localePath, splitLocalePath } from "./config";

describe("language addresses", () => {
  it.each([
    ["/hi", "hi", "/"],
    ["/hi/faq", "hi", "/faq"],
    ["/mr/inventory/123", "mr", "/inventory/123"],
    ["/", null, "/"],
    ["/faq", null, "/faq"],
    // English has no prefix, and a word that only starts like a language is a page.
    ["/en/faq", null, "/en/faq"],
    ["/history", null, "/history"],
  ])("reads %s", (pathname, locale, path) => {
    expect(splitLocalePath(pathname)).toEqual({ locale, path });
  });

  it("builds them", () => {
    expect(localePath("en", "/faq")).toBe("/faq");
    expect(localePath("hi", "/faq")).toBe("/hi/faq");
    expect(localePath("mr", "/")).toBe("/mr");
  });
});
