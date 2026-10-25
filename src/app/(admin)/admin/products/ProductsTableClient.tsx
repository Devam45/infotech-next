"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { useFormState } from "react-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/i18n/client";
import { formatPriceRange, interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/ports/types";
import { bulkStockAction, type BulkStockState } from "./actions";
import { editProductUrl } from "./list-url";
import { StockStepper } from "./StockStepper";

interface Props {
  products: Product[];
  categories: Array<{ id: string; label: string }>;
  /** Primary photo per product id (products without one are absent). */
  imageUrls: Record<string, string>;
  /** The list's current filters, carried through edits (list-url.ts). */
  back: string;
}

const INITIAL_STATE: BulkStockState = { error: null, message: null };

export function ProductsTableClient({ products, categories, imageUrls, back }: Props) {
  const { t, locale } = useI18n();
  const p = t.admin.products;
  const c = t.admin.common;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingFor, setConfirmingFor] = useState<null | { inStock: boolean }>(null);
  const [state, formAction] = useFormState<BulkStockState, FormData>(
    bulkStockAction,
    INITIAL_STATE,
  );
  const [, startTransition] = useTransition();

  const categoryName = (id: string | null) =>
    (id && categories.find((x) => x.id === id)?.label) || c.none;
  // Owner view shows the stored range (including single values) — this is private.
  const price = (x: Product) => formatPriceRange(x.price_min, x.price_max, locale) ?? c.none;

  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const allSelected = products.length > 0 && selected.size === products.length;
  const selectedIds = Array.from(selected);
  const count = selectedIds.length;

  function handleConfirm() {
    if (!confirmingFor || count === 0) return;
    const fd = new FormData();
    fd.set("payload", JSON.stringify({ ids: selectedIds, inStock: confirmingFor.inStock }));
    startTransition(() => {
      formAction(fd);
      setSelected(new Set());
      setConfirmingFor(null);
    });
  }

  const thumb = (x: Product, size: number) => (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground"
      style={{ width: size, height: size }}
    >
      {imageUrls[x.id] ? (
        <Image src={imageUrls[x.id]!} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <Package className="h-5 w-5" aria-hidden="true" />
      )}
    </span>
  );

  const statusPill = (active: boolean) => (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[13px] font-medium",
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          : "bg-muted text-muted-foreground",
      )}
    >
      {active ? c.active : c.hidden}
    </span>
  );

  return (
    <>
      {state.message && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {state.message}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {state.error}
        </div>
      )}

      {count > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand/30 bg-card px-4 py-2.5 text-sm">
          <span className="font-medium">{interpolate(p.selected, { count })}</span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelected(new Set())}>
              {p.clear}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmingFor({ inStock: true })}>
              {p.markIn}
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmingFor({ inStock: false })}
            >
              {p.markOut}
            </Button>
          </div>
        </div>
      )}

      <div className="hidden overflow-x-auto rounded-2xl border border-line/70 bg-card shadow-soft md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected ? true : count > 0 ? "indeterminate" : false}
                  onCheckedChange={(v) =>
                    setSelected(v === true ? new Set(products.map((x) => x.id)) : new Set())
                  }
                  aria-label={c.selectAll}
                />
              </TableHead>
              <TableHead className="w-14">
                <span className="sr-only">{p.photo}</span>
              </TableHead>
              <TableHead>{p.columns.name}</TableHead>
              <TableHead>{p.columns.category}</TableHead>
              <TableHead>{p.columns.brand}</TableHead>
              <TableHead className="text-right">{p.columns.price}</TableHead>
              <TableHead className="text-right">{p.columns.stock}</TableHead>
              <TableHead>{p.columns.status}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((x) => (
              <TableRow key={x.id} data-state={selected.has(x.id) ? "selected" : undefined}>
                <TableCell>
                  <Checkbox
                    checked={selected.has(x.id)}
                    onCheckedChange={(v) => toggleOne(x.id, v === true)}
                    aria-label={interpolate(c.select, { name: x.name })}
                  />
                </TableCell>
                <TableCell>{thumb(x, 44)}</TableCell>
                <TableCell className="font-medium">
                  <Link
                    href={editProductUrl(x.id, back)}
                    className="hover:text-brand hover:underline"
                  >
                    {x.name}
                  </Link>
                  {x.model && <div className="text-[13px] text-muted-foreground">{x.model}</div>}
                </TableCell>
                <TableCell>{categoryName(x.category_id)}</TableCell>
                <TableCell>{x.brand ?? c.none}</TableCell>
                <TableCell className="text-right tabular-nums">{price(x)}</TableCell>
                <TableCell className="text-right">
                  <StockStepper id={x.id} name={x.name} quantity={x.quantity} />
                </TableCell>
                <TableCell>{statusPill(x.is_active)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {products.map((x) => (
          <li
            key={x.id}
            className="flex flex-wrap items-start gap-3 rounded-2xl border border-line/70 bg-card p-4 shadow-soft"
          >
            <Checkbox
              checked={selected.has(x.id)}
              onCheckedChange={(v) => toggleOne(x.id, v === true)}
              aria-label={interpolate(c.select, { name: x.name })}
              className="mt-1 shrink-0"
            />
            <Link href={editProductUrl(x.id, back)} className="block min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                {thumb(x, 56)}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{x.name}</p>
                  {x.model && <p className="text-[13px] text-muted-foreground">{x.model}</p>}
                </div>
                {statusPill(x.is_active)}
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-[13px] text-muted-foreground">{p.columns.category}</dt>
                  <dd>{categoryName(x.category_id)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">{p.columns.brand}</dt>
                  <dd>{x.brand ?? c.none}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">{p.columns.price}</dt>
                  <dd>{price(x)}</dd>
                </div>
              </dl>
            </Link>
            <div className="flex w-full items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">{p.columns.stock}</span>
              <StockStepper id={x.id} name={x.name} quantity={x.quantity} />
            </div>
          </li>
        ))}
      </ul>

      <AlertDialog
        open={confirmingFor !== null}
        onOpenChange={(open) => !open && setConfirmingFor(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmingFor?.inStock ? p.confirmInTitle : p.confirmOutTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {interpolate(confirmingFor?.inStock ? p.confirmIn : p.confirmOut, { count })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{c.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className={confirmingFor?.inStock ? "" : "bg-red-600 text-white hover:bg-red-700"}
            >
              {confirmingFor?.inStock ? p.markIn : p.markOut}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
