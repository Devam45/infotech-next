import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { ProductForm } from "../ProductForm";

export default async function NewProductPage() {
  const { t } = await getI18n();
  const categories = await container.categoryRepository.findAllActive();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.products.newTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.products.newSubtitle}</p>
      </div>
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <ProductForm
          categories={categories.map((c) => ({ id: c.id, label: t.categories[c.slug] ?? c.name }))}
        />
      </div>
    </div>
  );
}
