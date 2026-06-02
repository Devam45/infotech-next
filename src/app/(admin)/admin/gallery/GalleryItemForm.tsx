"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { Loader2, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DeviceType } from "@/ports/types";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const COMPRESS_OPTIONS = {
  maxSizeMB: 0.5,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
};

interface PreviewState {
  file: File | null;
  url: string | null;
}

function FilePicker({
  label,
  state,
  onChange,
}: {
  label: string;
  state: PreviewState;
  onChange: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div
        onClick={() => ref.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") ref.current?.click();
        }}
        className="flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-md border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100"
      >
        {state.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={state.url} alt={label} className="h-full w-full object-cover" />
        ) : (
          <div className="text-center text-gray-500">
            <ImageIcon className="mx-auto h-8 w-8" />
            <p className="mt-1 text-xs">Click to pick</p>
          </div>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onChange(f);
        }}
      />
    </div>
  );
}

export function GalleryItemForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deviceType, setDeviceType] = useState<DeviceType>("laptop");
  const [isPublished, setIsPublished] = useState(false);
  const [beforeImg, setBeforeImg] = useState<PreviewState>({ file: null, url: null });
  const [afterImg, setAfterImg] = useState<PreviewState>({ file: null, url: null });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(slot: "before" | "after", file: File) {
    const url = URL.createObjectURL(file);
    if (slot === "before") setBeforeImg({ file, url });
    else setAfterImg({ file, url });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!beforeImg.file || !afterImg.file) {
      setError("Both before and after images are required.");
      return;
    }
    if (title.trim().length < 2) {
      setError("Title must be at least 2 characters.");
      return;
    }

    setSubmitting(true);
    try {
      // Compress both client-side before upload (Web Worker, parallel).
      const [beforeCompressed, afterCompressed] = await Promise.all([
        imageCompression(beforeImg.file, COMPRESS_OPTIONS),
        imageCompression(afterImg.file, COMPRESS_OPTIONS),
      ]);

      const fd = new FormData();
      fd.append("before", beforeCompressed, beforeImg.file.name);
      fd.append("after", afterCompressed, afterImg.file.name);
      fd.append(
        "payload",
        JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          device_type: deviceType,
          is_published: isPublished,
        }),
      );

      const res = await fetch("/api/admin/gallery", { method: "POST", body: fd });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Upload failed (${res.status})`);
      }
      router.push("/admin/gallery?saved=1");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Dell Inspiron screen replacement"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Device type</Label>
          <Select value={deviceType} onValueChange={(v) => setDeviceType(v as DeviceType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="laptop">Laptop</SelectItem>
              <SelectItem value="desktop">Desktop</SelectItem>
              <SelectItem value="printer">Printer</SelectItem>
              <SelectItem value="cctv">CCTV</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between rounded-md border p-3">
          <div>
            <Label className="font-medium">Published</Label>
            <p className="text-xs text-gray-500">Visible on the public storefront</p>
          </div>
          <Switch checked={isPublished} onCheckedChange={setIsPublished} />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea
          id="description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of the repair work performed"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FilePicker label="Before" state={beforeImg} onChange={(f) => handleFile("before", f)} />
        <FilePicker label="After" state={afterImg} onChange={(f) => handleFile("after", f)} />
      </div>

      <p className="text-xs text-gray-500">
        Both images are compressed in your browser to ≤500KB before upload. Supported: JPEG, PNG,
        WebP, GIF.
      </p>

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Uploading…
            </>
          ) : (
            "Save gallery item"
          )}
        </Button>
      </div>
    </form>
  );
}
