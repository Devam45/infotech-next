import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { useStory } from "./use-story";

const HEAD = 64;
const TALL = 800;

/** Three panels of a window's height below the header; jsdom itself has no layout. */
function readAt(scrollY: number) {
  const seen = vi.fn();
  vi.stubGlobal("innerHeight", TALL);
  vi.stubGlobal("scrollY", scrollY);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    return { top: HEAD + Number(this.dataset.panel) * TALL - scrollY } as DOMRect;
  });
  function Story() {
    const { root } = useStory(seen);
    return (
      <section ref={root}>
        {[0, 1, 2].map((i) => (
          <div key={i} data-panel={i} />
        ))}
      </section>
    );
  }
  render(<Story />);
  return seen.mock.lastCall as [step: number, lead: number];
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useStory", () => {
  it("has not set off yet at the top of the page", () => {
    expect(readAt(0)).toEqual([0, 0]);
  });

  it("walks up while the first panel scrolls by, and is there when the next step begins", () => {
    const turn = HEAD + TALL - TALL * 0.6;
    const [step, lead] = readAt(turn / 2);
    expect(step).toBe(0);
    expect(lead).toBeCloseTo(0.5);
    expect(readAt(turn)).toEqual([1, 1]);
  });
});
