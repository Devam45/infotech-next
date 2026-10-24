import { describe, expect, it } from "vitest";
import {
  addressLines,
  isAllowedAnswerLink,
  mapsEmbedUrl,
  mapsSearchUrl,
  splitWordmark,
  telUrl,
  whatsappUrl,
} from "./shop";

const address = {
  address_street: "Shop 1, Test Road, Near Bank",
  address_locality: "Testnagar",
  address_region: "Maharashtra",
  postal_code: "400001",
};

describe("shop helpers", () => {
  it("builds WhatsApp links with encoded messages", () => {
    expect(whatsappUrl("+91 90000 00001", "Hi & hello")).toBe(
      "https://wa.me/919000000001?text=Hi%20%26%20hello",
    );
    expect(whatsappUrl("+919000000001")).toBe("https://wa.me/919000000001");
  });

  it("builds tel links preserving the international prefix", () => {
    expect(telUrl("+91 90000 00001")).toBe("tel:+919000000001");
    expect(telUrl("0251-2801545")).toBe("tel:02512801545");
  });

  it("splits the street on commas and appends locality", () => {
    expect(addressLines(address)).toEqual([
      "Shop 1",
      "Test Road",
      "Near Bank",
      "Testnagar, Maharashtra 400001",
    ]);
  });

  it("prefers coordinates for the embedded map", () => {
    expect(mapsEmbedUrl("Shop", address, { latitude: 19.1, longitude: 73.1 })).toContain(
      "q=19.1%2C73.1",
    );
    expect(mapsEmbedUrl("Shop", address, { latitude: null, longitude: null })).toContain(
      "Testnagar",
    );
  });

  it("splits a wordmark into lead word and remainder", () => {
    expect(splitWordmark("Infotech Systems")).toEqual(["Infotech", "Systems"]);
    expect(splitWordmark("Solo")).toEqual(["Solo", ""]);
  });
});

describe("isAllowedAnswerLink", () => {
  it("allows the links this app builds itself", () => {
    expect(isAllowedAnswerLink(whatsappUrl("+919000000001", "hi"))).toBe(true);
    expect(isAllowedAnswerLink(mapsSearchUrl("Shop", address))).toBe(true);
    expect(isAllowedAnswerLink(telUrl("+91 90000 00001"))).toBe(true);
    expect(isAllowedAnswerLink("mailto:owner@example.com")).toBe(true);
  });

  it("allows pages on this site, relative or absolute", () => {
    expect(isAllowedAnswerLink("/inventory/abc")).toBe(true);
    expect(isAllowedAnswerLink("https://infotechsys.in/faq", "infotechsys.in")).toBe(true);
  });

  it("keeps every other host, scheme or look-alike as plain text", () => {
    expect(isAllowedAnswerLink("https://evil.example/pay")).toBe(false);
    expect(isAllowedAnswerLink("https://wa.me.evil.example/x")).toBe(false);
    expect(isAllowedAnswerLink("https://www.google.com/url?q=https://evil.example")).toBe(false);
    expect(isAllowedAnswerLink("http://wa.me/919000000001")).toBe(false);
    expect(isAllowedAnswerLink("//evil.example")).toBe(false);
    expect(isAllowedAnswerLink("javascript:alert(1)")).toBe(false);
    expect(isAllowedAnswerLink("https://infotechsys.in/faq")).toBe(false);
  });
});
