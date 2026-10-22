"use client";

/**
 * A card that tilts toward the pointer in 3D with a soft light following
 * it. Mouse and pen only: touch screens and reduced-motion visitors get a
 * still card. Writes CSS variables directly, so moving never re-renders.
 */

import { useRef, type ReactNode, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  /** Classes for the moving layer; give it the card's radius so the light fits. */
  className?: string;
  /** Maximum tilt in degrees. */
  max?: number;
};

export function Tilt({ children, className, max = 8 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
    el.dataset.tilting = "";
  };

  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    delete el.dataset.tilting;
  };

  return (
    <div className="stage h-full">
      <div
        ref={ref}
        onPointerMove={move}
        onPointerLeave={leave}
        className={cn(
          "group/tilt preserve-3d relative h-full transition-transform duration-300 ease-out [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] data-[tilting]:duration-75",
          className,
        )}
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [background:radial-gradient(28rem_circle_at_var(--gx,50%)_var(--gy,50%),rgb(255_255_255/0.35),transparent_45%)] group-data-[tilting]/tilt:opacity-100"
        />
      </div>
    </div>
  );
}
