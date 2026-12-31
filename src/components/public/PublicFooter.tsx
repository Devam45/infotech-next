/**
 * Site footer: the invitation to come by, the address, numbers and split
 * hours, and the pages once more.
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

const LINK = "inline-flex min-h-11 items-center gap-2.5 underline-offset-4 hover:underline";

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

  return (
    <footer data-analytics-surface="footer" className="field-deep relative isolate pb-24 md:pb-0">
      <div className="mx-auto max-w-[84rem] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="t-section font-display">{t.footer.invite}</h2>
            <p className="mt-4 max-w-md text-lg text-white/75">
              {interpolate(t.footer.about, vars)}
            </p>
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-paper mt-7"
            >
              <MapPin aria-hidden="true" />
              {t.footer.directions}
            </a>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-6">
            <div>
              <h3 className="font-display text-lg text-white/75">{t.footer.visitUs}</h3>
              <address className="mt-3 not-italic leading-relaxed">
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
              <h3 className="font-display text-lg text-white/75">{t.footer.hours}</h3>
              <WeeklyHoursList hours={shop.weekly_hours} t={t} locale={locale} className="mt-3" />
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-white/15 py-6 text-[15px] sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label={t.nav.main} className="flex flex-wrap gap-x-5">
            {PUBLIC_NAV.map((item) => (
              <Link key={item.href} href={item.href} className={LINK}>
                {t.nav[item.key]}
              </Link>
            ))}
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                {s.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-x-5">
            <p>{interpolate(t.footer.rights, vars)}</p>
            <Link href="/connect" className={LINK}>
              {t.footer.connect}
            </Link>
            <Link href="/privacy" className={LINK}>
              {t.footer.privacy}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
