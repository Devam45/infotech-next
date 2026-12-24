/**
 * Customer reviews on a leaf-green wall, best rated and newest first. Real
 * reviews only (owner-approved).
 */

import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { ReviewBoard } from "./ReviewBoard";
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

export async function HomeReviews() {
  const [reviews, shop] = await Promise.all([getReviews(), getShopSettings()]);
  if (reviews.length === 0) return null;
  const { t, locale } = await getI18n();
  const month = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "long",
  });

  return (
    <section className="field-bubble overflow-hidden px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-14">
        <div>
          <h2 className="font-display text-[clamp(2.25rem,1.4rem+2.8vw,3.75rem)]">
            {t.reviews.title}
          </h2>
          <p className="mt-4 max-w-sm text-lg">
            {interpolate(t.reviews.subtitle, { locality: shop.address_locality })}
          </p>
        </div>
        <ReviewBoard
          reviews={reviews.map((r) => ({
            id: r.id,
            name: r.customer_name,
            rating: r.rating,
            comment: r.comment,
            date: month.format(new Date(r.created_at)),
          }))}
        />
      </div>
    </section>
  );
}
