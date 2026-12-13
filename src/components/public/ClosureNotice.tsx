import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { formatCalendarDate, formatDateRange, interpolate } from "@/i18n/format";
import { SHOP_CLOSURE, addDays, closureAnnounced } from "@/lib/shop-closure";

/**
 * Full-width strip above the header on every public page while a temporary
 * closure is coming up or under way. Rendered per request, so it is gone by
 * itself once the last closed day is over.
 */
export async function ClosureNotice() {
  const [settings, { t, locale }] = await Promise.all([getShopSettings(), getI18n()]);
  if (!closureAnnounced(SHOP_CLOSURE, new Date(), settings.time_zone)) return null;

  const dates = formatDateRange(SHOP_CLOSURE.from, SHOP_CLOSURE.until, locale);
  const reopen = formatCalendarDate(addDays(SHOP_CLOSURE.until, 1), locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <aside aria-label={t.closure.label} className="bg-danger text-white dark:text-stone">
      <div className="mx-auto max-w-7xl px-4 py-3 text-center sm:px-6 lg:px-8">
        <p className="font-display text-xl font-bold leading-tight sm:text-2xl">
          {interpolate(t.closure.title, { dates })}
        </p>
        <p className="mt-1 text-base font-medium sm:text-lg">
          {interpolate(t.closure.detail, { reopen })}
        </p>
      </div>
    </aside>
  );
}
