import { getI18n } from "@/i18n/server";
import { NavLink } from "./NavLink";
import { NAV_ITEMS } from "./nav-items";

/** Mobile navigation: every section, horizontally scrollable on narrow phones. */
export function AdminBottomNav() {
  const { t } = getI18n();
  return (
    <nav
      aria-label={t.admin.nav.label}
      className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {NAV_ITEMS.map((item) => (
        <NavLink key={item.href} item={item} variant="bottom" />
      ))}
    </nav>
  );
}
