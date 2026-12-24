"use client";

/**
 * 404 page — served for any unmatched route. Localized and driven by shop
 * settings (WhatsApp number); offers clear ways forward.
 */

import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";

export default function NotFound() {
  const { t } = useI18n();
  const shop = useShop();
  const links = [
    { href: "/", label: t.errors.home },
    { href: "/inventory", label: t.errors.inventory },
    { href: "/contact", label: t.errors.contactUs },
  ];

  return (
    <div className="field-maroon grid min-h-screen place-items-center px-4 py-16">
      <div className="board enter w-full max-w-2xl p-7 sm:p-12">
        <p className="font-display text-2xl">{t.errors.notFoundCode}</p>
        <h1 className="painted mt-1 font-display text-[clamp(2.2rem,1.4rem+3vw,3.75rem)]">
          {t.errors.notFoundTitle}
        </h1>
        <p className="mt-5 text-lg">{t.errors.notFoundBody}</p>
        <ul className="mt-5 divide-y-2 divide-sheet">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex min-h-14 items-center justify-between gap-4 text-lg font-bold"
              >
                {label}
                <ArrowRight
                  className="h-5 w-5 text-aqua transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
        <a
          href={whatsappUrl(shop.phone_mobile, t.wa.notFound)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-wa mt-6"
        >
          <MessageCircle aria-hidden="true" />
          {t.common.whatsappUs}
        </a>
      </div>
    </div>
  );
}
