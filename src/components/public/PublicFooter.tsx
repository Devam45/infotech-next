import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { addressLines, mapsSearchUrl, telUrl } from "@/lib/shop";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { WeeklyHoursList } from "./WeeklyHoursList";
import { PUBLIC_NAV } from "./nav-items-public";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

const linkClass =
  "flex items-center gap-2 text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400";

export async function PublicFooter() {
  const [shop, { t, locale }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = {
    locality: shop.address_locality,
    brands: shop.brand_partners.join(", "),
    shop: shop.shop_name,
    year: new Date().getFullYear(),
  };
  const socials = [
    { href: shop.instagram_url, label: t.footer.instagram, Icon: InstagramIcon },
    { href: shop.facebook_url, label: t.footer.facebook, Icon: FacebookIcon },
  ].filter((s): s is typeof s & { href: string } => Boolean(s.href));

  return (
    <footer data-analytics-surface="footer" className="relative z-30 mt-24 border-t border-slate-200/60 bg-white/60 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/logo-iss.png"
                alt={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
                width={120}
                height={68}
                className="h-10 w-auto"
              />
              <div className="flex flex-col leading-tight">
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {shop.short_name}
                </span>
                {shop.tagline && (
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-accent">
                    {shop.tagline}
                  </span>
                )}
              </div>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {interpolate(t.footer.about, vars)}
            </p>
            <nav aria-label={t.nav.main} className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {PUBLIC_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
                >
                  {t.nav[item.key]}
                </Link>
              ))}
            </nav>
            {socials.length > 0 && (
              <div className="mt-5 flex gap-3">
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-brand-accent hover:text-brand-accent dark:border-slate-700 dark:text-slate-400"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t.footer.visitUs}
            </h2>
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-3 flex items-start gap-2 text-sm text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
              <span>
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
                <span className="mt-1 inline-block text-xs font-medium underline-offset-2 group-hover:underline">
                  {t.common.openInMaps} →
                </span>
              </span>
            </a>
            <div className="mt-4 space-y-2 text-sm">
              <a href={telUrl(shop.phone_mobile)} className={linkClass}>
                <Phone className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                {formatIndianPhoneForDisplay(shop.phone_mobile)}
              </a>
              {shop.phone_landline && (
                <a href={telUrl(shop.phone_landline)} className={linkClass}>
                  <Phone className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                  {shop.phone_landline}
                  <span className="text-xs text-slate-500">({t.common.landline})</span>
                </a>
              )}
              {shop.email && (
                <a href={`mailto:${shop.email}`} className={linkClass}>
                  <Mail className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                  {shop.email}
                </a>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t.footer.hours}
            </h2>
            <WeeklyHoursList hours={shop.weekly_hours} t={t} locale={locale} className="mt-3" />
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200/50 pt-6 text-xs text-slate-500 dark:border-slate-800/50 sm:flex-row">
          <p>{interpolate(t.footer.rights, vars)}</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="transition-colors hover:text-brand-accent">
              {t.footer.privacy}
            </Link>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <p>{interpolate(t.footer.builtIn, vars)}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
