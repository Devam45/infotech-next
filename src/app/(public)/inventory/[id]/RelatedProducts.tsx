import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";
import type { Product } from "@/ports/types";
import { ProductCard } from "@/components/public/ProductCard";
import { toProductCardData } from "@/components/public/product-card-data";

const MAX_RELATED = 4;

/**
 * "You might also like" — products closest in meaning to this one, using
 * the stored embeddings. Falls back to the same category when similarity
 * search is unavailable (e.g. before migration 0004 is applied).
 */
async function loadRelated(product: Product): Promise<Product[]> {
  try {
    const similar = await container.productRepository.findSimilar(product.id, MAX_RELATED);
    if (similar.length > 0) return similar;
  } catch (err) {
    logger.warn("similar products unavailable; using category", {
      err: err instanceof Error ? err.message : String(err),
    });
  }
  if (!product.category_id) return [];
  const sameCategory = await container.productRepository.findByCategory(
    product.category_id,
    MAX_RELATED + 1,
  );
  return sameCategory.filter((p) => p.id !== product.id).slice(0, MAX_RELATED);
}

export async function RelatedProducts({ product }: { product: Product }) {
  const related = await loadRelated(product);
  if (related.length === 0) return null;
  const { t } = getI18n();
  const imageUrls = await container.productImageService.primaryImageUrls(related.map((p) => p.id));

  return (
    <section className="mt-20 border-t border-slate-200/40 pt-12 dark:border-slate-700/40">
      <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {t.product.related}
      </h2>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((p) => (
          <ProductCard key={p.id} product={toProductCardData(p, imageUrls[p.id] ?? null)} />
        ))}
      </div>
    </section>
  );
}
