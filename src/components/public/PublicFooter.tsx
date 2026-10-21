/**
 * Site footer — the back of the stationery: an invitation to the shop with
 * directions, the real address, numbers and split hours, and the shop's
 * name set large enough to be cropped by the page edge.
 */

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { addressLines, mapsSearchUrl, telUrl } from "@/lib/shop";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { WeeklyHoursList } from "./WeeklyHoursList";
import { PUBLIC_NAV } from "./nav-items-public";

const LINK =
  "inline-flex min-h-11 items-center gap-2.5 text-white transition-colors hover:text-white/75";

export async function PublicFooter() {
  const [shop, { t, locale }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = {
    locality: shop.address_locality,
    brands: shop.brand_partners.join(", "),
    shop: shop.shop_name,
    year: new Date().getFullYear(),
  };
  const socials = [
    { href: shop.instagram_url, label: t.footer.instagram },
    { href: shop.facebook_url, label: t.footer.facebook },
  ].filter((s): s is typeof s & { href: string } => Boolean(s.href));
  const wordmark = shop.short_name.split(" ")[0] ?? shop.short_name;

  return (
    <footer
      data-analytics-surface="footer"
      className="relative isolate mt-24 overflow-hidden rounded-t-[2.5rem] bg-[#0a1124] text-white"
    >
      <div
        aria-hidden="true"
        className="absolute -top-40 left-1/4 -z-10 h-96 w-[40rem] rounded-full bg-[#2563eb]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-20 top-20 -z-10 h-80 w-80 rounded-full bg-[#7c3aed]/25 blur-3xl"
      />
      <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-display text-[clamp(2.75rem,6vw,5rem)] font-bold">
              {t.footer.invite}
            </h2>
            <p className="mt-5 max-w-md text-lg text-white/80">{interpolate(t.footer.about, vars)}</p>
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-[15px] font-semibold text-[#0f172a] transition-[background-color,transform] duration-150 hover:bg-white/90 active:translate-y-px"
            >
              <MapPin className="h-5 w-5" aria-hidden="true" />
              {t.footer.directions}
            </a>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-6">
            <div>
              <h3 className="text-lg font-semibold">{t.footer.visitUs}</h3>
              <address className="mt-3 not-italic leading-relaxed text-white/85">
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              <div className="mt-3 flex flex-col">
                <a href={telUrl(shop.phone_mobile)} className={LINK}>
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular">{formatIndianPhoneForDisplay(shop.phone_mobile)}</span>
                </a>
                {shop.phone_landline && (
                  <a href={telUrl(shop.phone_landline)} className={LINK}>
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span className="tabular">{shop.phone_landline}</span>
                    <span className="text-white/70">({t.common.landline})</span>
                  </a>
                )}
                {shop.email && (
                  <a href={`mailto:${shop.email}`} className={LINK}>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {shop.email}
                  </a>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold">{t.footer.hours}</h3>
              <WeeklyHoursList hours={shop.weekly_hours} t={t} locale={locale} className="mt-3" />
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 text-[15px] sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label={t.nav.main} className="flex flex-wrap gap-x-5">
            {PUBLIC_NAV.map((item) => (
              <Link key={item.href} href={item.href} className={LINK}>
                {t.nav[item.key]}
              </Link>
            ))}
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                {s.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-x-5 text-white/75">
            <p>{interpolate(t.footer.rights, vars)}</p>
            <Link href="/privacy" className={LINK}>
              {t.footer.privacy}
            </Link>
          </div>
        </div>
      </div>

      {/* The name, larger than the page can hold: cropped by the bottom edge. */}
      <p
        aria-hidden="true"
        className="pointer-events-none mt-6 select-none whitespace-nowrap px-4 font-display text-[27vw] font-extrabold leading-[0.8] text-gradient opacity-80 sm:px-6 lg:px-8"
        style={{ transform: "translateY(22%)", marginBottom: "-6vw" }}
      >
        {wordmark}
      </p>
    </footer>
  );
}
