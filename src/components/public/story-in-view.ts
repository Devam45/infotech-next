"use client";

import { useEffect, type RefObject } from "react";

const showing = new Set<Element>();

/**
 * Tells the floating buttons to make room while a 3D scene with its own
 * buttons along the bottom is on screen. A page may have more than one.
 */
export function useStoryInView(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const tell = (on: boolean) => {
      if (on) showing.add(el);
      else showing.delete(el);
      document.body.toggleAttribute("data-story-in-view", showing.size > 0);
    };
    // on screen: when it reaches into the lowest third, where the buttons are
    const sight = new IntersectionObserver(([entry]) => tell(entry!.isIntersecting), {
      rootMargin: "-68% 0px 0px 0px",
    });
    sight.observe(el);
    return () => {
      sight.disconnect();
      tell(false);
    };
  }, [ref]);
}
