"use client";

/**
 * A pinned picture with panels scrolling past it. Tells which panel is in
 * front from the scroll position, moves to a panel by scrolling to it, and
 * tells the floating buttons to make room while the story is on screen.
 *
 * Mark the root's panels with `data-panel` and the pinned picture with
 * `data-stage`.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { isWide } from "@/lib/wide";

export const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useStory(onScroll?: (step: number, lead: number) => void) {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const listener = useRef(onScroll);
  listener.current = onScroll;

  const panels = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-panel]") ?? [])];

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = root.current;
      const stage = el?.querySelector<HTMLElement>("[data-stage]")?.getBoundingClientRect();
      if (!el || !stage) return;
      // Phones show the picture on top and the text under it; wide screens over it.
      const line = !isWide()
        ? stage.bottom + (window.innerHeight - stage.bottom) * 0.35
        : window.innerHeight * 0.6;
      const tops = panels().map((p) => p.getBoundingClientRect().top);
      const at = Math.max(
        0,
        tops.findLastIndex((top) => top <= line),
      );
      const first = (tops[1] ?? 0) - (tops[0] ?? 0);
      const lead = first ? Math.min(1, Math.max(0, 1 - ((tops[1] ?? 0) - line) / first)) : 0;
      setStep(at);
      listener.current?.(at, lead);
      const box = el.getBoundingClientRect();
      document.body.toggleAttribute(
        "data-story-in-view",
        // One panel has no bar of its own to make room for.
        tops.length > 1 && box.bottom > window.innerHeight * 0.7 && box.top < window.innerHeight,
      );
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
      document.body.removeAttribute("data-story-in-view");
    };
  }, []);

  /** Walk to a panel; one past the last is what follows the story. */
  const go = useCallback((to: number, jump = false) => {
    const target = panels()[to] ?? root.current?.nextElementSibling;
    target?.scrollIntoView({ block: "start", behavior: jump || isStill() ? "instant" : "smooth" });
  }, []);

  return { root, step, go };
}
