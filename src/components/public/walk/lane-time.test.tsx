import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { ShopWalk } from "./ShopWalk";
import { laneStill } from "./lane-still";

vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat: vi.fn() }),
}));
// The 3D picture, ready at once: only the clock and the gate matter here.
const hours: number[] = [];
vi.mock("./ShopPicture", () => ({
  ShopPicture: ({ hour, onReady }: { hour: number; onReady: () => void }) => {
    hours.push(hour);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => onReady(), []);
    return null;
  },
}));

const t = getDictionary("en");
const everyDay = [{ open: "10:00", close: "20:00" }];
const settings = makeShopSettings({
  weekly_hours: {
    mon: everyDay,
    tue: everyDay,
    wed: everyDay,
    thu: everyDay,
    fri: everyDay,
    sat: everyDay,
    sun: everyDay,
  },
});

/** The lane at a time in India, with the 3D picture up. */
function laneAt(time: string) {
  vi.setSystemTime(new Date(`2026-12-24T${time}:00+05:30`));
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={settings}>
        <ShopWalk stops={[]} now={18 * 60} />
      </ShopProvider>
    </I18nProvider>,
  );
  act(() => void vi.advanceTimersByTime(1000));
}
const clock = () => screen.getByRole("slider", { name: t.walk.time });
const gate = () => screen.getByRole("switch", { name: t.walk.gate });

beforeEach(() => {
  vi.useFakeTimers();
  hours.length = 0;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
});
afterEach(() => vi.useRealTimers());

describe("the time in the lane", () => {
  it("is the shop's time now, and the gate is open in shop hours", () => {
    laneAt("11:20");
    expect(clock()).toHaveAttribute("aria-valuetext", "11:20 am");
    expect(gate()).toBeChecked();
    expect(hours.at(-1)).toBeCloseTo(11 + 20 / 60);
  });

  it("shows the night with the gate shut, also after midnight", () => {
    laneAt("00:47");
    expect(clock()).toHaveAttribute("aria-valuetext", "12:47 am");
    expect(gate()).not.toBeChecked();
  });

  it("goes on with the real time, and closes the gate at closing time", () => {
    laneAt("19:58");
    expect(gate()).toBeChecked();
    act(() => void vi.advanceTimersByTime(3 * 60_000));
    expect(clock()).toHaveAttribute("aria-valuetext", "8:01 pm");
    expect(gate()).not.toBeChecked();
  });

  it("stays where the visitor puts it", () => {
    laneAt("22:30");
    fireEvent.change(clock(), { target: { value: "720" } });
    act(() => void vi.advanceTimersByTime(3 * 60_000));
    expect(clock()).toHaveAttribute("aria-valuetext", "12 pm");
    expect(gate()).toBeChecked();
  });

  it("leaves the gate as the visitor set it", () => {
    laneAt("22:30");
    fireEvent.click(gate());
    act(() => void vi.advanceTimersByTime(3 * 60_000));
    expect(gate()).toBeChecked();
  });
});

describe("laneStill", () => {
  it.each([
    [0, "night"],
    [4 * 60, "night"],
    [7 * 60, "golden"],
    [12 * 60, "day"],
    [17.4 * 60, "golden"],
    [18.5 * 60, "dusk"],
    [21 * 60, "night"],
    [23 * 60 + 59, "night"],
  ])("at minute %i shows the %s picture", (minutes, name) => {
    expect(laneStill(minutes)).toBe(name);
  });
});
