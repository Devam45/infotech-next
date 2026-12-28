"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import type { GalleryItem } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

interface Props {
  items: Array<GalleryItem & { beforeUrl: string; afterUrl: string }>;
}

export function GalleryGrid({ items }: Props) {
  const { t } = useI18n();
  const g = t.admin.gallery;
  const c = t.admin.common;
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function togglePublish(item: GalleryItem, next: boolean) {
    setPending(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/gallery/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: next }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? c.updateFailed);
      }
      router.refresh();
    } catch {
      setError(c.updateFailed);
    } finally {
      setPending(null);
    }
  }

  async function deleteItem(item: GalleryItem) {
    if (!confirm(interpolate(g.confirmDelete, { title: item.title }))) return;
    setPending(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? c.deleteFailed);
      }
      router.refresh();
    } catch {
      setError(c.deleteFailed);
    } finally {
      setPending(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        {g.empty}
      </div>
    );
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-line/70 bg-card shadow-soft"
          >
            <div className="grid grid-cols-2">
              {/* Before */}
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.beforeUrl}
                  alt={`${item.title} — ${g.before}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-coal/80 px-1.5 py-0.5 text-[13px] font-medium text-white">
                  {g.before}
                </span>
              </div>
              {/* After */}
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.afterUrl}
                  alt={`${item.title} — ${g.after}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-ok px-1.5 py-0.5 text-[13px] font-medium text-white dark:text-coal">
                  {g.after}
                </span>
              </div>
            </div>

            <div className="space-y-3 p-3">
              <div>
                <h3 className="truncate font-medium">{item.title}</h3>
                <p className="text-[13px] text-muted-foreground">
                  {t.admin.inbox.devices[item.device_type]}
                </p>
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.is_published}
                    onCheckedChange={(c) => togglePublish(item, c)}
                    disabled={pending === item.id}
                    aria-label={g.togglePublished}
                  />
                  <span className="text-[13px] text-muted-foreground">
                    {item.is_published ? c.published : c.unpublished}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteItem(item)}
                  disabled={pending === item.id}
                  aria-label={`${c.delete}: ${item.title}`}
                >
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
