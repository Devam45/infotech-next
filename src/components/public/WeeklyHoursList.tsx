import { groupWeeklyHours } from "@/core/domain/opening-hours";
import type { WeeklyHours } from "@/ports/types";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { formatClock, interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";

/**
 * Opening hours as a compact table, grouping consecutive days that share
 * the same windows ("Tuesday – Sunday"). Hook-free so it renders in both
 * server and client components; the caller passes the dictionary.
 */
export function WeeklyHoursList({
  hours,
  t,
  locale,
  className,
}: {
  hours: WeeklyHours;
  t: Dictionary;
  locale: Locale;
  className?: string;
}) {
  return (
    <table className={cn("text-sm", className)}>
      <tbody>
        {groupWeeklyHours(hours).map((group) => {
          const first = t.days[group.days[0]!];
          const last = t.days[group.days[group.days.length - 1]!];
          const label = group.days.length > 1 ? `${first} – ${last}` : first;
          const value =
            group.windows.length === 0
              ? t.hours.closed
              : group.windows
                  .map((w) =>
                    interpolate(t.hours.range, {
                      open: formatClock(w.openMinutes, locale),
                      close: formatClock(w.closeMinutes, locale),
                    }),
                  )
                  .join(t.hours.separator);
          return (
            <tr key={group.days.join("-")} className="align-top">
              <th
                scope="row"
                className="py-1 pr-4 text-left font-medium text-slate-700 dark:text-slate-300"
              >
                {label}
              </th>
              <td
                className={cn(
                  "py-1 tabular-nums text-slate-600 dark:text-slate-400",
                  group.windows.length === 0 && "text-rose-600 dark:text-rose-400",
                )}
              >
                {value}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
