import { Sparkles } from "lucide-react";
import { container } from "@/infrastructure/container";
import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { logger } from "@/lib/logger";
import type { Product, ProductFilter } from "@/ports/types";
import { ProductCard } from "@/components/public/ProductCard";
import { toProductCardData } from "@/components/public/product-card-data";
import { InventoryFilters } from "./InventoryFilters";
import { InventoryPagination } from "./InventoryPagination";
import { EmptyState } from "./EmptyState";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.inventory.title,
    description: t.meta.inventory.description,
    path: "/inventory",
  });
}

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

interface PageProps {
  searchParams: Promise<{ q?: string; category?: string; brand?: string; page?: string }>;
}

interface Listing {
  products: Product[];
  total: number;
  /** True when semantic search failed and name matching was used instead. */
  usedFallback: boolean;
}

async function loadListing(
  query: string | undefined,
  filter: ProductFilter,
  categorySlug: string | undefined,
  page: number,
): Promise<Listing> {
  if (!query) {
    const paged = { ...filter, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
    const [products, total] = await Promise.all([
      container.productRepository.find(paged),
      container.productRepository.count(filter),
    ]);
    return { products, total, usedFallback: false };
  }

  try {
    // Meaning-based search ranked by relevance, then paged in memory.
    const ranked = await container.productService.semanticSearch(query, {
      categorySlug,
      brand: filter.brand,
    });
    const start = (page - 1) * PAGE_SIZE;
    return {
      products: ranked.slice(start, start + PAGE_SIZE),
      total: ranked.length,
      usedFallback: false,
    };
  } catch (err) {
    // Embedding API outage: degrade to name matching rather than an error page.
    logger.warn("semantic inventory search failed; using name matching", {
      err: err instanceof Error ? err.message : String(err),
    });
    const withSearch = { ...filter, search: query };
    const [products, total] = await Promise.all([
      container.productRepository.find({
        ...withSearch,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
      container.productRepository.count(withSearch),
    ]);
    return { products, total, usedFallback: true };
  }
}

export default async function InventoryPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const query = searchParams.q?.trim().slice(0, 200) || undefined;
  const categorySlug = searchParams.category?.trim() || undefined;
  const brand = searchParams.brand?.trim() || undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);

  const [categories, brands, listed] = await Promise.all([
    container.categoryRepository.findAllActive(),
    container.productRepository.findDistinctBrands(),
    // shortcut: up to 1000 listed products (cached, slim rows); use a grouped
    // count if the catalogue ever grows past that.
    container.productRepository.find({ is_active: true, limit: 1000 }),
  ]);
  const categoryId = categorySlug ? categories.find((c) => c.slug === categorySlug)?.id : undefined;

  // Public listing: never show products the owner has hidden.
  const filter: ProductFilter = { category_id: categoryId, brand, is_active: true };
  const listing = await loadListing(query, filter, categorySlug, page);
  const imageUrls = await container.productImageService.primaryImageUrls(
    listing.products.map((p) => p.id),
  );

  const totalPages = Math.max(1, Math.ceil(listing.total / PAGE_SIZE));
  const hasResults = listing.products.length > 0;
  const isFiltered = Boolean(categorySlug || brand);

  const baseQuery: Record<string, string> = {};
  if (query) baseQuery.q = query;
  if (categorySlug) baseQuery.category = categorySlug;
  if (brand) baseQuery.brand = brand;

  // Only categories with something to show (plus the one in the URL, so an
  // old link still shows its filter): an empty filter is a dead end.
  const listedCategories = new Set(listed.map((p) => p.category_id));
  const categoryOptions = categories
    .filter((c) => listedCategories.has(c.id) || c.slug === categorySlug)
    .map((c) => ({ slug: c.slug, label: t.categories[c.slug] ?? c.name }));

  const countLabel =
    listing.total === 1
      ? t.inventory.countOne
      : interpolate(t.inventory.countMany, { count: listing.total });

  return (
    <div className="wall-coral">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        {query && page === 1 && (
          // Zero-result searches are the "unmet demand" signal (kpi-definitions.md).
          <TrackOnMount
            name="inventory_search"
            surface="inventory"
            properties={{
              query: query.slice(0, 100),
              result_count: listing.total,
              used_fallback: listing.usedFallback,
              ...(categorySlug && { category: categorySlug }),
              ...(brand && { brand }),
            }}
          />
        )}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="enter lg:col-span-5">
            <h1 className="font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
              {t.inventory.title}
            </h1>
            <p className="mt-4 max-w-md text-lg text-ink-soft">{t.inventory.subtitle}</p>
          </div>
          <div className="enter lg:col-span-7" style={{ ["--d" as string]: "100ms" }}>
            <InventoryFilters categories={categoryOptions} brands={brands} />
            {listing.usedFallback && (
              <p className="mt-3 text-[15px] text-ink-soft" role="status">
                {t.inventory.searchFallback}
              </p>
            )}
          </div>
        </div>

        {hasResults && (
          <div className="mt-14 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink">
              {query ? (
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
                  {interpolate(t.inventory.bestMatches, { query })}
                </span>
              ) : (
                <>
                  {countLabel} {isFiltered ? t.inventory.matching : t.inventory.inCatalog}
                </>
              )}
            </h2>
            {totalPages > 1 && (
              <p className="text-[15px] text-ink-soft">
                {interpolate(t.common.pageOf, { page, total: totalPages })}
              </p>
            )}
          </div>
        )}

        {hasResults ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listing.products.map((product, index) => (
              <ProductCard
                key={product.id}
                className="rise"
                product={toProductCardData(product, imageUrls[product.id] ?? null)}
                priority={index < 2}
              />
            ))}
          </div>
        ) : (
          <EmptyState searchTerm={query} />
        )}

        {hasResults && (
          <InventoryPagination currentPage={page} totalPages={totalPages} baseQuery={baseQuery} />
        )}
      </div>
    </div>
  );
}
