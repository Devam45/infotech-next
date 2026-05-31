import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

export function ProductsTable({ products, categories }: Props) {
  const categoryName = (id: string | null) =>
    id ? (categories.find((c) => c.id === id)?.name ?? "—") : "—";

  return (
    <>
      {/* Desktop: full table */}
      <div className="hidden overflow-x-auto rounded-md border border-gray-200 bg-white md:block">
        <Table>
          <TableHeader>
            <TableRow>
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
              <TableRow key={p.id}>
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

      {/* Mobile: card list */}
      <div className="space-y-3 md:hidden">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/admin/products/${p.id}/edit`}
            className="block rounded-md border border-gray-200 bg-white p-4 hover:bg-gray-50"
          >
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
        ))}
      </div>
    </>
  );
}
