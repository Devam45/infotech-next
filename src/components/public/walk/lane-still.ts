/** Which still picture of the lane fits a time of day, until the 3D one is up. */

export type LaneStill = "day" | "golden" | "dusk" | "night";

/** From which hour each picture holds; the light itself is `HOURS` in shop-scene. */
const FROM: [hour: number, still: LaneStill][] = [
  [0, "night"],
  [6, "dusk"],
  [6.75, "golden"],
  [8.5, "day"],
  [16, "golden"],
  [18, "dusk"],
  [19.25, "night"],
];

export const laneStill = (minutes: number): LaneStill =>
  FROM.filter(([hour]) => minutes >= hour * 60).pop()![1];
