"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTransition, useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

const ALL = "__all__"; // sentinel — shadcn Select can't have an empty-string value

interface Props {
  categories: Array<{ id: string; label: string }>;
  brands: string[];
}

export function ProductsFilters({ categories, brands }: Props) {
  const { t } = useI18n();
  const p = t.admin.products;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local input state so typing isn't tied to URL writes on every keystroke.
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");

  // Debounce: push the URL 300ms after the user stops typing. On load the box
  // already matches the URL; pushing then would drop ?page and re-render.
  useEffect(() => {
    if (searchInput === (params.get("q") ?? "")) return;
    const t = setTimeout(() => {
      updateParam("q", searchInput || null);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    // Filter change -> reset to page 1
    next.delete("page");
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`);
    });
  }

  const hasFilters = params.get("q") || params.get("category") || params.get("brand");

  return (
    <div className="space-y-3 rounded-2xl border border-line/70 bg-card p-4 shadow-soft">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="search">{p.searchLabel}</Label>
          <Input
            id="search"
            placeholder={p.searchPlaceholder}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label>{p.category}</Label>
          <Select
            value={params.get("category") ?? ALL}
            onValueChange={(v) => updateParam("category", v === ALL ? null : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder={p.allCategories} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{p.allCategories}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>{p.brand}</Label>
          <Select
            value={params.get("brand") ?? ALL}
            onValueChange={(v) => updateParam("brand", v === ALL ? null : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder={p.allBrands} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{p.allBrands}</SelectItem>
              {brands.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchInput("");
                startTransition(() => router.replace(pathname));
              }}
            >
              {p.clearFilters}
            </Button>
          )}
        </div>
      </div>

      {isPending && <p className="text-[13px] text-muted-foreground">{p.updating}</p>}
    </div>
  );
}
