"use client";

import Link from "next/link";
import Image from "next/image";
import { m } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Languages,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { WeeklyHoursList } from "@/components/public/WeeklyHoursList";
import { Markdown } from "@/components/public/chat/Markdown";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import {
  addressLines,
  mapsEmbedUrl,
  oneLineAddress,
  mapsSearchUrl,
  telUrl,
  whatsappUrl,
} from "@/lib/shop";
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
  accent: string;
  iconColor: string;
}

const cardClass =
  "group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-line/70 bg-paper p-6 text-left shadow-soft transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-lift";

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
      accent: "to-brand/10",
      iconColor: "text-brand",
    },
    {
      key: "whatsapp",
      icon: MessageCircle,
      title: t.contact.methods.whatsapp.title,
      description: interpolate(t.contact.methods.whatsapp.description, vars),
      cta: t.contact.methods.whatsapp.cta,
      href: waHref,
      external: true,
      accent: "",
      iconColor: "text-ok",
    },
    {
      key: "call",
      icon: Phone,
      title: t.contact.methods.call.title,
      description: t.contact.methods.call.description,
      cta: mobileDisplay,
      href: telUrl(shop.phone_mobile),
      accent: "",
      iconColor: "text-brand",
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
            accent: "from-brand/20 to-brand/5",
            iconColor: "text-brand",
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
      accent: "",
      iconColor: "text-brand",
    },
  ];

  return (
    <div className="wall-mint relative">
      <section className="mx-auto flex max-w-6xl items-center gap-10 px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="min-w-0 flex-1">
          <h1 className="enter font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
            {t.contact.titleLead} {t.contact.titleAccent}
          </h1>
          <m.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft"
          >
            {t.contact.subtitle}
          </m.p>
          <div className="mt-6">
            <OpenNowBadge />
          </div>
        </div>
        {/* The shop's visiting card; decorative, the cards below carry the details. */}
        <div
          aria-hidden="true"
          className="hidden w-[22rem] shrink-0 -rotate-2 rounded-2xl bg-paper p-7 shadow-lift lg:block"
        >
          <span className="inline-flex rounded-lg bg-white px-2 py-1.5 shadow-soft">
            <Image src="/logo-iss.png" alt="" width={88} height={50} className="h-8 w-auto" />
          </span>
          <p className="mt-6 font-display text-xl font-bold leading-tight text-ink">
            {shop.shop_name}
          </p>
          <p className="text-[15px] text-ink-soft">{shop.owner_name}</p>
          <p className="mt-6 font-display text-2xl font-bold text-ink">{mobileDisplay}</p>
          <p className="mt-1 text-[15px] leading-snug text-ink-soft">{oneLineAddress(shop)}</p>
        </div>
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {methods.map((method, i) => {
            const Icon = method.icon;
            const inner = (
              <>
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-sheet ${method.accent} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div className="relative flex h-full flex-col">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sheet transition-colors group-hover:bg-paper">
                    <Icon className={`h-6 w-6 ${method.iconColor}`} aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-semibold text-ink">
                    {method.title}
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-ink-soft">
                    {method.description}
                  </p>
                  <p className="mt-auto inline-flex items-center gap-1 break-all pt-4 text-[15px] font-semibold text-brand">
                    {method.cta}
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </>
            );
            return (
              <m.li
                key={method.key}
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
              >
                {method.onClick ? (
                  <button type="button" onClick={method.onClick} className={cardClass}>
                    {inner}
                  </button>
                ) : (
                  <a
                    href={method.href}
                    target={method.external ? "_blank" : undefined}
                    rel={method.external ? "noopener noreferrer" : undefined}
                    className={cardClass}
                  >
                    {inner}
                  </a>
                )}
              </m.li>
            );
          })}
        </ul>
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col overflow-hidden rounded-3xl border border-line/70 bg-paper shadow-soft lg:col-span-2">
            <div className="aspect-[16/10] w-full">
              <iframe
                src={mapsEmbedUrl(shop.shop_name, shop, shop)}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={interpolate(t.contact.mapTitle, vars)}
                allowFullScreen
              />
            </div>
            <div className="grid flex-1 sm:grid-cols-2">
              <div className="relative aspect-[4/3] sm:aspect-[unset] sm:min-h-64">
                <Image
                  src={SHOP_PHOTOS.shopBoard.src}
                  fill
                  alt={interpolate(t.photos.shopBoard, vars)}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                  className="bg-sheet object-cover object-top"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {t.contact.boardTitle}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-ink-soft">
                  {t.contact.boardBody}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col rounded-3xl border border-line/70 bg-paper p-6 shadow-soft">
              <Image
                src={SHOP_PHOTOS.shopFront.src}
                width={SHOP_PHOTOS.shopFront.width}
                height={SHOP_PHOTOS.shopFront.height}
                alt={interpolate(t.photos.shopFront, vars)}
                sizes="(min-width: 1024px) 400px, 100vw"
                className="mb-5 aspect-[4/3] w-full rounded-2xl bg-sheet object-cover"
              />
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                {t.contact.shopTitle}
              </h2>
              <address className="mt-3 text-[15px] not-italic leading-relaxed text-ink-soft">
                <span className="block font-medium text-ink">{shop.shop_name}</span>
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              {shop.phone_landline && (
                <a
                  href={telUrl(shop.phone_landline)}
                  className="mt-3 inline-flex items-center gap-1.5 text-[15px] text-ink-soft hover:text-brand"
                >
                  <Phone className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  {interpolate(t.contact.landline, { landline: shop.phone_landline })}
                </a>
              )}
            </div>
            <div className="rounded-3xl border border-line/70 bg-paper p-6 shadow-soft">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-ink">
                  <Clock className="h-5 w-5 text-brand" aria-hidden="true" />
                  {t.contact.hoursTitle}
                </h2>
              </div>
              <WeeklyHoursList
                hours={shop.weekly_hours}
                t={t}
                locale={locale}
                className="mt-4 w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="rise mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t.contact.faqTitle}
          </h2>
          <p className="mt-3 text-base text-ink-soft">{t.contact.faqSubtitle}</p>
          {faqsTranslated && (
            <p className="mt-2 inline-flex items-center gap-1 text-[13px] text-ink-soft">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {t.contact.aiTranslated}
            </p>
          )}
          <div className="mt-8 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.id}
                className="group rounded-3xl border border-line/70 bg-paper shadow-soft transition-colors hover:border-brand/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-ink">
                  {faq.question}
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-ink-soft transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-5 pb-5 text-base leading-relaxed text-ink-soft">
                  <Markdown text={faq.answer} />
                </div>
              </details>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline"
            >
              {t.contact.faqAll}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
          icon: <Phone className="h-5 w-5" aria-hidden="true" />,
        }}
      />
    </div>
  );
}
