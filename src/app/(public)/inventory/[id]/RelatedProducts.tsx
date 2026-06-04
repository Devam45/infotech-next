import { container } from "@/infrastructure/container";
import { ProductCard } from "../ProductCard";

interface Props {
  categoryId: string | null;
  currentProductId: string;
}

export async function RelatedProducts({ categoryId, currentProductId }: Props) {
  if (!categoryId) return null;

  // Fetch 5 from same category so we can exclude current and still show up to 4
  const related = await container.productRepository.findByCategory(categoryId, 5);
  const filtered = related.filter((p) => p.id !== currentProductId).slice(0, 4);

  if (filtered.length === 0) return null;

  // Fetch primary image for each
  const withImages = await Promise.all(
    filtered.map(async (product) => {
      const images = await container.productImageRepository.findByProductId(product.id);
      const primary = images.find((img) => img.is_primary) ?? images[0] ?? null;
      const imageUrl = primary
        ? container.storageProvider.getPublicUrl("product-images", primary.storage_path)
        : null;
      return { product, imageUrl };
    }),
  );

  return (
    <section className="mt-20 border-t border-slate-200/40 pt-12 dark:border-slate-700/40">
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        More like this
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Other products in the same category.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {withImages.map(({ product, imageUrl }) => (
          <ProductCard key={product.id} product={product} imageUrl={imageUrl} />
        ))}
      </div>
    </section>
  );
}
