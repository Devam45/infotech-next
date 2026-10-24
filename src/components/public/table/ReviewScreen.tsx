"use client";

/**
 * Customer reviews running as a demo loop on one of the table's laptops:
 * each real review fills the screen in turn, with buttons to step through
 * them. The loop pauses while pointed at or focused, and never runs for
 * visitors who ask for reduced motion.
 */

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { DemoLaptop } from "./DemoLaptop";
import { OnCounter } from "./Fixtures";

export type ScreenReview = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  /** Already formatted for the visitor's language, e.g. "June 2026". */
  date: string;
};

const DWELL_MS = 7000;

export function ReviewScreen({ reviews }: { reviews: ScreenReview[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reviews.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % reviews.length), DWELL_MS);
    return () => window.clearInterval(id);
  }, [paused, reviews.length]);

  const review = reviews[index]!;

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <OnCounter className="[perspective:1800px]">
        <DemoLaptop hue="coral" awake>
          <figure key={review.id} className="enter flex h-full flex-col justify-center">
            <blockquote className="font-display text-[clamp(1.05rem,2vw,1.9rem)] font-bold leading-snug">
              “{review.comment}”
            </blockquote>
            <figcaption className="mt-[4%] flex flex-wrap items-center gap-x-3 gap-y-1 text-[clamp(0.75rem,1vw,0.95rem)]">
              <span className="font-semibold">{review.name}</span>
              <span
                className="inline-flex gap-0.5"
                role="img"
                aria-label={interpolate(t.reviews.starsLabel, { rating: review.rating })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    aria-hidden="true"
                    className={cn("h-4 w-4", n <= review.rating ? "fill-white text-white" : "text-white/40")}
                  />
                ))}
              </span>
              <span className="text-white/85">{review.date}</span>
            </figcaption>
          </figure>
        </DemoLaptop>
      </OnCounter>

      {reviews.length > 1 && (
        <div className="mt-16 flex flex-wrap justify-center gap-2">
          {reviews.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold transition-colors",
                i === index ? "bg-ink text-paper" : "bg-paper text-ink shadow-soft hover:bg-sheet",
              )}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
