import { describe, expect, it } from "vitest";
import { readServedModel } from "./served-model";

describe("readServedModel", () => {
  it("reads a valid tag", () => {
    expect(readServedModel({ modelFallback: { servedBy: "groq:x", attempt: 2 } })).toEqual({
      servedBy: "groq:x",
      attempt: 2,
    });
  });

  it("returns undefined for missing or malformed tags", () => {
    expect(readServedModel(undefined)).toBeUndefined();
    expect(readServedModel({})).toBeUndefined();
    expect(readServedModel({ modelFallback: { servedBy: 3, attempt: "1" } })).toBeUndefined();
  });
});
