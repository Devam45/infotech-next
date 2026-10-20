"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/i18n/client";

interface Props {
  categories: Array<{ slug: string; label: string }>;
  brands: string[];
}

const ALL_VALUE = "__all__";

const selectClass =
  "h-9 w-auto min-w-[150px] rounded-full border-slate-200/60 bg-white/80 px-4 text-sm shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60";

export function InventoryFilters({ categories, brands }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") ?? "";
  const currentCategory = searchParams.get("category") ?? ALL_VALUE;
  const currentBrand = searchParams.get("brand") ?? ALL_VALUE;
  const [searchInput, setSearchInput] = useState(currentQ);

  // Keep the box in sync when the URL changes (back button, "clear all").
  useEffect(() => setSearchInput(currentQ), [currentQ]);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "" || value === ALL_VALUE) params.delete(key);
      else params.set(key, value);
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `/inventory?${qs}` : "/inventory"));
  }

  // Semantic search runs an embedding per query, so search on submit rather
  // than on every keystroke.
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null, page: null });
  }

  const hasActiveFilters =
    currentQ !== "" || currentCategory !== ALL_VALUE || currentBrand !== ALL_VALUE;

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} role="search" className="group relative">
        <label htmlFor="inventory-search" className="sr-only">
          {t.inventory.searchLabel}
        </label>
        <div
          aria-hidden="true"
          className="absolute -inset-0.5 rounded-[1.1rem] bg-gradient-to-r from-brand/40 via-brand-accent/40 to-brand/40 opacity-0 blur transition-opacity duration-300 group-focus-within:opacity-100"
        />
        <div className="relative flex items-center rounded-2xl border border-slate-200/60 bg-white/90 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/80">
          <Search
            className="pointer-events-none ml-4 h-5 w-5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="inventory-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t.inventory.searchPlaceholder}
            maxLength={200}
            className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-slate-900 outline-none placeholder:text-slate-400 dark:text-white [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                if (currentQ) updateParams({ q: null, page: null });
              }}
              className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              aria-label={t.inventory.clearSearch}
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="m-2 inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t.common.search}</span>
          </button>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1 text-xs text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3 w-3 text-brand-accent" aria-hidden="true" />
          {t.inventory.semanticHint}
        </p>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {t.inventory.filter}
        </div>
        <Select
          value={currentCategory}
          onValueChange={(v) => updateParams({ category: v, page: null })}
        >
          <SelectTrigger className={selectClass} aria-label={t.inventory.category}>
            <SelectValue placeholder={t.inventory.category} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>{t.inventory.allCategories}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.slug} value={cat.slug}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={currentBrand} onValueChange={(v) => updateParams({ brand: v, page: null })}>
          <SelectTrigger className={selectClass} aria-label={t.inventory.brand}>
            <SelectValue placeholder={t.inventory.brand} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>{t.inventory.allBrands}</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              startTransition(() => router.push("/inventory"));
            }}
            className="h-9 rounded-full px-3 text-xs font-medium text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-300"
          >
            {t.inventory.clearAll}
          </button>
        )}
      </div>
    </div>
  );
}
