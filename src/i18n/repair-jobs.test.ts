import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n/dictionaries";
import { REPAIR_KEYS, repairByKey, repairListText } from "./repair-jobs";

describe("repair jobs", () => {
  it("lists every repair on the repairs page, once", () => {
    const { devices } = getDictionary("en").repairs;
    const total = Object.values(devices).reduce((sum, d) => sum + d.jobs.length, 0);
    expect(REPAIR_KEYS).toHaveLength(total);
    expect(new Set(REPAIR_KEYS).size).toBe(total);
  });

  it("turns a key back into the machine and its repair, and anything else into null", () => {
    const overheating = getDictionary("en").repairs.devices.laptop.jobs.findIndex(
      (j) => j.title === "Overheating",
    );
    expect(repairByKey(`laptop-${overheating}`)).toEqual({ device: "laptop", job: overheating });
    expect(repairByKey("none")).toBeNull();
    expect(repairByKey("phone-0")).toBeNull();
  });

  it("describes each repair to a model in the shop's own words", () => {
    expect(repairListText()).toMatch(/^laptop-0: Laptop repair, Screen\. Cracked screens/);
    expect(repairListText().split("\n")).toHaveLength(REPAIR_KEYS.length);
  });
});
