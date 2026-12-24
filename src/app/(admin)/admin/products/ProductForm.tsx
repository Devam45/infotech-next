"use client";

import { useActionState, startTransition, useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFormStatus } from "react-dom";
import { Plus, Trash2 } from "lucide-react";
import { ProductFormSchema, type ProductFormValues } from "@/core/services/product-schema";
import { saveProductAction, type SaveProductState } from "./actions";
import { PhotoFill, type PhotoDraft } from "./PhotoFill";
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
import type { Product } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useUnsavedChangesWarning } from "@/hooks/useUnsavedChangesWarning";

interface Props {
  categories: Array<{ id: string; label: string }>;
  /** Provided when editing; undefined when creating. */
  product?: Product;
  /** Product-list filters to return to after saving (list-url.ts). */
  back?: string;
}

function defaultsFor(product?: Product): ProductFormValues {
  if (!product) {
    return {
      name: "",
      brand: "",
      model: "",
      category_id: null,
      condition: "new",
      price_min: null,
      price_max: null,
      quantity: 0,
      description: "",
      is_active: true,
      is_featured: false,
      specs: [],
    };
  }
  return {
    name: product.name,
    brand: product.brand ?? "",
    model: product.model ?? "",
    category_id: product.category_id,
    condition: product.condition,
    price_min: product.price_min,
    price_max: product.price_max,
    quantity: product.quantity,
    description: product.description ?? "",
    is_active: product.is_active,
    is_featured: product.is_featured,
    specs: Object.entries(product.specs ?? {}).map(([key, value]) => ({
      key,
      value: String(value),
    })),
  };
}

function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? busy : idle}
    </Button>
  );
}

export function ProductForm({ categories, product, back }: Props) {
  const { t } = useI18n();
  const f = t.admin.productForm;
  const [serverState, formAction] = useActionState<SaveProductState, FormData>(saveProductAction, {
    error: null,
    warning: null,
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(ProductFormSchema),
    defaultValues: defaultsFor(product),
    mode: "onBlur", // validate when a field loses focus — clean UX
  });
  useUnsavedChangesWarning(form.formState.isDirty, t.admin.common.unsavedChanges);

  const [sitePhotos, setSitePhotos] = useState<File[]>([]);

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "specs",
  });

  /** Fills only what is still empty: whatever the owner typed stays. */
  function applyDraft(draft: PhotoDraft) {
    const now = form.getValues();
    for (const field of ["name", "brand", "model", "category_id", "description"] as const) {
      const value = draft[field];
      if (value && !now[field])
        form.setValue(field, value, { shouldDirty: true, shouldValidate: true });
    }
    const typed = now.specs.filter((s) => s.key.trim() || s.value.trim());
    const has = new Set(typed.map((s) => s.key.trim().toLowerCase()));
    replace([...typed, ...draft.specs.filter((s) => !has.has(s.key.toLowerCase()))]);
  }

  // Bridge: react-hook-form handles validation client-side, then we submit a
  // single FormData with the validated JSON payload to the server action.
  async function onSubmit(values: ProductFormValues) {
    const fd = new FormData();
    fd.set("payload", JSON.stringify(values));
    if (product) fd.set("id", product.id);
    if (back) fd.set("back", back);
    for (const photo of sitePhotos) fd.append("photo", photo);
    // Call the server action directly. useActionState's wrapper handles errors.
    startTransition(() => formAction(fd));
  }

  // Schema messages are error codes; translate them for display.
  const fieldErr = (name: string): string | undefined => {
    const code =
      (form.formState.errors as Record<string, { message?: string } | undefined>)[name]?.message ??
      serverState.fieldErrors?.[name];
    return code ? (f.errors[code] ?? code) : undefined;
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {serverState.error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {serverState.error}
        </div>
      )}

      {!product && <PhotoFill onDraft={applyDraft} onSitePhotos={setSitePhotos} />}

      {/* Name */}
      <div className="space-y-1">
        <Label htmlFor="name">{f.name}</Label>
        <Input id="name" {...form.register("name")} />
        {fieldErr("name") && <p className="text-[13px] text-red-600">{fieldErr("name")}</p>}
      </div>

      {/* Brand + Model */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="brand">{f.brand}</Label>
          <Input id="brand" {...form.register("brand")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="model">{f.model}</Label>
          <Input id="model" {...form.register("model")} />
        </div>
      </div>

      {/* Category + Condition */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>{f.category}</Label>
          <Controller
            control={form.control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={(v) => field.onChange(v || null)}>
                <SelectTrigger>
                  <SelectValue placeholder={f.pickCategory} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {fieldErr("category_id") && (
            <p className="text-[13px] text-red-600">{fieldErr("category_id")}</p>
          )}
        </div>
        <div className="space-y-1">
          <Label>{f.condition}</Label>
          <Controller
            control={form.control}
            name="condition"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">{f.conditionNew}</SelectItem>
                  <SelectItem value="refurbished">{f.conditionRefurbished}</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      {/* Prices + Quantity */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="price_min">{f.priceMin}</Label>
          <Input
            id="price_min"
            type="number"
            min={0}
            {...form.register("price_min", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
          />
          {fieldErr("price_min") && (
            <p className="text-[13px] text-red-600">{fieldErr("price_min")}</p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="price_max">{f.priceMax}</Label>
          <Input
            id="price_max"
            type="number"
            min={0}
            {...form.register("price_max", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="quantity">{f.quantity}</Label>
          <Input
            id="quantity"
            type="number"
            min={0}
            {...form.register("quantity", {
              setValueAs: (v) => (v === "" || v === null ? 0 : Number(v)),
            })}
          />
        </div>
      </div>

      <p className="-mt-3 text-[13px] text-muted-foreground">{f.priceHint}</p>

      {/* Description */}
      <div className="space-y-1">
        <Label htmlFor="description">{f.description}</Label>
        <Textarea id="description" rows={4} {...form.register("description")} />
      </div>

      {/* Specs (dynamic key-value list) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>{f.specs}</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ key: "", value: "" })}
          >
            <Plus className="mr-1 h-4 w-4" />
            {f.addSpec}
          </Button>
        </div>
        {fields.length === 0 && <p className="text-[13px] text-muted-foreground">{f.noSpecs}</p>}
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <Input placeholder={f.specKey} {...form.register(`specs.${index}.key` as const)} />
            <Input placeholder={f.specValue} {...form.register(`specs.${index}.value` as const)} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => remove(index)}
              aria-label={interpolate(f.removeSpec, { n: index + 1 })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      {/* Toggles */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label className="font-medium">{f.activeLabel}</Label>
                <p className="text-[13px] text-muted-foreground">{f.activeHint}</p>
              </div>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
        <Controller
          control={form.control}
          name="is_featured"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label className="font-medium">{f.featuredLabel}</Label>
                <p className="text-[13px] text-muted-foreground">{f.featuredHint}</p>
              </div>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </div>

      {/* Submit */}
      <div className="flex justify-end gap-2 border-t pt-4">
        <SubmitButton idle={f.submit} busy={t.admin.common.saving} />
      </div>
    </form>
  );
}
