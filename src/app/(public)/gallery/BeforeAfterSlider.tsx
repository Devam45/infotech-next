"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { GripVertical } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

interface Props {
  beforeUrl: string;
  afterUrl: string;
  alt: string;
}

export function BeforeAfterSlider({ beforeUrl, afterUrl, alt }: Props) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50); // 0-100 percentage
  const [isDragging, setIsDragging] = useState(false);

  // Calculate position from a clientX value (works for both mouse and touch via pointer events)
  const updateFromClientX = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    setPosition(percentage);
  }, []);

  // Pointer events unify mouse + touch + pen
  function handlePointerDown(e: React.PointerEvent) {
    setIsDragging(true);
    (e.target as Element).setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  }

  function handlePointerUp(e: React.PointerEvent) {
    setIsDragging(false);
    (e.target as Element).releasePointerCapture(e.pointerId);
  }

  // Keyboard accessibility
  function handleKeyDown(e: React.KeyboardEvent) {
    const STEP = e.shiftKey ? 10 : 5;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition((p) => Math.max(0, p - STEP));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition((p) => Math.min(100, p + STEP));
    } else if (e.key === "Home") {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setPosition(100);
    }
  }

  // Subtle attention nudge on mount: brief bounce from 50 → 60 → 50
  // so users notice the slider is interactive. Runs once.
  useEffect(() => {
    const t1 = setTimeout(() => setPosition(62), 800);
    const t2 = setTimeout(() => setPosition(50), 1400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="group relative aspect-[4/3] w-full select-none overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* AFTER image (full, base layer) */}
      <Image
        src={afterUrl}
        alt={interpolate(t.gallery.afterAlt, { title: alt })}
        fill
        className="object-cover"
        sizes="(max-width: 1024px) 100vw, 50vw"
        draggable={false}
      />

      {/* BEFORE image (clipped, overlay) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <Image
          src={beforeUrl}
          alt={interpolate(t.gallery.beforeAlt, { title: alt })}
          fill
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 50vw"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
        {t.gallery.before}
      </div>
      <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-brand-accent px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
        {t.gallery.after}
      </div>

      {/* Slider divider line */}
      <div
        className={`pointer-events-none absolute inset-y-0 w-[3px] bg-white shadow-lg transition-opacity ${isDragging ? "opacity-100" : "opacity-90"}`}
        style={{ left: `calc(${position}% - 1.5px)` }}
      />

      {/* Draggable handle */}
      <div
        role="slider"
        aria-label={interpolate(t.gallery.slider, { title: alt })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`absolute top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-white bg-white text-slate-700 shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-brand-accent/50 ${isDragging ? "scale-110" : "group-hover:scale-105"}`}
        style={{ left: `${position}%` }}
      >
        <GripVertical className="h-5 w-5" />
      </div>
    </div>
  );
}
