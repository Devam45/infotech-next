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
import type { Category } from "@/ports/types";

const ALL = "__all__"; // sentinel — shadcn Select can't have an empty-string value

interface Props {
  categories: Category[];
  brands: string[];
}

export function ProductsFilters({ categories, brands }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local input state so typing isn't tied to URL writes on every keystroke.
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");

  // Debounce: push the URL 300ms after the user stops typing.
  useEffect(() => {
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
    <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Name, brand, or model…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label>Category</Label>
          <Select
            value={params.get("category") ?? ALL}
            onValueChange={(v) => updateParam("category", v === ALL ? null : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Brand</Label>
          <Select
            value={params.get("brand") ?? ALL}
            onValueChange={(v) => updateParam("brand", v === ALL ? null : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All brands" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All brands</SelectItem>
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
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {isPending && <p className="text-xs text-gray-500">Updating…</p>}
    </div>
  );
}
