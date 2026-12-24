"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Languages,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { WeeklyHoursList } from "@/components/public/WeeklyHoursList";
import { FaqList } from "@/components/public/FaqList";
import { PageHead } from "@/components/public/PageHead";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { addressLines, mapsEmbedUrl, mapsSearchUrl, telUrl, whatsappUrl } from "@/lib/shop";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import { SHOP_PHOTOS } from "@/lib/photos";

export interface FaqTeaserItem {
  id: string;
  question: string;
  answer: string;
}

interface Method {
  key: string;
  icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
  href?: string;
  onClick?: () => void;
  external?: boolean;
}

const TITLE = "painted font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)]";

export function ContactContent({
  faqs,
  faqsTranslated,
}: {
  faqs: FaqTeaserItem[];
  faqsTranslated: boolean;
}) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;
  const vars = { owner, locality: shop.address_locality, shop: shop.shop_name };
  const waHref = whatsappUrl(
    shop.phone_mobile,
    interpolate(t.wa.contact, { shortName: shop.short_name }),
  );
  const mobileDisplay = formatIndianPhoneForDisplay(shop.phone_mobile);

  const methods: Method[] = [
    {
      key: "ai",
      icon: Sparkles,
      ...t.contact.methods.ai,
      onClick: () => openChat(),
    },
    {
      key: "whatsapp",
      icon: MessageCircle,
      title: t.contact.methods.whatsapp.title,
      description: interpolate(t.contact.methods.whatsapp.description, vars),
      cta: t.contact.methods.whatsapp.cta,
      href: waHref,
      external: true,
    },
    {
      key: "call",
      icon: Phone,
      title: t.contact.methods.call.title,
      description: t.contact.methods.call.description,
      cta: mobileDisplay,
      href: telUrl(shop.phone_mobile),
    },
    ...(shop.email
      ? [
          {
            key: "email",
            icon: Mail,
            title: t.contact.methods.email.title,
            description: t.contact.methods.email.description,
            cta: shop.email,
            href: `mailto:${shop.email}`,
          },
        ]
      : []),
    {
      key: "visit",
      icon: MapPin,
      title: t.contact.methods.visit.title,
      description: interpolate(t.contact.methods.visit.description, vars),
      cta: t.contact.methods.visit.cta,
      href: mapsSearchUrl(shop.shop_name, shop),
      external: true,
    },
  ];

  return (
    <>
      <PageHead
        field="maroon"
        title={`${t.contact.titleLead} ${t.contact.titleAccent}`}
        intro={t.contact.subtitle}
      >
        <OpenNowBadge className="mt-6 bg-white/15 text-white" />
      </PageHead>

      {/* Every way to reach the shop, one line each on the same board. */}
      <section className="px-4 sm:px-6 lg:px-8">
        <ul className="board mx-auto -mt-5 max-w-7xl divide-y-2 divide-sheet px-5 py-3 sm:px-8 sm:py-5">
          {methods.map((method) => {
            const Icon = method.icon;
            const inner = (
              <>
                <Icon className="h-8 w-8 shrink-0 text-aqua" aria-hidden="true" />
                <span className="min-w-0 lg:grid lg:flex-1 lg:grid-cols-[1fr_1.6fr] lg:items-center lg:gap-8">
                  <h2 className="font-display text-2xl sm:text-3xl">{method.title}</h2>
                  <span className="mt-1 block lg:mt-0">
                    {method.description}
                    <span className="mt-1 flex items-center gap-2 break-all font-bold text-aqua underline-offset-4 group-hover:underline">
                      {method.cta}
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="ml-auto h-6 w-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </>
            );
            const row = "group flex w-full items-center gap-4 py-5 text-left sm:gap-6";
            return (
              <li key={method.key}>
                {method.onClick ? (
                  <button type="button" onClick={method.onClick} className={row}>
                    {inner}
                  </button>
                ) : (
                  <a
                    href={method.href}
                    target={method.external ? "_blank" : undefined}
                    rel={method.external ? "noopener noreferrer" : undefined}
                    className={row}
                  >
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          <div>
            <h2 className={TITLE}>{t.contact.shopTitle}</h2>
            <address className="mt-5 text-lg not-italic">
              <span className="block font-bold">{shop.shop_name}</span>
              {addressLines(shop).map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={mapsSearchUrl(shop.shop_name, shop)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-main"
              >
                <MapPin aria-hidden="true" />
                {t.footer.directions}
              </a>
              {shop.phone_landline && (
                <a href={telUrl(shop.phone_landline)} className="btn btn-line">
                  <Phone aria-hidden="true" />
                  {formatIndianPhoneForDisplay(shop.phone_landline)}
                </a>
              )}
            </div>
            <iframe
              src={mapsEmbedUrl(shop.shop_name, shop, shop)}
              className="mt-8 aspect-[4/3] w-full border-[10px] border-white shadow-lift sm:aspect-[16/10]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={interpolate(t.contact.mapTitle, vars)}
              allowFullScreen
            />
          </div>
          <div className="space-y-10">
            <div>
              <h2 className="font-display text-3xl">{t.contact.hoursTitle}</h2>
              <div className="surface mt-4 px-5 py-4">
                <WeeklyHoursList
                  hours={shop.weekly_hours}
                  t={t}
                  locale={locale}
                  className="w-full !text-base"
                />
              </div>
            </div>
            <figure>
              <Image
                src={SHOP_PHOTOS.shopFront.src}
                width={SHOP_PHOTOS.shopFront.width}
                height={SHOP_PHOTOS.shopFront.height}
                alt={interpolate(t.photos.shopFront, vars)}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="w-full border-[10px] border-white shadow-lift"
              />
              <Image
                src={SHOP_PHOTOS.shopBoard.src}
                width={SHOP_PHOTOS.shopBoard.width}
                height={SHOP_PHOTOS.shopBoard.height}
                alt={interpolate(t.photos.shopBoard, vars)}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="mt-5 w-full border-[10px] border-white shadow-lift"
              />
              <figcaption className="mt-4">
                <span className="font-display text-xl">{t.contact.boardTitle}</span>
                <span className="mt-1 block">{t.contact.boardBody}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="bg-sheet px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-5xl">
            <h2 className={TITLE}>{t.contact.faqTitle}</h2>
            <p className="mt-4 text-lg">{t.contact.faqSubtitle}</p>
            {faqsTranslated && (
              <p className="mt-2 flex items-center gap-2 text-[15px]">
                <Languages className="h-4 w-4" aria-hidden="true" />
                {t.contact.aiTranslated}
              </p>
            )}
            <div className="mt-8">
              <FaqList items={faqs} />
            </div>
            <Link href="/faq" className="btn btn-line mt-6">
              {t.contact.faqAll}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <ClosingCoupon
        title={t.contact.finalTitle}
        body={interpolate(t.contact.finalBody, vars)}
        whatsappMessage={interpolate(t.wa.contact, {
          shortName: shop.short_name,
        })}
        whatsappLabel={t.contact.finalCta}
        third={{
          href: telUrl(shop.phone_mobile),
          label: t.fab.call,
          icon: <Phone aria-hidden="true" />,
        }}
      />
    </>
  );
}
