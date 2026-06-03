/**
 * Business hours logic for Infotech Systems and Solutions.
 *
 * Schedule:
 *   Monday    : 10:00 – 13:00 (half day, then closed)
 *   Tue – Sun : 10:00 – 14:00, 17:00 – 21:00 (split shift, lunch break closed)
 *
 * Computed in IST (Asia/Kolkata) regardless of server timezone, because
 * the shop is physical. Using fixed IST avoids confusion when the Next.js
 * server somewhere in the world thinks it's a different hour.
 */

export type OpenState =
  | { open: true; closesAt: string } // "Open now · Closes 2 PM"
  | { open: false; opensAt: string }; // "Closed · Opens 5 PM" or "Opens Tue 10 AM"

interface Range {
  startMin: number; // minutes since 00:00 IST
  endMin: number;
}

const WEEKLY: Record<number, Range[]> = {
  // 0 = Sunday … 6 = Saturday (JavaScript convention)
  0: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
  1: [{ startMin: 10 * 60, endMin: 13 * 60 }], // Monday — half day
  2: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
  3: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
  4: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
  5: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
  6: [
    { startMin: 10 * 60, endMin: 14 * 60 },
    { startMin: 17 * 60, endMin: 21 * 60 },
  ],
};

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Get current time in IST as { day: 0-6, minutes: 0-1439 } */
function nowInIST(): { day: number; minutes: number } {
  const now = new Date();
  // Convert to IST string then parse pieces; avoids leaking server tz quirks
  const istString = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  const istDate = new Date(istString);
  return {
    day: istDate.getDay(),
    minutes: istDate.getHours() * 60 + istDate.getMinutes(),
  };
}

/** Format a minutes-since-midnight value as "10 AM" or "2 PM". */
function fmt(min: number): string {
  const hr = Math.floor(min / 60);
  const m = min % 60;
  const period = hr >= 12 ? "PM" : "AM";
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return m === 0 ? `${h12} ${period}` : `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

/** Compute the current open/closed state with the next transition formatted. */
export function getOpenState(): OpenState {
  const { day, minutes } = nowInIST();
  const todayRanges = WEEKLY[day] ?? [];

  // Are we inside a range right now?
  for (const r of todayRanges) {
    if (minutes >= r.startMin && minutes < r.endMin) {
      return { open: true, closesAt: fmt(r.endMin) };
    }
  }

  // Closed. Find next opening — today first, then walk forward up to 7 days.
  for (const r of todayRanges) {
    if (minutes < r.startMin) {
      return { open: false, opensAt: fmt(r.startMin) };
    }
  }
  // Nothing left today — check next days
  for (let offset = 1; offset <= 7; offset++) {
    const nextDay = (day + offset) % 7;
    const ranges = WEEKLY[nextDay];
    if (ranges && ranges.length > 0) {
      const r = ranges[0];
      const dayLabel = offset === 1 ? "tomorrow" : DAY_LABELS[nextDay];
      return { open: false, opensAt: `${dayLabel} ${fmt(r.startMin)}` };
    }
  }
  // Shouldn't happen — at least one range every day
  return { open: false, opensAt: "soon" };
}

/** Whether we're within 30 min of close (for the "closing soon" amber state). */
export function isClosingSoon(state: OpenState): boolean {
  if (!state.open) return false;
  const { minutes } = nowInIST();
  const closeMinutes = parseTimeLabel(state.closesAt);
  return closeMinutes - minutes <= 30;
}

function parseTimeLabel(label: string): number {
  // "2 PM" or "10 AM" or "2:30 PM" — re-parse for the diff calculation
  const match = label.match(/(\d+)(?::(\d+))?\s*(AM|PM)/i);
  if (!match) return 0;
  let hr = parseInt(match[1]!, 10);
  const min = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3]!.toUpperCase();
  if (period === "PM" && hr !== 12) hr += 12;
  if (period === "AM" && hr === 12) hr = 0;
  return hr * 60 + min;
}
