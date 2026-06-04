import { CheckCircle2, XCircle, MessageCircle, Phone, MapPin } from "lucide-react";
import type { Product } from "@/ports/types";

interface Props {
  product: Product;
}

function formatPrice(p: Product): string {
  if (p.price_min === null && p.price_max === null) return "Contact for price";
  if (p.price_min === p.price_max) return `₹${p.price_min?.toLocaleString("en-IN")}`;
  return `₹${p.price_min?.toLocaleString("en-IN") ?? "?"} – ₹${p.price_max?.toLocaleString("en-IN") ?? "?"}`;
}

export function ProductInfo({ product }: Props) {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waMessage = `Hi! I'm interested in: ${product.name}${product.brand ? ` (${product.brand})` : ""}. Can you tell me more?`;
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(waMessage)}`;

  const inStock = (product.quantity ?? 0) > 0;

  // specs is a JSONB object; iterate entries safely
  const specEntries =
    product.specs && typeof product.specs === "object"
      ? Object.entries(product.specs as Record<string, unknown>).filter(
          ([, v]) => v !== null && v !== "",
        )
      : [];

  return (
    <div className="space-y-6">
      {/* Badges + brand */}
      <div className="flex flex-wrap items-center gap-2">
        {product.brand && (
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {product.brand}
          </span>
        )}
        {product.is_featured && (
          <span className="rounded-full bg-brand-accent px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-sm">
            Featured
          </span>
        )}
        {product.condition === "refurbished" && (
          <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-sm">
            Refurbished
          </span>
        )}
      </div>

      {/* Title + model */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {product.name}
        </h1>
        {product.model && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Model: {product.model}</p>
        )}
      </div>

      {/* Price + stock pill */}
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-3xl font-bold text-brand dark:text-brand-light">
          {formatPrice(product)}
        </p>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            inStock
              ? "bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
          }`}
        >
          {inStock ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
          {inStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      {/* Description */}
      {product.description && (
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
            About this product
          </h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {product.description}
          </p>
        </div>
      )}

      {/* Specs table */}
      {specEntries.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
            Specifications
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 rounded-2xl border border-slate-200/60 bg-white/60 p-5 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40 sm:grid-cols-2">
            {specEntries.map(([key, value]) => (
              <div
                key={key}
                className="flex justify-between border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-700/40 sm:border-0"
              >
                <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">{key}</dt>
                <dd className="text-sm text-slate-900 dark:text-white">{String(value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* CTA panel */}
      <div className="rounded-2xl border border-slate-200/60 bg-gradient-to-br from-white/80 to-slate-50/80 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:from-slate-800/60 dark:to-slate-900/60">
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          Interested? Get in touch.
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          We&apos;ll confirm availability and walk you through options. Typical WhatsApp reply ~5
          min.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition-all hover:scale-[1.02] hover:shadow-lg"
          >
            <MessageCircle className="h-5 w-5" />
            WhatsApp us about this
          </a>
          <a
            href={`tel:${phone}`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Phone className="h-5 w-5 text-brand-accent" />
            Call shop
          </a>
        </div>
        <a
          href="https://www.google.com/maps/search/?api=1&query=Infotech+Systems+and+Solutions+Dombivli+East"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:underline"
        >
          <MapPin className="h-3.5 w-3.5" />
          Or visit the shop in Dombivli East
        </a>
      </div>
    </div>
  );
}
