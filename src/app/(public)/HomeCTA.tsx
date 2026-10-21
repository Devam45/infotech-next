"use client";

/** The home page's close: the shared coupon, with "visit the shop" as the third way in. */

import { MapPin } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";

export function HomeCTA() {
  const { t } = useI18n();
  const shop = useShop();

  return (
    <ClosingCoupon
      title={`${t.cta.titleLead} ${t.cta.titleAccent}`}
      body={t.cta.body}
      note={t.cta.note}
      whatsappMessage={interpolate(t.wa.home, {
        shortName: shop.short_name,
        locality: shop.address_locality,
      })}
      whatsappLabel={t.cta.whatsapp}
      third={{
        href: "/contact",
        label: t.cta.visit,
        icon: <MapPin className="h-5 w-5" aria-hidden="true" />,
      }}
    />
  );
}
