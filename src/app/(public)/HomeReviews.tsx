import { Quote, Star } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import type { Review } from "@/ports/types";

async function getReviews(): Promise<Review[]> {
  // Featured (owner-curated) first; otherwise any approved review.
  const featured = await container.reviewRepository.findFeatured(6);
  if (featured.length >= 3) return featured;
  return (await container.reviewRepository.findAllApproved()).slice(0, 6);
}

export async function HomeReviews() {
  const [reviews, shop] = await Promise.all([getReviews(), getShopSettings()]);
  if (reviews.length === 0) return null;
  const { t, locale } = getI18n();
  const monthFormat = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "short",
  });

  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {t.reviews.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {t.reviews.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {interpolate(t.reviews.subtitle, { locality: shop.address_locality })}
          </p>
        </div>

        <div className="-mx-4 mt-12 snap-x snap-mandatory overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <ul className="flex gap-5">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="group relative flex w-[85%] shrink-0 snap-start flex-col rounded-3xl border border-slate-200/60 bg-white/80 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700/60 dark:bg-slate-800/60 sm:w-[400px]"
              >
                <Quote
                  aria-hidden="true"
                  className="absolute right-5 top-5 h-10 w-10 text-brand-accent/10 transition-colors group-hover:text-brand-accent/20"
                />
                <div
                  className="flex items-center gap-0.5"
                  role="img"
                  aria-label={interpolate(t.reviews.starsLabel, { rating: review.rating })}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      aria-hidden="true"
                      className={`h-4 w-4 ${
                        n <= review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300 dark:text-slate-600"
                      }`}
                    />
                  ))}
                </div>
                <blockquote className="mt-4 line-clamp-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{review.comment}&rdquo;
                </blockquote>
                <div className="mt-auto pt-5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {review.customer_name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {monthFormat.format(new Date(review.created_at))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-center text-xs text-slate-400 dark:text-slate-500 sm:hidden">
          {t.reviews.swipeHint}
        </p>
      </div>
    </section>
  );
}
