"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, SlidersHorizontal } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Category } from "@/ports/types";

interface Props {
  categories: Category[];
  brands: string[];
}

const ALL_VALUE = "__all__";

export function InventoryFilters({ categories, brands }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);

  const currentQ = searchParams.get("q") ?? "";
  const currentCategory = searchParams.get("category") ?? ALL_VALUE;
  const currentBrand = searchParams.get("brand") ?? ALL_VALUE;

  // Local search state — debounced before pushing to URL
  const [searchInput, setSearchInput] = useState(currentQ);

  // Track when client mount happens so we can safely render URL-derived state
  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync local search when URL changes externally (e.g. clear all)
  useEffect(() => {
    setSearchInput(currentQ);
  }, [currentQ]);

  // Debounce the URL update to 300ms after user stops typing
  useEffect(() => {
    if (searchInput === currentQ) return;
    const timer = setTimeout(() => {
      updateParams({ q: searchInput.trim() || null, page: null });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "" || value === ALL_VALUE) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    startTransition(() => {
      router.push(`/inventory?${params.toString()}`);
    });
  }

  const hasActiveFilters =
    mounted && (currentQ !== "" || currentCategory !== ALL_VALUE || currentBrand !== ALL_VALUE);

  return (
    <div className="space-y-4">
      {/* Search input — large, primary */}
      <div className="relative">
        <label htmlFor="inventory-search" className="sr-only">
          Search products
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          id="inventory-search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search laptops, brands, or models..."
          className="h-14 rounded-2xl border-slate-200/60 bg-white/80 pl-12 pr-12 text-base shadow-sm backdrop-blur-md placeholder:text-slate-400 focus-visible:ring-brand-accent dark:border-slate-700/60 dark:bg-slate-800/60"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter row — category + brand + clear */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filter:
        </div>

        {mounted ? (
          <>
            <Select
              value={currentCategory}
              onValueChange={(v) => updateParams({ category: v, page: null })}
            >
              <SelectTrigger className="h-9 w-auto min-w-[160px] rounded-full border-slate-200/60 bg-white/80 px-4 text-sm shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={currentBrand}
              onValueChange={(v) => updateParams({ brand: v, page: null })}
            >
              <SelectTrigger className="h-9 w-auto min-w-[140px] rounded-full border-slate-200/60 bg-white/80 px-4 text-sm shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All brands</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand} value={brand}>
                    {brand}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        ) : (
          // SSR placeholder: stable static elements matching the trigger dimensions
          <>
            <div className="inline-flex h-9 w-auto min-w-[160px] items-center justify-between rounded-full border border-slate-200/60 bg-white/80 px-4 text-sm text-slate-500 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-400">
              Category
            </div>
            <div className="inline-flex h-9 w-auto min-w-[140px] items-center justify-between rounded-full border border-slate-200/60 bg-white/80 px-4 text-sm text-slate-500 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-400">
              Brand
            </div>
          </>
        )}

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              router.push("/inventory");
            }}
            className="h-9 rounded-full text-xs text-slate-600 hover:text-brand-accent dark:text-slate-300"
          >
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
