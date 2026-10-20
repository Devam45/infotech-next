"use client";

import { Star } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

type Rating = 1 | 2 | 3 | 4 | 5;

interface DisplayProps {
  rating: Rating;
  size?: "sm" | "md";
}

/** Read-only star display. */
export function StarRating({ rating, size = "sm" }: DisplayProps) {
  const { t } = useI18n();
  const px = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={interpolate(t.reviews.starsLabel, { rating })}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={`${px} ${n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`}
        />
      ))}
    </div>
  );
}

interface PickerProps {
  value: Rating;
  onChange: (rating: Rating) => void;
}

/** Interactive picker used in the "Add review" form. */
export function StarRatingPicker({ value, onChange }: PickerProps) {
  const { t } = useI18n();
  return (
    <div
      className="inline-flex items-center gap-1"
      role="radiogroup"
      aria-label={t.admin.reviews.rating}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={interpolate(t.admin.reviews.stars, { n })}
          onClick={() => onChange(n as Rating)}
          className="rounded p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Star
            className={`h-6 w-6 ${
              n <= value
                ? "fill-amber-400 text-amber-400"
                : "text-muted-foreground/40 hover:text-amber-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}
