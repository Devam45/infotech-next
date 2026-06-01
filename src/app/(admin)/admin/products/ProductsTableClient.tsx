"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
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
import { bulkStockAction, type BulkStockState } from "./actions";
import type { Product, Category } from "@/ports/types";

interface Props {
  products: Product[];
  categories: Category[];
}

function fmtPrice(p: Product): string {
  if (p.price_min === null && p.price_max === null) return "—";
  if (p.price_min === p.price_max) return `₹${p.price_min?.toLocaleString("en-IN")}`;
  return `₹${p.price_min?.toLocaleString("en-IN") ?? "?"} – ₹${p.price_max?.toLocaleString("en-IN") ?? "?"}`;
}

const INITIAL_STATE: BulkStockState = { error: null, message: null };

export function ProductsTableClient({ products, categories }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingFor, setConfirmingFor] = useState<null | { inStock: boolean }>(null);
  const [state, formAction] = useFormState<BulkStockState, FormData>(
    bulkStockAction,
    INITIAL_STATE,
  );
  const [, startTransition] = useTransition();

  const categoryName = (id: string | null) =>
    id ? (categories.find((c) => c.id === id)?.name ?? "—") : "—";

  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(products.map((p) => p.id)) : new Set());
  }

  const allSelected = products.length > 0 && selected.size === products.length;
  const someSelected = selected.size > 0 && !allSelected;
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

  return (
    <>
      {state.message && (
        <div
          role="status"
          className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          {state.message}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      {/* Action bar — only renders when something is selected */}
      {count > 0 && (
        <div className="sticky top-2 z-30 flex items-center justify-between gap-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm shadow-sm">
          <span className="font-medium text-blue-900">
            {count} {count === 1 ? "product" : "products"} selected
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmingFor({ inStock: true })}>
              Mark in stock
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmingFor({ inStock: false })}
            >
              Mark out of stock
            </Button>
          </div>
        </div>
      )}

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-md border border-gray-200 bg-white md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  // shadcn checkbox uses a tri-state; partial selection shows the
                  // indeterminate mark for "some but not all selected"
                  data-state={
                    someSelected ? "indeterminate" : allSelected ? "checked" : "unchecked"
                  }
                  onCheckedChange={(c) => toggleAll(c === true)}
                  aria-label="Select all visible"
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.id} data-selected={selected.has(p.id) || undefined}>
                <TableCell>
                  <Checkbox
                    checked={selected.has(p.id)}
                    onCheckedChange={(c) => toggleOne(p.id, c === true)}
                    aria-label={`Select ${p.name}`}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/admin/products/${p.id}/edit`} className="hover:underline">
                    {p.name}
                  </Link>
                  {p.model && <div className="text-xs text-gray-500">{p.model}</div>}
                </TableCell>
                <TableCell>{categoryName(p.category_id)}</TableCell>
                <TableCell>{p.brand ?? "—"}</TableCell>
                <TableCell className="text-right">{fmtPrice(p)}</TableCell>
                <TableCell className="text-right">
                  <span className={p.quantity === 0 ? "text-red-600" : ""}>{p.quantity}</span>
                </TableCell>
                <TableCell>
                  {p.is_active ? (
                    <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                      Active
                    </span>
                  ) : (
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      Hidden
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile: card list with checkbox */}
      <div className="space-y-3 md:hidden">
        {products.map((p) => (
          <div
            key={p.id}
            className="flex items-start gap-3 rounded-md border border-gray-200 bg-white p-4"
          >
            <Checkbox
              checked={selected.has(p.id)}
              onCheckedChange={(c) => toggleOne(p.id, c === true)}
              aria-label={`Select ${p.name}`}
              className="mt-1 shrink-0"
            />
            <Link href={`/admin/products/${p.id}/edit`} className="block flex-1 hover:underline">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  {p.model && <p className="text-xs text-gray-500">{p.model}</p>}
                </div>
                {p.is_active ? (
                  <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                    Active
                  </span>
                ) : (
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                    Hidden
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-xs text-gray-500">Category</p>
                  <p>{categoryName(p.category_id)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Brand</p>
                  <p>{p.brand ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Price</p>
                  <p>{fmtPrice(p)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Stock</p>
                  <p className={p.quantity === 0 ? "text-red-600" : ""}>{p.quantity}</p>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Confirmation modal — acceptance criterion */}
      <AlertDialog
        open={confirmingFor !== null}
        onOpenChange={(open) => !open && setConfirmingFor(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmingFor?.inStock ? "Mark in stock?" : "Mark out of stock?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmingFor?.inStock
                ? `${count} ${count === 1 ? "product" : "products"} will have their quantity set to 1. You can adjust precise counts on each product's edit page.`
                : `${count} ${count === 1 ? "product" : "products"} will have their quantity set to 0. They will not appear as in stock to customers until you re-enable them.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border border-gray-300 bg-white text-gray-900 hover:bg-gray-50">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className={
                confirmingFor?.inStock
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-red-600 text-white hover:bg-red-700"
              }
            >
              {confirmingFor?.inStock ? "Mark in stock" : "Mark out of stock"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
