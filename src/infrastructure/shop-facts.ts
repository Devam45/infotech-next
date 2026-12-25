import type { ShopSettings } from "@/ports/types";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { addDays, closureAnnounced, longDate, type ShopClosure } from "@/lib/shop-closure";

/**
 * Plain-text shop facts for AI graders (nightly judge, quality evals), as
 * of `at` — the agent is told the date and time, so "we're closed now" is
 * only gradable if the judge knows when the answer was given.
 */
export function describeShopFacts(
  s: ShopSettings,
  at: Date,
  closure: ShopClosure | null,
  pricesOnRequest = false,
): string {
  const hours = Object.entries(s.weekly_hours)
    .map(
      ([day, windows]) =>
        `${day}: ${(windows ?? []).map((w) => `${w.open}-${w.close}`).join(", ") || "closed"}`,
    )
    .join("; ");
  return [
    `${s.shop_name} (${s.short_name}), ${s.address_locality}, ${s.address_region}.`,
    `Owner: ${s.owner_name}. Phone/WhatsApp: ${formatIndianPhoneForDisplay(s.phone_mobile)}.`,
    s.phone_landline && `Second phone number: ${s.phone_landline}.`,
    `Hours (${s.time_zone}): ${hours}.`,
    closureAnnounced(closure, at, s.time_zone) &&
      `Temporarily closed all day from ${longDate(closure.from)} to ${longDate(closure.until)} (${closure.reason}), reopening ${longDate(addDays(closure.until, 1))}. The hours above don't apply on those days; on every other day they do.`,
    `Time of the answer: ${at.toLocaleString("en-IN", { timeZone: s.time_zone, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })} (${s.time_zone}).`,
    `Authorized brands: ${s.brand_partners.join(", ")}.`,
    `Services: laptops, desktops, printers, accessories, repairs, CCTV installation.`,
    pricesOnRequest &&
      "Prices: the owner is updating them, so the assistant is right to give none and to send price and budget questions to the owner.",
  ]
    .filter(Boolean)
    .join("\n");
}
