"use client";

/**
 * A pinned picture and the scroll that drives it: one `data-panel` per step.
 * Tells which step is in front from the scroll position, and moves to a step
 * by scrolling to it.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useStoryInView } from "./story-in-view";

export const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useStory(onScroll?: (step: number, lead: number) => void) {
  const root = useRef<HTMLElement>(null);
  useStoryInView(root);
  const [step, setStep] = useState(0);
  const listener = useRef(onScroll);
  listener.current = onScroll;

  const panels = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-panel]") ?? [])];

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.6;
      const tops = panels().map((p) => p.getBoundingClientRect().top);
      const at = Math.max(
        0,
        tops.findLastIndex((top) => top <= line),
      );
      // How far along the first panel is, from the top of the page to the next step.
      const turn = window.scrollY + (tops[1] ?? 0) - line;
      const lead = turn > 0 ? Math.min(1, Math.max(0, window.scrollY / turn)) : 0;
      setStep(at);
      listener.current?.(at, lead);
    };
    const soon = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, []);

  /** Walk to a panel; one past the last is what follows the story. */
  const go = useCallback((to: number, jump = false) => {
    const target = panels()[to] ?? root.current?.nextElementSibling;
    target?.scrollIntoView({ block: "start", behavior: jump || isStill() ? "instant" : "smooth" });
  }, []);

  return { root, step, go };
}
