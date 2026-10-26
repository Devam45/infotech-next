import { getI18n } from "@/i18n/server";
import { NavLink } from "./NavLink";
import { NAV_ITEMS, type NavBadges } from "./nav-items";
import { AdminMoreSheet } from "./AdminMoreSheet";

/**
 * Phone navigation: the four things the owner does at the counter as tabs,
 * everything else under "More" — nothing scrolls off-screen.
 */
export async function AdminBottomNav({ badges = {} }: { badges?: NavBadges }) {
  const { t } = await getI18n();
  return (
    <nav
      aria-label={t.admin.nav.label}
      className="glass fixed inset-x-0 bottom-0 z-40 flex border-x-0 border-b-0 border-t-line/60 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV_ITEMS.filter((item) => item.primary).map((item) => (
        <NavLink key={item.href} item={item} variant="bottom" badge={badges[item.key]} />
      ))}
      <AdminMoreSheet />
    </nav>
  );
}
