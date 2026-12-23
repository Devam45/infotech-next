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
  "h-11 w-auto min-w-[160px] rounded-full border border-line/70 bg-paper px-4 text-[15px] shadow-soft";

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

  // One category is no choice: the menu appears once a second one has products.
  const showCategories = categories.length > 1;
  const hasActiveFilters =
    currentQ !== "" ||
    (showCategories && currentCategory !== ALL_VALUE) ||
    currentBrand !== ALL_VALUE;

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} role="search" className="group relative">
        <label htmlFor="inventory-search" className="sr-only">
          {t.inventory.searchLabel}
        </label>
        <div className="flex items-center rounded-2xl border border-line/70 bg-paper shadow-soft transition-colors focus-within:border-brand">
          <Search
            className="pointer-events-none ml-4 h-5 w-5 shrink-0 text-ink-soft"
            aria-hidden="true"
          />
          <input
            id="inventory-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t.inventory.searchPlaceholder}
            maxLength={200}
            className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-ink-soft focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                if (currentQ) updateParams({ q: null, page: null });
              }}
              className="inline-flex h-11 w-11 items-center justify-center text-ink-soft transition-colors hover:text-ink"
              aria-label={t.inventory.clearSearch}
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            aria-label={t.common.search}
            className="m-1.5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-ink px-4 text-[15px] font-semibold text-paper transition-colors hover:bg-ink/85"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t.common.search}</span>
          </button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
          <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
          {t.inventory.semanticHint}
        </p>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-[15px] font-medium text-ink-soft">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {t.inventory.filter}
        </div>
        {showCategories && (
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
        )}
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
            className="h-11 px-3 text-[15px] font-semibold text-ink underline decoration-2 underline-offset-4 transition-colors hover:text-brand"
          >
            {t.inventory.clearAll}
          </button>
        )}
      </div>
    </div>
  );
}
