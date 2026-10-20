/**
 * FAQ category icons. Labels live in the i18n dictionary (faq.categories);
 * FAQ content itself is owner-editable in /admin/faq.
 */

import { Camera, Clock, CreditCard, Package, Wrench } from "lucide-react";
import type { FaqCategoryId } from "@/ports/types";

export const CATEGORY_ICONS: Record<FaqCategoryId, typeof Clock> = {
  hours: Clock,
  repairs: Wrench,
  products: Package,
  cctv: Camera,
  payments: CreditCard,
};
