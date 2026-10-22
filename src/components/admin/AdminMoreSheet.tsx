"use client";

/**
 * Phone "More" tab: a bottom sheet with every section that isn't one of the
 * four primary tabs, grouped. The tab itself shows as active when the
 * current page lives in the sheet.
 */

import { useState } from "react";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, NAV_ITEMS } from "./nav-items";
import { NavLink, isActiveItem } from "./NavLink";

export function AdminMoreSheet() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const secondary = NAV_ITEMS.filter((i) => !i.primary);
  const inSheet = secondary.some((i) => isActiveItem(pathname, i.href));

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className={cn(
          "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors",
          inSheet ? "text-brand" : "text-muted-foreground hover:text-ink",
        )}
      >
        <span
          className={cn(
            "flex h-8 w-14 items-center justify-center rounded-full",
            inSheet && "bg-brand/15 text-brand",
          )}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </span>
        {t.admin.nav.more}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-lift data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom"
        >
          <div className="flex items-center justify-between px-5 pt-4">
            <Dialog.Title className="font-display text-xl font-bold">
              {t.admin.nav.more}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t.admin.common.cancel}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {NAV_GROUPS.map((group) => {
            const items = secondary.filter((i) => i.group === group.id);
            if (items.length === 0) return null;
            return (
              <section key={group.id} className="px-3 pb-3 pt-2">
                <h2 className="px-3 pb-1 text-[13px] font-semibold text-muted-foreground">
                  {t.admin.nav[group.label]}
                </h2>
                {items.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    variant="sheet"
                    onNavigate={() => setOpen(false)}
                  />
                ))}
              </section>
            );
          })}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
