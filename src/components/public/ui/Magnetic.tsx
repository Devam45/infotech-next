"use client";

/** Leans its button towards a nearby mouse. Does nothing on touch or reduced motion. */

import { useEffect, useRef, type ReactNode } from "react";

const REACH = 46;

export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let near = false;
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const x = e.clientX - (box.left + box.width / 2);
      const y = e.clientY - (box.top + box.height / 2);
      if (Math.abs(x) < box.width / 2 + REACH && Math.abs(y) < box.height / 2 + REACH) {
        near = true;
        el.style.transition = "transform 160ms ease-out";
        el.style.transform = `translate(${x * 0.14}px, ${y * 0.24}px)`;
      } else if (near) {
        near = false;
        el.style.transition = "transform 500ms cubic-bezier(0.3, 1.7, 0.4, 1)";
        el.style.transform = "";
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <span ref={ref} className={`inline-flex ${className ?? ""}`}>
      {children}
    </span>
  );
}
