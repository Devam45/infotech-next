"use client";

import Link from "next/link";
import {
  Clock,
  Wrench,
  Package,
  Camera,
  CreditCard,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FaqEntry, FaqCategoryId } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { togglePublishedAction, deleteFaqAction } from "./actions";

interface Props {
  items: FaqEntry[];
}

/**
 * Display metadata per category — labels and icons shown in the admin
 * list. Public site has its own copy (faq-data.ts) for now; in Part 3
 * we may consolidate.
 */
const CATEGORY_META: Record<FaqCategoryId, { label: string; icon: typeof Clock }> = {
  hours: { label: "Hours & Visiting", icon: Clock },
  repairs: { label: "Repairs & Service", icon: Wrench },
  products: { label: "Products & Pricing", icon: Package },
  cctv: { label: "CCTV & Installation", icon: Camera },
  payments: { label: "Payments & Receipts", icon: CreditCard },
};

export function AdminFaqList({ items }: Props) {
  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
        No FAQ entries yet. Click &ldquo;New FAQ entry&rdquo; to add the first one.
      </div>
    );
  }

  // Group items by category (preserving the canonical category order)
  const grouped: Record<FaqCategoryId, FaqEntry[]> = {
    hours: [],
    repairs: [],
    products: [],
    cctv: [],
    payments: [],
  };
  for (const item of items) {
    grouped[item.category].push(item);
  }

  return (
    <div className="space-y-6">
      {FAQ_CATEGORY_IDS.map((catId) => {
        const meta = CATEGORY_META[catId];
        const Icon = meta.icon;
        const entries = grouped[catId];

        return (
          <section key={catId} className="rounded-lg border bg-white">
            <header className="flex items-center gap-2 border-b px-4 py-3">
              <Icon className="h-4 w-4 text-gray-600" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-700">
                {meta.label}
              </h2>
              <span className="ml-2 text-xs text-gray-500">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </span>
            </header>

            {entries.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500">No entries in this category yet.</p>
            ) : (
              <ul className="divide-y">
                {entries.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-600">
                          #{item.sort_order}
                        </span>
                        {!item.is_published && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            Unpublished
                          </span>
                        )}
                        <p className="line-clamp-1 text-sm font-medium text-gray-900">
                          {item.question}
                        </p>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-gray-500">{item.answer}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {/* Publish toggle */}
                      <form action={togglePublishedAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          type="hidden"
                          name="next"
                          value={item.is_published ? "false" : "true"}
                        />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          title={item.is_published ? "Unpublish" : "Publish"}
                        >
                          {item.is_published ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </form>

                      {/* Edit link */}
                      <Button asChild variant="outline" size="sm" title="Edit">
                        <Link href={`/admin/faq/${item.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                      </Button>

                      {/* Delete */}
                      <form
                        action={deleteFaqAction}
                        onSubmit={(e) => {
                          if (!confirm(`Delete "${item.question}"? This cannot be undone.`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="id" value={item.id} />
                        <Button type="submit" variant="outline" size="sm" title="Delete">
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
