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
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

interface Props {
  items: FaqEntry[];
}

/**
 * Display metadata per category — labels and icons shown in the admin
 * list. Public site has its own copy (faq-data.ts) for now; in Part 3
 * we may consolidate.
 */
const CATEGORY_ICONS: Record<FaqCategoryId, typeof Clock> = {
  hours: Clock,
  repairs: Wrench,
  products: Package,
  cctv: Camera,
  payments: CreditCard,
};

export function AdminFaqList({ items }: Props) {
  const { t } = useI18n();
  const f = t.admin.faq;
  const c = t.admin.common;
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        {f.empty}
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
        const Icon = CATEGORY_ICONS[catId];
        const entries = grouped[catId];

        return (
          <section
            key={catId}
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
          >
            <header className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-3">
              <Icon className="h-4 w-4 text-brand-accent" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                {t.faq.categories[catId]}
              </h2>
              <span className="ml-2 text-xs text-muted-foreground">
                {interpolate(f.entries, { count: entries.length })}
              </span>
            </header>

            {entries.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">{f.emptyCategory}</p>
            ) : (
              <ul className="divide-y divide-border">
                {entries.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          #{item.sort_order}
                        </span>
                        {!item.is_published && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            {c.unpublished}
                          </span>
                        )}
                        <p className="line-clamp-1 text-sm font-medium">{item.question}</p>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {item.answer}
                      </p>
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
                          title={item.is_published ? c.unpublish : c.publish}
                          aria-label={item.is_published ? c.unpublish : c.publish}
                        >
                          {item.is_published ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </form>

                      {/* Edit link */}
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        title={c.edit}
                        aria-label={c.edit}
                      >
                        <Link href={`/admin/faq/${item.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                      </Button>

                      {/* Delete */}
                      <form
                        action={deleteFaqAction}
                        onSubmit={(e) => {
                          if (!confirm(interpolate(f.confirmDelete, { question: item.question }))) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="id" value={item.id} />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          title={c.delete}
                          aria-label={c.delete}
                        >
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
