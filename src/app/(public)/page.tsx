import { HomeHero } from "./HomeHero";
import { HomeServices } from "./HomeServices";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Computers, Repairs & CCTV in Dombivli East",
  description:
    "Family-run computer shop in Dombivli East since 2010. Laptops, desktops, on-site repairs, CCTV installations, printers, and networking — honest pricing and real service.",
  path: "/",
});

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
