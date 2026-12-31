import { notFound } from "next/navigation";
import { summary } from "@/lib/summary";
import type { Metadata } from "next";
import { container } from "@/infrastructure/container";
import { publicPrices } from "@/infrastructure/public-prices";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { JsonLd } from "@/components/seo/JsonLd";
import type { Product } from "@/ports/types";
import { Breadcrumb } from "./Breadcrumb";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { OptionalSection } from "@/components/OptionalSection";
import { RelatedProducts } from "./RelatedProducts";
import { productTitle } from "@/lib/product-title";
import { samplePicture } from "@/lib/sample-pictures";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadProduct(id: string): Promise<Product | null> {
  if (!UUID.test(id)) return null;
  const product = await container.productRepository.findById(id);
  return product && product.is_active ? publicPrices(product) : null;
}

function displayName(p: Product): string {
  return productTitle(p.brand, p.name);
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const { t } = await getI18n();
  const product = await loadProduct(params.id).catch(() => null);
  if (!product) {
    return pageMetadata({
      title: t.meta.product.notFoundTitle,
      description: t.meta.product.notFoundDescription,
      path: `/inventory/${params.id}`,
      noindex: true,
    });
  }
  const imageUrls = await container.productImageService
    .primaryImageUrls([product.id])
    .catch(() => ({}) as Record<string, string>);
  return pageMetadata({
    title: t.meta.product.title,
    description: t.meta.product.description,
    path: `/inventory/${product.id}`,
    image: imageUrls[product.id],
    vars: {
      name: displayName(product),
      summary: summary(product.description, 120),
    },
  });
}

export default async function ProductDetailPage(props: PageProps) {
  const params = await props.params;
  const product = await loadProduct(params.id);
  if (!product) notFound();

  const [images, category, shop] = await Promise.all([
    container.productImageRepository.findByProductId(product.id),
    product.category_id ? container.categoryRepository.findById(product.category_id) : null,
    getShopSettings(),
  ]);
  const { t } = await getI18n();

  const galleryImages = [...images]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      url: container.productImageService.getUrl(img.storage_path),
      isPrimary: img.is_primary,
    }));

  const name = displayName(product);
  const url = `${SITE_URL}/inventory/${product.id}`;

  // Structured data. Prices are published as a range (AggregateOffer),
  // consistent with the no-exact-prices policy (ADR-007).
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: product.description ?? name,
    sku: product.id,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(galleryImages.length > 0 ? { image: galleryImages.map((i) => i.url) } : {}),
    itemCondition:
      product.condition === "refurbished"
        ? "https://schema.org/RefurbishedCondition"
        : "https://schema.org/NewCondition",
    offers: {
      "@type": "AggregateOffer",
      url,
      priceCurrency: "INR",
      ...(product.price_min != null ? { lowPrice: product.price_min } : {}),
      ...(product.price_max != null ? { highPrice: product.price_max } : {}),
      availability:
        product.quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: shop.shop_name },
    },
  };

  const categoryLabel = category ? (t.categories[category.slug] ?? category.name) : undefined;
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t.product.home, item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: t.product.inventory,
        item: `${SITE_URL}/inventory`,
      },
      { "@type": "ListItem", position: 3, name, item: url },
    ],
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <div className="mx-auto max-w-[84rem] px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pb-24">
        <Breadcrumb
          category={
            category && categoryLabel ? { name: categoryLabel, slug: category.slug } : undefined
          }
        />
        {/* The picture first on a phone, beside the facts from a tablet up. */}
        <div className="mt-5 grid gap-6 md:grid-cols-2 md:gap-8 lg:gap-16">
          <div className="min-w-0 md:sticky md:top-[calc(var(--head)+1.5rem)] md:self-start">
            <ProductGallery
              images={galleryImages}
              sample={samplePicture(product.id, category?.slug)}
              productName={name}
              brand={product.brand ?? product.name.split(" ")[0] ?? product.name}
            />
          </div>
          <div className="min-w-0">
            <ProductInfo
              product={{
                name: product.name,
                displayName: name,
                brand: product.brand,
                model: product.model,
                description: product.description,
                condition: product.condition,
                isFeatured: product.is_featured,
                inStock: product.quantity > 0,
                priceMin: product.price_min,
                priceMax: product.price_max,
                specs: Object.entries(product.specs ?? {})
                  .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
                  .map(([k, v]) => [k, String(v)] as [string, string]),
              }}
            />
          </div>
        </div>
        <OptionalSection name="related products">
          <RelatedProducts product={product} />
        </OptionalSection>
      </div>
    </>
  );
}
