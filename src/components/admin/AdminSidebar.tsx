import Image from "next/image";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { NavLink } from "./NavLink";
import { NAV_ITEMS } from "./nav-items";

export async function AdminSidebar() {
  const [{ t }, shop] = await Promise.all([getI18n(), getShopSettings()]);
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-card md:flex md:flex-col">
      <Link href="/admin" className="flex items-center gap-3 border-b border-border px-5 py-4">
        <Image src="/logo-iss.png" alt="" width={80} height={45} className="h-8 w-auto" />
        <span className="min-w-0">
          <span className="block truncate font-display text-sm font-bold">{shop.short_name}</span>
          <span className="block text-xs text-muted-foreground">{t.admin.title}</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label={t.admin.nav.label}>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} item={item} variant="sidebar" />
        ))}
      </nav>
    </aside>
  );
}
