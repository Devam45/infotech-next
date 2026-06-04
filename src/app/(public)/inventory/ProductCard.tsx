import Link from "next/link";
import Image from "next/image";
import { Package } from "lucide-react";
import type { Product } from "@/ports/types";

interface Props {
  product: Product;
  imageUrl: string | null;
}

function formatPrice(p: Product): string {
  if (p.price_min === null && p.price_max === null) return "Contact for price";
  if (p.price_min === p.price_max) return `₹${p.price_min?.toLocaleString("en-IN")}`;
  return `₹${p.price_min?.toLocaleString("en-IN") ?? "?"} – ₹${p.price_max?.toLocaleString("en-IN") ?? "?"}`;
}

export function ProductCard({ product, imageUrl }: Props) {
  return (
    <Link
      href={`/inventory/${product.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/60"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-700/40">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300 dark:text-slate-600">
            <Package className="h-16 w-16" />
          </div>
        )}
        {product.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-brand-accent px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
            Featured
          </span>
        )}
        {product.condition === "refurbished" && (
          <span className="absolute right-3 top-3 rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
            Refurbished
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        {product.brand && (
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {product.brand}
          </p>
        )}
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">
          {product.name}
        </h3>
        {product.model && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{product.model}</p>
        )}
        <div className="mt-auto pt-3">
          <p className="text-base font-bold text-brand dark:text-brand-light">
            {formatPrice(product)}
          </p>
          {product.quantity === 0 && (
            <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
              Currently out of stock
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
