"use client";

/**
 * Shop settings for client components (header, badges, WhatsApp button,
 * chat). Provided once by the root layout from the cached settings row.
 */

import { createContext, useContext, type ReactNode } from "react";
import type { ShopSettings } from "@/ports/types";

const ShopContext = createContext<ShopSettings | null>(null);

export function ShopProvider({
  settings,
  children,
}: {
  settings: ShopSettings;
  children: ReactNode;
}) {
  return <ShopContext.Provider value={settings}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopSettings {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShop must be used inside <ShopProvider>");
  return value;
}
