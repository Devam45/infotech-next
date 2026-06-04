import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface Props {
  category?: { name: string; slug: string };
  productName: string;
}

export function Breadcrumb({ category, productName }: Props) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-slate-400">
        <li>
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition-colors hover:text-brand-accent"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="sr-only">Home</span>
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="h-3.5 w-3.5" />
        </li>
        <li>
          <Link href="/inventory" className="transition-colors hover:text-brand-accent">
            Inventory
          </Link>
        </li>
        {category && (
          <>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <Link
                href={`/inventory?category=${category.slug}`}
                className="transition-colors hover:text-brand-accent"
              >
                {category.name}
              </Link>
            </li>
          </>
        )}
        <li aria-hidden="true">
          <ChevronRight className="h-3.5 w-3.5" />
        </li>
        <li
          className="line-clamp-1 max-w-[200px] font-medium text-slate-700 dark:text-slate-300"
          title={productName}
        >
          {productName}
        </li>
      </ol>
    </nav>
  );
}
