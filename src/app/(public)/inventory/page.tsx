import { container } from "@/infrastructure/container";
import type { Product, ProductFilter } from "@/ports/types";
import { InventoryFilters } from "./InventoryFilters";
import { ProductCard } from "./ProductCard";
import { InventoryPagination } from "./InventoryPagination";
import { EmptyState } from "./EmptyState";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Inventory — Laptops, Desktops, Printers & CCTV",
  description:
    "Browse our current inventory of new and refurbished laptops, desktops, printers, CCTV systems, and accessories. Filter by category, brand, or price.",
  path: "/inventory",
});

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

interface PageProps {
  searchParams: {
    q?: string;
    category?: string;
    brand?: string;
    page?: string;
  };
}

interface ProductWithImage {
  product: Product;
  imageUrl: string | null;
}

async function getProductsForListing(filter: ProductFilter): Promise<ProductWithImage[]> {
  const products = await container.productRepository.find(filter);

  return Promise.all(
    products.map(async (product) => {
      const images = await container.productImageRepository.findByProductId(product.id);
      const primary = images.find((img) => img.is_primary) ?? images[0] ?? null;
      const imageUrl = primary
        ? container.storageProvider.getPublicUrl("product-images", primary.storage_path)
        : null;
      return { product, imageUrl };
    }),
  );
}

export default async function InventoryPage({ searchParams }: PageProps) {
  const searchTerm = searchParams.q?.trim() || undefined;
  const categorySlug = searchParams.category?.trim() || undefined;
  const brand = searchParams.brand?.trim() || undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const [categories, brands] = await Promise.all([
    container.categoryRepository.findAllActive(),
    container.productRepository.findDistinctBrands(),
  ]);
  const categoryId = categorySlug ? categories.find((c) => c.slug === categorySlug)?.id : undefined;

  const filter: ProductFilter = {
    search: searchTerm,
    category_id: categoryId,
    brand,
    limit: PAGE_SIZE,
    offset,
  };

  const [productsWithImages, totalCount] = await Promise.all([
    getProductsForListing(filter),
    container.productRepository.count(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasResults = productsWithImages.length > 0;
  const isFiltered = Boolean(searchTerm || categorySlug || brand);

  const baseQuery: Record<string, string> = {};
  if (searchTerm) baseQuery.q = searchTerm;
  if (categorySlug) baseQuery.category = categorySlug;
  if (brand) baseQuery.brand = brand;

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Hero strip */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          Inventory
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          Find your next computer
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          Laptops, desktops, printers, CCTV, accessories — search by name, brand, or category.
          Honest pricing and on-site setup included.
        </p>
      </div>

      {/* Filters */}
      <div className="mx-auto mt-10 max-w-4xl">
        <InventoryFilters categories={categories} brands={brands} />
      </div>

      {/* Results meta line */}
      {hasResults && (
        <div className="mt-8 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <p>
            {totalCount === 1 ? "1 product" : `${totalCount} products`}
            {isFiltered ? " match" : " in catalog"}
            {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
          </p>
        </div>
      )}

      {/* Grid OR empty state */}
      {hasResults ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {productsWithImages.map(({ product, imageUrl }) => (
            <ProductCard key={product.id} product={product} imageUrl={imageUrl} />
          ))}
        </div>
      ) : (
        <EmptyState searchTerm={searchTerm} />
      )}

      {/* Pagination */}
      {hasResults && (
        <InventoryPagination currentPage={page} totalPages={totalPages} baseQuery={baseQuery} />
      )}
    </div>
  );
}
