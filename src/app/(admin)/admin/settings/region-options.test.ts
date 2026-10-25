import { describe, expect, it } from "vitest";
import { countryOptions, timeZoneOptions } from "./region-options";

describe("region options", () => {
  it("lists real time zones and keeps the saved one", () => {
    const zones = timeZoneOptions("Asia/Kolkata");
    expect(zones).toContainEqual({ value: "Asia/Kolkata", label: "Asia/Kolkata" });
    expect(zones.length).toBeGreaterThan(300);
    expect(timeZoneOptions("Legacy/Zone")[0]?.value).toBe("Africa/Abidjan");
    expect(timeZoneOptions("Legacy/Zone").some((z) => z.value === "Legacy/Zone")).toBe(true);
  });

  it("names countries in the admin's language and keeps an unknown saved code", () => {
    expect(countryOptions("IN", "en")).toContainEqual({ value: "IN", label: "India (IN)" });
    expect(countryOptions("IN", "hi").find((c) => c.value === "IN")?.label).toBe("भारत (IN)");
    expect(countryOptions("QQ", "en").some((c) => c.value === "QQ")).toBe(true);
    expect(countryOptions("IN", "en").some((c) => c.value === "QQ")).toBe(false);
  });
});
