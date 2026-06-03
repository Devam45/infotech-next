import { HomeHero } from "./HomeHero";
import { HomeServices } from "./HomeServices";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeServices />
      <HomeFeaturedProducts />
      <HomeReviews />
      <HomeOwner />
      <HomeCTA />
    </>
  );
}
