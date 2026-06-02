import Link from "next/link";
import { NavLink } from "./NavLink";
import { NAV_ITEMS } from "./nav-items";

export function AdminSidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-gray-200 bg-white md:flex md:flex-col">
      <div className="border-b border-gray-200 px-6 py-4">
        <Link href="/admin" className="text-lg font-semibold">
          Infotech Systems and Solutions
        </Link>
        <p className="text-xs text-gray-500">Admin</p>
      </div>
      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} item={item} variant="sidebar" />
        ))}
      </nav>
    </aside>
  );
}
