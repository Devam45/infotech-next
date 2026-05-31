import { container } from "@/infrastructure/container";
import { ProductsFilters } from "./ProductsFilters";
import { ProductsTable } from "./ProductsTable";
import { Pagination } from "./Pagination";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { ProductFilter } from "@/ports/types";

const PAGE_SIZE = 20;

interface PageProps {
  searchParams: {
    q?: string;
    category?: string;
    brand?: string;
    page?: string;
    saved?: string;
    embed_failed?: string;
  };
}

export default async function ProductsPage({ searchParams }: PageProps) {
  // Decode URL state into a typed filter.
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10) || 1);
  const filter: ProductFilter = {
    search: searchParams.q?.trim() || undefined,
    category_id: searchParams.category || undefined,
    brand: searchParams.brand || undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  // Fetch everything in parallel — products, total count, available filters.
  const [products, totalCount, categories] = await Promise.all([
    container.productRepository.find(filter),
    container.productRepository.count({ ...filter, limit: undefined, offset: undefined }),
    container.categoryRepository.findAllActive(),
  ]);

  // Brand list from the visible products (good enough for v1; can extract to a
  // dedicated SELECT DISTINCT call later if it gets noisy).
  const brands = Array.from(
    new Set(products.map((p) => p.brand).filter((b): b is string => Boolean(b))),
  ).sort();

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Products</h1>
          <p className="text-sm text-gray-500">
            {totalCount} {totalCount === 1 ? "product" : "products"}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">Add product</Link>
        </Button>
      </div>

      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          Product saved.
        </div>
      )}
      {searchParams.embed_failed && (
        <div
          role="alert"
          className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          Product saved, but search indexing failed. Open the product and re-save to retry.
        </div>
      )}

      <ProductsFilters categories={categories} brands={brands} />

      {products.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-sm text-gray-500">
            No products match your filters. Try clearing the search or filters above.
          </p>
        </div>
      ) : (
        <>
          <ProductsTable products={products} categories={categories} />
          <Pagination currentPage={page} totalPages={totalPages} searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
