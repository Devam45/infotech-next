import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { ProductForm } from "../../ProductForm";
import { ProductImagesPanel } from "./ProductImagesPanel";

interface Props {
  params: { id: string };
}

export default async function EditProductPage({ params }: Props) {
  const [product, categories, rawImages] = await Promise.all([
    container.productRepository.findById(params.id),
    container.categoryRepository.findAllActive(),
    container.productImageService.list(params.id),
  ]);
  if (!product) notFound();

  // Hydrate each image with its public URL — the panel needs URLs to render.
  const images = rawImages.map((img) => ({
    ...img,
    url: container.productImageService.getUrl(img.storage_path),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Edit product</h1>
        <p className="text-sm text-gray-500">{product.name}</p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <ProductForm categories={categories} product={product} />
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <ProductImagesPanel productId={product.id} initialImages={images} />
      </div>
    </div>
  );
}
