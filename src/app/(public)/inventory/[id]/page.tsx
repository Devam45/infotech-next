import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { Breadcrumb } from "./Breadcrumb";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { RelatedProducts } from "./RelatedProducts";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { id: string };
}

export default async function ProductDetailPage({ params }: PageProps) {
  // 1. Fetch product first — if not found or inactive, 404
  const product = await container.productRepository.findById(params.id);
  if (!product || !product.is_active) {
    notFound();
  }

  // 2. Fetch images + category in parallel
  const [images, category] = await Promise.all([
    container.productImageRepository.findByProductId(product.id),
    product.category_id
      ? container.categoryRepository.findById(product.category_id)
      : Promise.resolve(null),
  ]);

  // 3. Sort images: primary first, then by sort_order
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });

  // 4. Build gallery image list with public URLs
  const galleryImages = sortedImages.map((img) => ({
    id: img.id,
    url: container.storageProvider.getPublicUrl("product-images", img.storage_path),
    isPrimary: img.is_primary,
  }));

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        category={category ? { name: category.name, slug: category.slug } : undefined}
        productName={product.name}
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={galleryImages} productName={product.name} />
        <ProductInfo product={product} />
      </div>

      <RelatedProducts categoryId={product.category_id ?? null} currentProductId={product.id} />
    </div>
  );
}
