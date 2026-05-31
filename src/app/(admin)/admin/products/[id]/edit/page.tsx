import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { ProductForm } from "../../ProductForm";

interface Props {
  params: { id: string };
}

export default async function EditProductPage({ params }: Props) {
  const [product, categories] = await Promise.all([
    container.productRepository.findById(params.id),
    container.categoryRepository.findAllActive(),
  ]);
  if (!product) notFound();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Edit product</h1>
        <p className="text-sm text-gray-500">{product.name}</p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <ProductForm categories={categories} product={product} />
      </div>
    </div>
  );
}
