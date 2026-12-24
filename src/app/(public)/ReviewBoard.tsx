"use client";

/** One review at a time, set large, with the customers' names to pick from. */

import { useState } from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { PillTabs } from "@/components/public/ui/PillTabs";
import { cn } from "@/lib/utils";

export interface BoardReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  /** Already formatted for the visitor's language, e.g. "June 2026". */
  date: string;
}

export function ReviewBoard({ reviews }: { reviews: BoardReview[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const review = reviews[index]!;
  const step = (by: number) => setIndex((i) => (i + by + reviews.length) % reviews.length);

  return (
    <div>
      {/* Every review lies in the same cell, so the board keeps one height. */}
      <div className="board grid p-6 sm:p-10" aria-live="polite">
        {reviews.map((r, i) => (
          <figure
            key={r.id}
            aria-hidden={i !== index}
            className={cn(
              "col-start-1 row-start-1 flex flex-col justify-between gap-6",
              i === index ? "enter" : "invisible",
            )}
          >
            <blockquote className="font-display text-[clamp(1.25rem,1.1rem+0.8vw,1.75rem)] leading-snug">
              “{r.comment}”
            </blockquote>
            <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-bold">{r.name}</span>
              <span
                role="img"
                aria-label={interpolate(t.reviews.starsLabel, { rating: r.rating })}
                className="inline-flex gap-0.5"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    aria-hidden="true"
                    className={cn("h-5 w-5 text-warm", n <= r.rating && "fill-warm")}
                  />
                ))}
              </span>
              <span className="text-ink-soft">{r.date}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {reviews.length > 1 && (
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t.common.previous}
            className="knob border border-line bg-paper"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <PillTabs
            label={t.reviews.eyebrow}
            items={reviews.map((r) => ({ key: r.id, label: r.name }))}
            value={review.id}
            onChange={(id) => setIndex(reviews.findIndex((r) => r.id === id))}
            className="min-w-0 [&>div]:bg-paper"
          />
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t.common.next}
            className="knob bg-brand text-brand-ink"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
