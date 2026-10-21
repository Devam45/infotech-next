/**
 * "On the counter today": one real item from the shop's stock beside the
 * hero slip — its real photo when it has one (getShopWindow prefers those).
 */

import { getI18n } from "@/i18n/server";
import { ProductCard } from "@/components/public/ProductCard";
import { toProductCardData } from "@/components/public/product-card-data";
import { getShopWindow } from "./HomeFeaturedProducts";

export async function HomeCounter() {
  const { counter, imageUrls } = await getShopWindow();
  if (!counter) return null;
  const { t } = getI18n();

  return (
    <div className="flex h-full flex-col">
      <h2 className="flex h-10 items-center text-[15px] font-semibold text-ink sm:h-14">
        {t.hero.counterTitle}
      </h2>
      <ProductCard
        priority
        stretch
        className="flex-1"
        product={toProductCardData(counter, imageUrls[counter.id] ?? null)}
      />
    </div>
  );
}
