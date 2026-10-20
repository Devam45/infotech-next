import { describe, expect, it } from "vitest";
import { maskPII, maskText } from "./pii-mask";

describe("maskText", () => {
  it.each([
    ["call me on 9876500001", "call me on [PHONE]"],
    ["+91 98765 00001 please", "[PHONE] please"],
    ["number 098765-00001", "number [PHONE]"],
    ["919876500001", "[PHONE]"],
    ["shop 0251-2801545", "shop [PHONE]"],
    ["mail a.b+c@example.co.in now", "mail [EMAIL] now"],
  ])("%s", (input, expected) => {
    expect(maskText(input)).toBe(expected);
  });

  it("leaves prices, years, model numbers and short numbers alone", () => {
    const text = "HP Victus 15 costs ₹72,000–₹76,000; founded 2010; RTX 3050 6GB; order 12345";
    expect(maskText(text)).toBe(text);
  });
});

describe("maskPII", () => {
  it("redacts person fields by key and masks nested strings", () => {
    expect(
      maskPII({
        toolName: "create_lead",
        args: { customer_name: "Asha", phone: "9876500001", interest: "laptop, call 9876500002" },
        products: [{ name: "Dell Inspiron 15" }],
      }),
    ).toEqual({
      toolName: "create_lead",
      args: { customer_name: "[REDACTED]", phone: "[REDACTED]", interest: "laptop, call [PHONE]" },
      products: [{ name: "Dell Inspiron 15" }],
    });
  });

  it("masks inside JSON-encoded strings (how AI SDK spans carry prompts)", () => {
    const span = JSON.stringify([
      { role: "user", content: "mera number 98765 00001 hai" },
      { role: "tool", content: { customerName: "Ravi" } },
    ]);
    const masked = JSON.parse(maskPII(span)) as Array<{ content: unknown }>;
    expect(masked[0]!.content).toBe("mera number [PHONE] hai");
    expect(masked[1]!.content).toEqual({ customerName: "[REDACTED]" });
  });

  it("keeps non-string values and empty sensitive fields", () => {
    expect(maskPII({ phone: "", count: 3, ok: true, none: null })).toEqual({
      phone: "",
      count: 3,
      ok: true,
      none: null,
    });
  });
});
