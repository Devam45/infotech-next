"use client";

import { useEffect, useState } from "react";
import { Cpu, Wifi, HardDrive, Printer, Camera, Laptop, Keyboard, Mouse } from "lucide-react";

const ICONS = [Cpu, Wifi, HardDrive, Printer, Camera, Laptop, Keyboard, Mouse];

interface Glyph {
  Icon: typeof Cpu;
  left: number;
  delay: number;
  duration: number;
  size: number;
}

export function FloatingGlyphs() {
  const [mounted, setMounted] = useState(false);
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);

  useEffect(() => {
    // Respect prefers-reduced-motion — skip the animation entirely
    // to avoid triggering vestibular disorders (WCAG 2.1 SC 2.3.3).
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    setMounted(true);
    setGlyphs(
      Array.from({ length: 9 }, (_, i) => ({
        Icon: ICONS[i % ICONS.length],
        left: Math.random() * 95,
        delay: Math.random() * 20,
        duration: 25 + Math.random() * 25,
        size: 20 + Math.random() * 16,
      })),
    );
  }, []);

  // Don't render ANYTHING server-side or when motion is reduced.
  if (!mounted) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2] hidden overflow-hidden sm:block">
      {glyphs.map((g, i) => {
        const Icon = g.Icon;
        return (
          <Icon
            key={i}
            className="absolute animate-drift-up text-brand/40 dark:text-brand-light/40"
            style={{
              left: `${g.left}%`,
              width: g.size,
              height: g.size,
              animationDelay: `${g.delay}s`,
              animationDuration: `${g.duration}s`,
            }}
          />
        );
      })}
    </div>
  );
}