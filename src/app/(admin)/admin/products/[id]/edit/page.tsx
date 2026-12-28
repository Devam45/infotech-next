import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { ProductForm } from "../../ProductForm";
import { ProductImagesPanel } from "./ProductImagesPanel";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; photos?: string; back?: string }>;
}

export default async function EditProductPage(props: Props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const [product, categories, rawImages] = await Promise.all([
    container.productRepository.findById(params.id),
    container.categoryRepository.findAllActive(),
    container.productImageService.list(params.id),
  ]);
  if (!product) notFound();

  const images = rawImages.map((img) => ({
    ...img,
    url: container.productImageService.getUrl(img.storage_path),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.products.editTitle}</h1>
        <p className="text-sm text-muted-foreground">{product.name}</p>
      </div>
      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-ok/30 bg-ok/10 px-4 py-2.5 text-sm text-ok"
        >
          {t.admin.products.saved}
        </div>
      )}
      {searchParams.photos === "failed" && (
        <div
          role="alert"
          className="rounded-md border border-warm/40 bg-warm/15 px-4 py-2.5 text-sm text-ink"
        >
          {t.admin.photoFill.uploadFailed}
        </div>
      )}
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <ProductImagesPanel productId={product.id} initialImages={images} />
      </div>
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <ProductForm
          categories={categories.map((c) => ({ id: c.id, label: t.categories[c.slug] ?? c.name }))}
          product={product}
          back={searchParams.back}
        />
      </div>
    </div>
  );
}
