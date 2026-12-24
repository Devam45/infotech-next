/** How the repair story opens each machine: one step per job in the texts. */

import type { DeviceType } from "@/core/domain/Ticket";

export interface RepairStep {
  /** Which of the device's jobs in the texts this step shows. */
  job: number;
  /** The page's colour during the step, and the text colour that reads on it. */
  ground: string;
  ink: "#ffffff" | "#2b0614";
  /** Parts in front; the first one gets the pointing line at `anchor`. */
  parts: string[];
  /** What the machine does during the step. */
  repair: string;
  anchor: [number, number, number];
  /** Put back together. */
  closed?: true;
  /** How far apart, 0 to 1 (default 1). */
  open?: number;
}

const WHITE = "#ffffff";
const DARK = "#2b0614";

export const INTRO_GROUND = "#6e1536";

export const REPAIR_STEPS: Record<DeviceType, RepairStep[]> = {
  laptop: [
    {
      job: 0,
      ground: "#0f5bd8",
      ink: WHITE,
      parts: ["display"],
      repair: "screen",
      anchor: [1.9, 1.7, 0.1],
    },
    {
      job: 2,
      ground: "#ff7a1a",
      ink: DARK,
      parts: ["deck"],
      repair: "keys",
      anchor: [2, 0.1, -0.4],
    },
    {
      job: 3,
      ground: "#b3261a",
      ink: WHITE,
      parts: ["cooling"],
      repair: "heat",
      anchor: [0.75, 0.05, -0.5],
    },
    {
      job: 4,
      ground: "#0b5f46",
      ink: WHITE,
      parts: ["memory"],
      repair: "memory",
      anchor: [1.8, 0.1, 0],
    },
    {
      job: 1,
      ground: "#ffc21a",
      ink: DARK,
      parts: ["battery"],
      repair: "charge",
      anchor: [1.75, 0.1, 0],
    },
    {
      job: 5,
      ground: "#08357b",
      ink: WHITE,
      parts: [],
      repair: "boot",
      anchor: [0, 0, 0],
      closed: true,
    },
  ],
  desktop: [
    {
      job: 0,
      ground: "#b3261a",
      ink: WHITE,
      parts: ["power"],
      repair: "power",
      anchor: [0.75, 0.3, 0.6],
    },
    {
      job: 1,
      ground: "#0b5f46",
      ink: WHITE,
      parts: ["memory"],
      repair: "memory",
      anchor: [0.2, 0.5, 0.2],
    },
    {
      job: 2,
      ground: "#0f5bd8",
      ink: WHITE,
      parts: ["cooler"],
      repair: "dust",
      anchor: [0.45, 0.5, 0.3],
    },
    {
      job: 3,
      ground: "#ff7a1a",
      ink: DARK,
      parts: ["display"],
      repair: "boot",
      anchor: [1.9, 0.6, 0.1],
    },
    {
      job: 4,
      ground: "#ffc21a",
      ink: DARK,
      parts: ["disk"],
      repair: "files",
      anchor: [0.7, 0.1, 0.3],
    },
    {
      job: 5,
      ground: "#08357b",
      ink: WHITE,
      parts: [],
      repair: "build",
      anchor: [0, 0, 0],
      closed: true,
    },
  ],
  printer: [
    {
      job: 0,
      ground: "#16a0e0",
      ink: DARK,
      parts: ["rollers", "tray"],
      repair: "jam",
      anchor: [1.7, 0.1, 0.3],
    },
    {
      job: 1,
      ground: "#c4006d",
      ink: WHITE,
      parts: ["head", "paper"],
      repair: "streaks",
      anchor: [1.8, 0.05, 0],
    },
    {
      job: 2,
      ground: "#ffd21a",
      ink: DARK,
      parts: ["inks"],
      repair: "ink",
      anchor: [1.45, 0.1, 0.3],
    },
    {
      job: 3,
      ground: "#0b5f46",
      ink: WHITE,
      parts: ["control"],
      repair: "link",
      anchor: [0.8, 0.1, 0.1],
    },
    {
      job: 4,
      ground: "#08357b",
      ink: WHITE,
      parts: [],
      repair: "service",
      anchor: [0, 0, 0],
      closed: true,
    },
  ],
  cctv: [
    {
      job: 0,
      ground: "#0b5f46",
      ink: WHITE,
      parts: ["mount"],
      repair: "mount",
      anchor: [0, 0.6, -0.45],
      open: 0.55,
    },
    {
      job: 1,
      ground: "#ff7a1a",
      ink: DARK,
      parts: ["recorder"],
      repair: "recorder",
      anchor: [1.2, 0.2, 0.8],
    },
    {
      job: 2,
      ground: "#b3261a",
      ink: WHITE,
      parts: ["cable", "lights"],
      repair: "cable",
      anchor: [0, 0.2, -0.1],
    },
    {
      job: 3,
      ground: "#08357b",
      ink: WHITE,
      parts: ["phone"],
      repair: "phone",
      anchor: [0, 0.9, 0],
      closed: true,
    },
  ],
};
