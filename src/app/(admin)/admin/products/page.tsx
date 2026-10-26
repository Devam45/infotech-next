import Link from "next/link";
import { Plus } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import type { ProductFilter } from "@/ports/types";
import { ProductsFilters } from "./ProductsFilters";
import { ProductsTableClient } from "./ProductsTableClient";
import { Pagination } from "./Pagination";
import { listQuery } from "./list-url";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

interface PageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    page?: string;
    saved?: string;
    embed_failed?: string;
  }>;
}

export default async function ProductsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const p = t.admin.products;
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10) || 1);
  const filter: ProductFilter = {
    search: searchParams.q?.trim() || undefined,
    category_id: searchParams.category || undefined,
    brand: searchParams.brand || undefined,
  };

  const [products, totalCount, categories, brands] = await Promise.all([
    container.productRepository.find({
      ...filter,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
    container.productRepository.count(filter),
    container.categoryRepository.findAllActive(),
    container.productRepository.findDistinctBrands(),
  ]);
  const imageUrls = await container.productImageService.primaryImageUrls(products.map((x) => x.id));
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const categoryOptions = categories.map((c) => ({
    id: c.id,
    label: t.categories[c.slug] ?? c.name,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{p.title}</h1>
          <p className="text-sm text-muted-foreground">
            {interpolate(p.count, { count: totalCount })}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            {p.add}
          </Link>
        </Button>
      </div>

      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {p.saved}
        </div>
      )}
      {searchParams.embed_failed && (
        <div
          role="alert"
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {p.embedFailed}
        </div>
      )}

      <ProductsFilters categories={categoryOptions} brands={brands} />

      {products.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {p.empty}
        </div>
      ) : (
        <>
          <ProductsTableClient
            products={products}
            categories={categoryOptions}
            imageUrls={imageUrls}
            back={listQuery(searchParams)}
          />
          <Pagination currentPage={page} totalPages={totalPages} searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
