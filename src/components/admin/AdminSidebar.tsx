import Image from "next/image";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { NavLink } from "./NavLink";
import { NAV_GROUPS, NAV_ITEMS, type NavBadges } from "./nav-items";

/** Desktop navigation: the shop's label, then the sections in three groups. */
export async function AdminSidebar({ badges = {} }: { badges?: NavBadges }) {
  const [{ t }, shop] = await Promise.all([getI18n(), getShopSettings()]);
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line/70 bg-card md:flex md:flex-col">
      <Link href="/admin" className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-11 items-center rounded-xl bg-white px-1.5 shadow-soft">
          <Image src="/logo-iss.png" alt="" width={80} height={45} className="h-7 w-auto" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-bold leading-tight">
            {shop.short_name}
          </span>
          <span className="block text-[13px] text-muted-foreground">{t.admin.title}</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6" aria-label={t.admin.nav.label}>
        {NAV_GROUPS.map((group) => (
          <section key={group.id}>
            <h2 className="px-3 pb-1 text-[13px] font-semibold text-muted-foreground">
              {t.admin.nav[group.label]}
            </h2>
            {NAV_ITEMS.filter((i) => i.group === group.id).map((item) => (
              <NavLink key={item.href} item={item} variant="sidebar" badge={badges[item.key]} />
            ))}
          </section>
        ))}
      </nav>
    </aside>
  );
}
