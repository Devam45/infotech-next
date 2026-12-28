import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";

interface Props {
  category?: { name: string; slug: string };
}

/** The way back: to all stock, and to the product's own shelf. */
export async function Breadcrumb({ category }: Props) {
  const { t } = await getI18n();
  return (
    <nav aria-label={t.product.breadcrumb} className="flex flex-wrap items-center gap-x-6">
      <Link href="/inventory" className="link -ml-1">
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        {interpolate(t.walk.backTo, { stop: t.product.inventory })}
      </Link>
      {category && (
        <Link href={`/inventory?category=${category.slug}`} className="link text-aqua">
          {category.name}
        </Link>
      )}
    </nav>
  );
}
