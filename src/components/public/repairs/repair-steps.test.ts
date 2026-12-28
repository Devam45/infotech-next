import { describe, expect, it } from "vitest";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { getDictionary } from "@/i18n/dictionaries";
import { LOCALES } from "@/i18n/config";
import { REPAIR_STEPS } from "./repair-steps";

describe("REPAIR_STEPS", () => {
  it.each(DeviceTypeSchema.options.flatMap((device) => LOCALES.map((l) => [device, l] as const)))(
    "shows every %s job once, in %s",
    (device, locale) => {
      const jobs = getDictionary(locale).repairs.devices[device].jobs;
      const shown = REPAIR_STEPS[device].map((step) => step.job).sort((a, b) => a - b);
      expect(shown).toEqual(jobs.map((_, i) => i));
    },
  );
});
