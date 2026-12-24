/** How the repair story opens each machine: one step per job in the texts. */

import type { DeviceType } from "@/core/domain/Ticket";

export interface RepairStep {
  /** Which of the device's jobs in the texts this step shows. */
  job: number;
  /** The page's colour during the step, and the text colour that reads on it. */
  ground: string;
  ink: "#ffffff" | "#12112b";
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
const COAL = "#12112b";

export const INTRO_GROUND = "#2b3cff";

export const REPAIR_STEPS: Record<DeviceType, RepairStep[]> = {
  laptop: [
    {
      job: 0,
      ground: "#c9ff3b",
      ink: COAL,
      parts: ["display"],
      repair: "screen",
      anchor: [1.9, 1.7, 0.1],
    },
    {
      job: 2,
      ground: "#ff623e",
      ink: COAL,
      parts: ["deck"],
      repair: "keys",
      anchor: [2, 0.1, -0.4],
    },
    {
      job: 3,
      ground: "#ff9edb",
      ink: COAL,
      parts: ["cooling"],
      repair: "heat",
      anchor: [0.75, 0.05, -0.5],
    },
    {
      job: 4,
      ground: "#5fd7ff",
      ink: COAL,
      parts: ["memory"],
      repair: "memory",
      anchor: [1.8, 0.1, 0],
    },
    {
      job: 1,
      ground: "#12112b",
      ink: WHITE,
      parts: ["battery"],
      repair: "charge",
      anchor: [1.75, 0.1, 0],
    },
    {
      job: 5,
      ground: "#c9ff3b",
      ink: COAL,
      parts: [],
      repair: "boot",
      anchor: [0, 0, 0],
      closed: true,
    },
  ],
  desktop: [
    {
      job: 0,
      ground: "#ff623e",
      ink: COAL,
      parts: ["power"],
      repair: "power",
      anchor: [0.75, 0.3, 0.6],
    },
    {
      job: 1,
      ground: "#c9ff3b",
      ink: COAL,
      parts: ["memory"],
      repair: "memory",
      anchor: [0.2, 0.5, 0.2],
    },
    {
      job: 2,
      ground: "#ff9edb",
      ink: COAL,
      parts: ["cooler"],
      repair: "dust",
      anchor: [0.45, 0.5, 0.3],
    },
    {
      job: 3,
      ground: "#5fd7ff",
      ink: COAL,
      parts: ["display"],
      repair: "boot",
      anchor: [1.9, 0.6, 0.1],
    },
    {
      job: 4,
      ground: "#12112b",
      ink: WHITE,
      parts: ["disk"],
      repair: "files",
      anchor: [0.7, 0.1, 0.3],
    },
    {
      job: 5,
      ground: "#ff623e",
      ink: COAL,
      parts: [],
      repair: "build",
      anchor: [0, 0, 0],
      closed: true,
    },
  ],
  printer: [
    {
      job: 0,
      ground: "#5fd7ff",
      ink: COAL,
      parts: ["rollers", "tray"],
      repair: "jam",
      anchor: [1.7, 0.1, 0.3],
    },
    {
      job: 1,
      ground: "#ff9edb",
      ink: COAL,
      parts: ["head", "paper"],
      repair: "streaks",
      anchor: [1.8, 0.05, 0],
    },
    {
      job: 2,
      ground: "#c9ff3b",
      ink: COAL,
      parts: ["inks"],
      repair: "ink",
      anchor: [1.45, 0.1, 0.3],
    },
    {
      job: 3,
      ground: "#ff623e",
      ink: COAL,
      parts: ["control"],
      repair: "link",
      anchor: [0.8, 0.1, 0.1],
    },
    {
      job: 4,
      ground: "#12112b",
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
      ground: "#c9ff3b",
      ink: COAL,
      parts: ["mount"],
      repair: "mount",
      anchor: [0, 0.6, -0.45],
      open: 0.55,
    },
    {
      job: 1,
      ground: "#ff623e",
      ink: COAL,
      parts: ["recorder"],
      repair: "recorder",
      anchor: [1.2, 0.2, 0.8],
    },
    {
      job: 2,
      ground: "#ff9edb",
      ink: COAL,
      parts: ["cable", "lights"],
      repair: "cable",
      anchor: [0, 0.2, -0.1],
    },
    {
      job: 3,
      ground: "#5fd7ff",
      ink: COAL,
      parts: ["phone"],
      repair: "phone",
      anchor: [0, 0.9, 0],
      closed: true,
    },
  ],
};
