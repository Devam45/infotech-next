/**
 * Page-level access to shop settings.
 *
 * Wrapped in Next's data cache (tag-invalidated when the owner saves the
 * settings page) and React's per-request cache, so a page render reads
 * the row at most once and usually not at all.
 */

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { container } from "@/infrastructure/container";
import type { ShopSettings } from "@/ports/types";

export const SHOP_SETTINGS_TAG = "shop-settings";

const cachedSettings = unstable_cache(
  async (): Promise<ShopSettings> => container.shopSettingsService.get(),
  ["shop-settings"],
  { tags: [SHOP_SETTINGS_TAG], revalidate: 300 },
);

export const getShopSettings = cache(() => cachedSettings());
