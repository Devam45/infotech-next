/**
 * Customer reviews: the best-rated, most recent one large in a lifted card,
 * a few more beneath it as cards with the reviewer's initial. Real reviews
 * only (owner-approved).
 */

import { Quote, Star } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import type { Review } from "@/ports/types";

const SHOWN = 4;

/** Owner-featured reviews first; within those, highest rating then newest. */
async function getReviews(): Promise<Review[]> {
  const featured = await container.reviewRepository.findFeatured(6);
  const pool = featured.length >= 3 ? featured : await container.reviewRepository.findAllApproved();
  return [...pool]
    .sort((a, b) => b.rating - a.rating || b.created_at.localeCompare(a.created_at))
    .slice(0, SHOWN);
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={n <= rating ? "h-4 w-4 fill-warm text-warm" : "h-4 w-4 text-ink/20"}
        />
      ))}
    </span>
  );
}

/** The reviewer's first letter on a gradient disc. */
function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-gradient-brand inline-flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export async function HomeReviews() {
  const [reviews, shop] = await Promise.all([getReviews(), getShopSettings()]);
  if (reviews.length === 0) return null;
  const { t, locale } = getI18n();
  const month = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "long",
  });
  const [lead, ...more] = reviews;
  const leadSentences = lead!.comment.match(/[^.!?।]+[.!?।]*\s*/g) ?? [lead!.comment];

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="rise lg:col-span-4">
          <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] font-extrabold text-ink">
            {t.reviews.title}
          </h2>
          <p className="mt-5 max-w-sm text-lg text-ink-soft">
            {interpolate(t.reviews.subtitle, { locality: shop.address_locality })}
          </p>
        </div>

        <figure className="surface rise relative rounded-3xl p-8 sm:p-10 lg:col-span-8">
          <span
            aria-hidden="true"
            className="bg-gradient-brand absolute -top-5 left-8 inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-glow"
          >
            <Quote className="h-5 w-5" />
          </span>
          <blockquote>
            <p className="font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-tight text-ink">
              {leadSentences[0]}
            </p>
            {leadSentences.length > 1 && (
              <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-ink">
                {leadSentences.slice(1).join("")}
              </p>
            )}
          </blockquote>
          <figcaption className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Initial name={lead!.customer_name} />
            <span className="text-lg font-semibold text-ink">{lead!.customer_name}</span>
            <Stars
              rating={lead!.rating}
              label={interpolate(t.reviews.starsLabel, { rating: lead!.rating })}
            />
            <span className="text-[15px] text-ink-soft">
              {month.format(new Date(lead!.created_at))}
            </span>
          </figcaption>
        </figure>
      </div>

      {more.length > 0 && (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {more.map((review) => (
            <li key={review.id} className="surface rise flex flex-col rounded-3xl p-6">
              <blockquote className="text-[17px] leading-relaxed text-ink">
                {review.comment}
              </blockquote>
              <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-5">
                <Initial name={review.customer_name} />
                <span className="font-semibold text-ink">{review.customer_name}</span>
                <Stars
                  rating={review.rating}
                  label={interpolate(t.reviews.starsLabel, { rating: review.rating })}
                />
              </p>
              <p className="text-[15px] text-ink-soft">
                {month.format(new Date(review.created_at))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
