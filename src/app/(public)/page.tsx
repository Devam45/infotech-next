import { Suspense } from "react";
import { HomeHero } from "./HomeHero";
import { HomeServices } from "./HomeServices";
import { HomePartners } from "./HomePartners";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { HomeFeaturedProductsSkeleton } from "./HomeFeaturedProductsSkeleton";
import { HomeReviewsSkeleton } from "./HomeReviewsSkeleton";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Computers, Repairs & Authorized Dealer in Dombivli East",
  description:
    "Family-run computer shop in Dombivli East since 2010 — authorized dealer for Dell, Acer, Asus, HP, Lenovo and Intel. Laptops, desktops, peripherals, on-site repairs, and printer service.",
  path: "/",
});

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeServices />
      <HomePartners />

      {/* Suspense boundary: streams in featured products once DB responds */}
      <Suspense fallback={<HomeFeaturedProductsSkeleton />}>
        <HomeFeaturedProducts />
      </Suspense>

      {/* Suspense boundary: streams in reviews independently */}
      <Suspense fallback={<HomeReviewsSkeleton />}>
        <HomeReviews />
      </Suspense>

      <HomeOwner />
      <HomeCTA />
    </>
  );
}
