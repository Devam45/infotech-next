import { container } from "@/infrastructure/container";
import { ProductForm } from "../ProductForm";

export default async function NewProductPage() {
  const categories = await container.categoryRepository.findAllActive();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Add product</h1>
        <p className="text-sm text-gray-500">
          New product. Embedding for semantic search runs automatically on save.
        </p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
