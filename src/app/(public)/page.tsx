import { Suspense } from "react";
import { HomeHero } from "./HomeHero";
import { HomeCounter } from "./HomeCounter";
import { HomeServices } from "./HomeServices";
import { HomePartners } from "./HomePartners";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { HomeFeaturedProductsSkeleton } from "./HomeFeaturedProductsSkeleton";
import { HomeReviewsSkeleton } from "./HomeReviewsSkeleton";
import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = getI18n();
  return pageMetadata({
    title: t.meta.home.title,
    description: t.meta.home.description,
    path: "/",
  });
}

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <HomeHero
        aside={
          <Suspense fallback={null}>
            <HomeCounter />
          </Suspense>
        }
      />
      <HomeServices />
      <HomePartners />
      {/* Suspense boundaries stream DB-backed sections independently. */}
      <Suspense fallback={<HomeFeaturedProductsSkeleton />}>
        <HomeFeaturedProducts />
      </Suspense>
      <Suspense fallback={<HomeReviewsSkeleton />}>
        <HomeReviews />
      </Suspense>
      <HomeOwner />
      <HomeCTA />
    </>
  );
}
