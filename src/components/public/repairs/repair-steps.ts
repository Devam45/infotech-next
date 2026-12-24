/** How the repair story opens each machine: one step per job in the texts. */

import type { DeviceType } from "@/core/domain/Ticket";

export interface RepairStep {
  /** Which of the device's jobs in the texts this step shows. */
  job: number;
  /** Parts in front. */
  parts: string[];
  /** What the machine does during the step. */
  repair: string;
  /** Put back together. */
  closed?: true;
  /** How far apart, 0 to 1 (default 1). */
  open?: number;
}

export const REPAIR_STEPS: Record<DeviceType, RepairStep[]> = {
  laptop: [
    {
      job: 0,
      parts: ["display"],
      repair: "screen",
    },
    {
      job: 2,
      parts: ["deck"],
      repair: "keys",
    },
    {
      job: 3,
      parts: ["cooling"],
      repair: "heat",
    },
    {
      job: 4,
      parts: ["memory"],
      repair: "memory",
    },
    {
      job: 1,
      parts: ["battery"],
      repair: "charge",
    },
    {
      job: 5,
      parts: [],
      repair: "boot",
      closed: true,
    },
  ],
  desktop: [
    {
      job: 0,
      parts: ["power"],
      repair: "power",
    },
    {
      job: 1,
      parts: ["memory"],
      repair: "memory",
    },
    {
      job: 2,
      parts: ["cooler"],
      repair: "dust",
    },
    {
      job: 3,
      parts: ["display"],
      repair: "boot",
    },
    {
      job: 4,
      parts: ["disk"],
      repair: "files",
    },
    {
      job: 5,
      parts: [],
      repair: "build",
      closed: true,
    },
  ],
  printer: [
    {
      job: 0,
      parts: ["rollers", "tray"],
      repair: "jam",
    },
    {
      job: 1,
      parts: ["head", "paper"],
      repair: "streaks",
    },
    {
      job: 2,
      parts: ["inks"],
      repair: "ink",
    },
    {
      job: 3,
      parts: ["control"],
      repair: "link",
    },
    {
      job: 4,
      parts: [],
      repair: "service",
      closed: true,
    },
  ],
  cctv: [
    {
      job: 0,
      parts: ["mount"],
      repair: "mount",
      open: 0.55,
    },
    {
      job: 1,
      parts: ["recorder"],
      repair: "recorder",
    },
    {
      job: 2,
      parts: ["cable", "lights"],
      repair: "cable",
    },
    {
      job: 3,
      parts: ["phone"],
      repair: "phone",
      closed: true,
    },
  ],
};
