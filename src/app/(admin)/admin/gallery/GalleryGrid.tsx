"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import type { GalleryItem } from "@/ports/types";

interface Props {
  items: Array<GalleryItem & { beforeUrl: string; afterUrl: string }>;
}

export function GalleryGrid({ items }: Props) {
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
        throw new Error(body.error ?? `Update failed (${res.status})`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setPending(null);
    }
  }

  async function deleteItem(item: GalleryItem) {
    if (!confirm(`Delete "${item.title}"? Both images will be removed.`)) return;
    setPending(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Delete failed (${res.status})`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setPending(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
        No gallery items yet. Click &ldquo;New gallery item&rdquo; to add a before/after pair.
      </div>
    );
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm"
          >
            <div className="grid grid-cols-2">
              {/* Before */}
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.beforeUrl}
                  alt={`${item.title} — before`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-gray-900/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Before
                </span>
              </div>
              {/* After */}
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.afterUrl}
                  alt={`${item.title} — after`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-green-700/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  After
                </span>
              </div>
            </div>

            <div className="space-y-3 p-3">
              <div>
                <h3 className="truncate font-medium text-gray-900">{item.title}</h3>
                <p className="text-xs capitalize text-gray-500">{item.device_type}</p>
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-600">{item.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.is_published}
                    onCheckedChange={(c) => togglePublish(item, c)}
                    disabled={pending === item.id}
                    aria-label="Toggle published"
                  />
                  <span className="text-xs text-gray-600">
                    {item.is_published ? "Published" : "Unpublished"}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteItem(item)}
                  disabled={pending === item.id}
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
