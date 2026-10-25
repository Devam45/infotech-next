import { describe, expect, it } from "vitest";
import { customerSearchFilter } from "./customer-search";

describe("customerSearchFilter", () => {
  it("matches name words in order and the phone digits", () => {
    expect(customerSearchFilter("Ravi Kumar")).toBe("customer_name.ilike.*Ravi*Kumar*");
    expect(customerSearchFilter("+91 98201 23")).toBe(
      "customer_name.ilike.*91*98201*23*,customer_phone.ilike.*919820123*",
    );
  });

  it("keeps Devanagari names whole and strips filter syntax", () => {
    expect(customerSearchFilter("राहुल")).toBe("customer_name.ilike.*राहुल*");
    expect(customerSearchFilter("a),status.eq.(won")).toBe("customer_name.ilike.*a*status*eq*won*");
    expect(customerSearchFilter("  ,.() ")).toBeNull();
  });
});
