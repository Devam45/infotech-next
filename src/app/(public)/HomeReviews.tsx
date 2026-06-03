import { Star, Quote } from "lucide-react";
import { container } from "@/infrastructure/container";
import type { Review } from "@/ports/types";

const MIN_REVIEWS_TO_SHOW = 1;

async function getReviewsWithFallback(): Promise<Review[]> {
  // 1. Try featured + approved first (admin-curated)
  const featured = await container.reviewRepository.findFeatured(6);
  if (featured.length >= 3) return featured;

  // 2. Fall back to any approved review if not enough featured
  const approved = await container.reviewRepository.findAllApproved();
  return approved.slice(0, 6);
}

function StarBar({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"}`}
        />
      ))}
    </div>
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", { year: "numeric", month: "short" });
}

export async function HomeReviews() {
  const reviews = await getReviewsWithFallback();

  if (reviews.length < MIN_REVIEWS_TO_SHOW) {
    return null;
  }

  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            From our customers
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Words that mean more than ads
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Real reviews from real customers across Dombivli. Every one was left voluntarily, never
            solicited.
          </p>
        </div>

        {/* Horizontal scroll carousel — no JS needed */}
        <div
          className="-mx-4 mt-12 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          style={{ scrollSnapType: "x mandatory" }}
        >
          <div className="flex gap-5">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="group relative flex w-[85%] shrink-0 flex-col rounded-2xl border border-slate-200/60 bg-white/80 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700/60 dark:bg-slate-800/60 sm:w-[420px]"
                style={{ scrollSnapAlign: "start" }}
              >
                <Quote
                  aria-hidden="true"
                  className="absolute right-5 top-5 h-10 w-10 text-brand-accent/10 transition-colors group-hover:text-brand-accent/20"
                />
                <StarBar rating={review.rating} />
                <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{review.comment}&rdquo;
                </p>
                <div className="mt-auto pt-5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {review.customer_name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(review.created_at)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Scroll hint */}
        <p className="mt-3 text-center text-xs text-slate-400 dark:text-slate-500 sm:hidden">
          ← swipe to read more →
        </p>
      </div>
    </section>
  );
}
