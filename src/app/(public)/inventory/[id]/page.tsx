import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { container } from "@/infrastructure/container";
import { Breadcrumb } from "./Breadcrumb";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { RelatedProducts } from "./RelatedProducts";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata, SITE_URL, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { id: string };
}

/**
 * Per-product metadata. Each product detail page gets its own title,
 * description, and OG image. Returns the global default if the product
 * isn't found (so the not-found page still gets reasonable metadata).
 *
 * Note: this calls the same repositories as the page body below. Next.js
 * dedupes identical fetches within a single request via React cache, so
 * we don't pay twice for the same product lookup — assuming the
 * underlying repository methods use cache-aware fetching. If you see
 * doubled queries in production, wrap repository methods in React.cache().
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const product = await container.productRepository.findById(params.id);
    if (!product || !product.is_active) {
      return buildMetadata({
        title: "Product not found",
        description: "This product could not be found in our inventory.",
        path: `/inventory/${params.id}`,
      });
    }

    const titlePart = `${product.brand} ${product.name}`;
    const description =
      product.description ??
      `${product.brand} ${product.name} available at ${SITE_NAME} in Dombivli East. View specs and contact us for pricing.`;

    // Try to use the primary product image as OG image. Falls back to
    // the default site OG image if no images are uploaded yet.
    let ogImage: string | undefined;
    try {
      const images = await container.productImageRepository.findByProductId(product.id);
      const primary = images.find((img) => img.is_primary) ?? images[0];
      if (primary?.storage_path) {
        ogImage = container.storageProvider.getPublicUrl("product-images", primary.storage_path);
      }
    } catch {
      // Image lookup failed — just use default OG image
    }

    return buildMetadata({
      title: titlePart,
      description: description.slice(0, 160),
      path: `/inventory/${params.id}`,
      ogImage,
    });
  } catch {
    return buildMetadata({
      title: "Product",
      description: "Product detail page",
      path: `/inventory/${params.id}`,
    });
  }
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

  // 5. Build Product JSON-LD for rich Google results.
  //    Schema.org/Product spec: https://schema.org/Product
  //    We give Google brand, SKU (using id), images, and an Offer with
  //    price_min as price (or omit price entirely if neither field is set).
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.brand} ${product.name}`,
    description:
      product.description ?? `${product.brand} ${product.name} available at ${SITE_NAME}`,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    sku: product.id,
  };

  // Include image URLs if we have any
  if (galleryImages.length > 0) {
    productJsonLd.image = galleryImages.map((img) => img.url);
  }

  // Include an Offer block. Price is included only if price_min is set.
  // We reach this code path only when product.is_active is true, so
  // availability is always InStock here.
  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url: `${SITE_URL}/inventory/${product.id}`,
    priceCurrency: "INR",
    availability: "https://schema.org/InStock",
    seller: {
      "@type": "Organization",
      name: SITE_NAME,
    },
  };
  // Cast to access optional pricing fields. Adjust field names if your
  // Product type uses different names (e.g. min_price, price, sale_price).
  const productWithPricing = product as typeof product & {
    price_min?: number | null;
    price_max?: number | null;
  };
  if (productWithPricing.price_min != null) {
    offer.price = productWithPricing.price_min;
  }
  productJsonLd.offers = offer;

  // 6. Build BreadcrumbList JSON-LD for breadcrumbs in search results.
  //    Schema.org/BreadcrumbList: https://schema.org/BreadcrumbList
  //    Three levels: Home → Inventory → This product.
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Inventory",
        item: `${SITE_URL}/inventory`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${product.brand} ${product.name}`,
        item: `${SITE_URL}/inventory/${product.id}`,
      },
    ],
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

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
    </>
  );
}
