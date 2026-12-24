"use client";

/**
 * Search, categories and brands over the list they change. While the next
 * list is on its way the search button becomes its own progress bar and the
 * old list's letters fade to blank paint, then the new ones appear in place.
 */

import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { PillTabs } from "@/components/public/ui/PillTabs";
import { ProgressButton } from "@/components/public/ui/ProgressButton";
import { useI18n } from "@/i18n/client";

interface Props {
  categories: Array<{ slug: string; label: string }>;
  brands: string[];
  /** The title above the search. */
  head: ReactNode;
  /** The list. */
  children: ReactNode;
}

const ALL_VALUE = "__all__";

export function InventoryFilters({ categories, brands, head, children }: Props) {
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
    startTransition(() => router.push(qs ? `/inventory?${qs}` : "/inventory", { scroll: false }));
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
    <>
      <header className="bg-mist px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-12 lg:pt-16">
        <div className="mx-auto max-w-7xl">
          {head}
          <form onSubmit={onSubmit} role="search" className="mt-8 max-w-3xl">
            <label htmlFor="inventory-search" className="sr-only">
              {t.inventory.searchLabel}
            </label>
            <div className="flex items-center rounded-xl border border-line bg-paper p-1.5 text-ink shadow-soft focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgb(var(--c-accent)/0.18)]">
              <input
                id="inventory-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.inventory.searchPlaceholder}
                maxLength={200}
                className="h-12 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-ink-soft focus-visible:outline-none sm:px-4 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    if (currentQ) updateParams({ q: null, page: null });
                  }}
                  className="knob"
                  aria-label={t.inventory.clearSearch}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              <ProgressButton
                pending={pending}
                busyLabel={t.common.loading}
                className="min-h-12 px-4 sm:px-6"
              >
                <Search aria-hidden="true" />
                <span className="max-sm:sr-only">{t.common.search}</span>
              </ProgressButton>
            </div>
            <p className="mt-3 text-ink-soft">{t.inventory.semanticHint}</p>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-[84rem] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pb-24">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {showCategories && (
            <PillTabs
              label={t.inventory.category}
              items={[
                { key: ALL_VALUE, label: t.inventory.allCategories },
                ...categories.map((c) => ({ key: c.slug, label: c.label })),
              ]}
              value={currentCategory}
              onChange={(v) => updateParams({ category: v, page: null })}
              className="min-w-0 max-w-full"
            />
          )}
          <PillTabs
            label={t.inventory.brand}
            items={[
              { key: ALL_VALUE, label: t.inventory.allBrands },
              ...brands.map((b) => ({ key: b, label: b })),
            ]}
            value={currentBrand}
            onChange={(v) => updateParams({ brand: v, page: null })}
            className="min-w-0 max-w-full"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                startTransition(() => router.push("/inventory", { scroll: false }));
              }}
              className="link"
            >
              {t.inventory.clearAll}
            </button>
          )}
        </div>
        <div className="handoff" data-busy={pending} aria-busy={pending}>
          {children}
        </div>
      </div>
    </>
  );
}
