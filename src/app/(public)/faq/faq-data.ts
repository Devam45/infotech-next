/**
 * FAQ category display metadata.
 *
 * Maps each FaqCategoryId to its label + icon for rendering. This is
 * stable presentation data (not changed by the admin), so it lives in
 * code rather than the database. The hardcoded FAQ content array
 * that used to live here was replaced in INF-066 — FAQs are now
 * owner-editable via /admin/faq and fetched from the database at
 * request time.
 *
 * If a new category is ever needed:
 *   1. Add the id to FaqCategoryId in ports/types.ts
 *   2. Add an entry below for icon + label
 *   3. Update the CHECK constraint in the faqs table migration
 */

import { Clock, Wrench, Package, Camera, CreditCard } from "lucide-react";
import type { FaqCategoryId } from "@/ports/types";

export interface CategoryMeta {
  label: string;
  icon: typeof Clock;
}

export const CATEGORY_META: Record<FaqCategoryId, CategoryMeta> = {
  hours: { label: "Hours & Visiting", icon: Clock },
  repairs: { label: "Repairs & Service", icon: Wrench },
  products: { label: "Products & Pricing", icon: Package },
  cctv: { label: "CCTV & Installation", icon: Camera },
  payments: { label: "Payments & Receipts", icon: CreditCard },
};
