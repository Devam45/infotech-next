import { describe, it, expect } from "vitest";
import { LeadInputSchema, IndianPhoneSchema, LeadStatusSchema } from "./Lead";

describe("Lead domain schema", () => {
  it("accepts a valid lead input", () => {
    const result = LeadInputSchema.safeParse({
      conversation_id: null,
      suggested_product_id: null,
      customer_name: "Devam Dixit",
      customer_phone: "+919876543210",
      intent: "Wants a gaming laptop under 80k",
    });
    expect(result.success).toBe(true);
  });

  it("applies defaults for omitted optional fields", () => {
    const result = LeadInputSchema.parse({
      conversation_id: null,
      suggested_product_id: null,
      customer_name: "Test User",
      customer_phone: "+919876543210",
      intent: "Inquiry",
    });
    expect(result.status).toBe("new");
    expect(result.requirements).toEqual({});
    expect(result.notes).toBeNull();
  });

  it("rejects a too-short customer name", () => {
    const result = LeadInputSchema.safeParse({
      conversation_id: null,
      suggested_product_id: null,
      customer_name: "D", // too short (min 2)
      customer_phone: "+919876543210",
      intent: "Inquiry",
    });
    expect(result.success).toBe(false);
  });

  describe("IndianPhoneSchema", () => {
    it("accepts a valid +91 number", () => {
      expect(IndianPhoneSchema.safeParse("+919876543210").success).toBe(true);
    });

    it("rejects a number without +91", () => {
      expect(IndianPhoneSchema.safeParse("9876543210").success).toBe(false);
    });

    it("rejects a number starting with an invalid digit", () => {
      // Indian mobiles start 6-9; leading 5 is invalid
      expect(IndianPhoneSchema.safeParse("+915876543210").success).toBe(false);
    });

    it("rejects a number with wrong length", () => {
      expect(IndianPhoneSchema.safeParse("+9198765").success).toBe(false);
    });
  });

  describe("LeadStatusSchema", () => {
    it("accepts all valid statuses", () => {
      for (const status of ["new", "contacted", "qualified", "lost", "won"]) {
        expect(LeadStatusSchema.safeParse(status).success).toBe(true);
      }
    });

    it("rejects an unknown status", () => {
      expect(LeadStatusSchema.safeParse("archived").success).toBe(false);
    });
  });
});
