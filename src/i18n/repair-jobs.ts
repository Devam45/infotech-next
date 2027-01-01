/**
 * The repairs a message or a photo can be about: the ones on the repairs page,
 * read from its texts, so a repair added there is known here too. A model picks
 * a key; the chat then opens the 3D machine at that part.
 */

import { getDictionary } from "@/i18n/dictionaries";
import type { RepairRef } from "@/ports/ILanguageDetector";
import type { DeviceType } from "@/ports/types";

const { devices } = getDictionary("en").repairs;

const REPAIRS = (Object.keys(devices) as DeviceType[]).flatMap((device) =>
  devices[device].jobs.map(({ title, body }, job) => ({
    key: `${device}-${job}`,
    ref: { device, job } satisfies RepairRef,
    text: `${devices[device].name}, ${title}. ${body}`,
  })),
);

export const REPAIR_KEYS = REPAIRS.map((r) => r.key);

export function repairByKey(key: string | null | undefined): RepairRef | null {
  return REPAIRS.find((r) => r.key === key)?.ref ?? null;
}

/** One line per repair, "key: what it is", for a model to choose from. */
export function repairListText(): string {
  return REPAIRS.map((r) => `${r.key}: ${r.text}`).join("\n");
}
