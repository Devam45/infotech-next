"use client";

import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFormState, useFormStatus } from "react-dom";
import { Plus, Trash2 } from "lucide-react";
import { ProductFormSchema, type ProductFormValues } from "@/core/services/product-schema";
import { saveProductAction, type SaveProductState } from "./actions";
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
import type { Category, Product } from "@/ports/types";

interface Props {
  categories: Category[];
  /** Provided when editing; undefined when creating. */
  product?: Product;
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

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save product"}
    </Button>
  );
}

export function ProductForm({ categories, product }: Props) {
  const [serverState, formAction] = useFormState<SaveProductState, FormData>(saveProductAction, {
    error: null,
    warning: null,
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(ProductFormSchema),
    defaultValues: defaultsFor(product),
    mode: "onBlur", // validate when a field loses focus — clean UX
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "specs",
  });

  // Bridge: react-hook-form handles validation client-side, then we submit a
  // single FormData with the validated JSON payload to the server action.
  async function onSubmit(values: ProductFormValues) {
    const fd = new FormData();
    fd.set("payload", JSON.stringify(values));
    if (product) fd.set("id", product.id);
    // Call the server action directly. useFormState's wrapper handles errors.
    formAction(fd);
  }

  const fieldErr = (name: string): string | undefined => {
    return (
      (form.formState.errors as Record<string, { message?: string } | undefined>)[name]?.message ??
      serverState.fieldErrors?.[name]
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {serverState.error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {serverState.error}
        </div>
      )}

      {/* Name */}
      <div className="space-y-1">
        <Label htmlFor="name">Name</Label>
        <Input id="name" {...form.register("name")} />
        {fieldErr("name") && <p className="text-xs text-red-600">{fieldErr("name")}</p>}
      </div>

      {/* Brand + Model */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="brand">Brand</Label>
          <Input id="brand" {...form.register("brand")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="model">Model</Label>
          <Input id="model" {...form.register("model")} />
        </div>
      </div>

      {/* Category + Condition */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Category</Label>
          <Controller
            control={form.control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={(v) => field.onChange(v || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pick a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {fieldErr("category_id") && (
            <p className="text-xs text-red-600">{fieldErr("category_id")}</p>
          )}
        </div>
        <div className="space-y-1">
          <Label>Condition</Label>
          <Controller
            control={form.control}
            name="condition"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="refurbished">Refurbished</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      {/* Prices + Quantity */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="price_min">Price min (₹)</Label>
          <Input
            id="price_min"
            type="number"
            min={0}
            {...form.register("price_min", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
          />
          {fieldErr("price_min") && <p className="text-xs text-red-600">{fieldErr("price_min")}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="price_max">Price max (₹)</Label>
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
          <Label htmlFor="quantity">Quantity in stock</Label>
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

      {/* Description */}
      <div className="space-y-1">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={4} {...form.register("description")} />
      </div>

      {/* Specs (dynamic key-value list) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Specs</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ key: "", value: "" })}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add spec
          </Button>
        </div>
        {fields.length === 0 && (
          <p className="text-xs text-gray-500">
            No specs yet. Click &ldquo;Add spec&rdquo; to add RAM, Storage, etc.
          </p>
        )}
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <Input placeholder="Key (e.g. RAM)" {...form.register(`specs.${index}.key` as const)} />
            <Input
              placeholder="Value (e.g. 16GB)"
              {...form.register(`specs.${index}.value` as const)}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => remove(index)}
              aria-label={`Remove spec ${index + 1}`}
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
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="font-medium">Active</Label>
                <p className="text-xs text-gray-500">Visible on the public storefront</p>
              </div>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
        <Controller
          control={form.control}
          name="is_featured"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="font-medium">Featured</Label>
                <p className="text-xs text-gray-500">Show on homepage carousel</p>
              </div>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </div>

      {/* Submit */}
      <div className="flex justify-end gap-2 border-t pt-4">
        <SubmitButton />
      </div>
    </form>
  );
}
