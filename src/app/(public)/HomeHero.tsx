"use client";

/**
 * Home hero: what the shop is and where (h1, with the locality in the
 * brand gradient), live hours, the two ways people reach Rahul (WhatsApp,
 * call) and the one live thing — ask the assistant about the real stock.
 * Beside it, the 3D stage: a real three.js laptop over a soft light, with
 * isometric devices floating around it.
 *
 * Everything readable is visible on first paint; the 3D loads afterwards.
 */

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { LOCALE_META, LOCALES } from "@/i18n/config";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { HeroStage } from "@/components/public/three-d/HeroStage";
import { IsoCctv, IsoPrinter, IsoRouter } from "@/components/public/three-d/IsoDevices";
import { telUrl, whatsappUrl } from "@/lib/shop";

export function HomeHero() {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const vars = {
    locality: shop.address_locality,
    year: shop.founded_year,
    brands: shop.brand_partners.join(", "),
  };
  // The locality is set in the gradient; the rest of the title stays ink.
  const [before, after = ""] = t.hero.title.split("{locality}");
  const services = t.services.items;

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    openChat(q || undefined);
    setQuestion("");
  }

  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="dot-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_70%_45%,black,transparent)]"
      />

      {/* Phones: intro, 3D stage, ask box. Large screens: the stage spans
          both rows on the right. */}
      <div className="mx-auto grid max-w-7xl items-center gap-x-12 gap-y-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-24 lg:pt-14">
        <div className="enter order-1 lg:col-start-1 lg:row-start-1 lg:self-end">
          <div className="glass inline-flex items-center gap-3 rounded-full py-1 pl-1 pr-4 shadow-soft xl:py-1.5 xl:pl-4">
            <OpenNowBadge className="xl:hidden" />
            <span className="hidden text-sm font-medium text-ink-soft sm:inline">
              {interpolate(t.hero.eyebrow, vars)}
            </span>
          </div>

          <h1 className="mt-6 font-display text-[clamp(2.5rem,1rem+4.2vw,4.75rem)] font-extrabold text-ink">
            {before}
            <span className="text-gradient">{shop.address_locality}</span>
            {after}
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
            {interpolate(t.hero.subtitle, vars)}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl(shop.phone_mobile, t.wa.general)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-wa px-6 text-[15px] font-semibold text-white shadow-soft transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              {t.fab.whatsappTooltip}
            </a>
            <a
              href={telUrl(shop.phone_mobile)}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-line bg-paper px-6 text-[15px] font-semibold text-ink shadow-soft transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Phone className="h-5 w-5 text-brand" aria-hidden="true" />
              {t.fab.call}
            </a>
            <Link
              href="/inventory"
              className="group inline-flex h-12 items-center gap-2 px-2 text-[15px] font-semibold text-ink transition-colors hover:text-brand"
            >
              {t.hero.browse}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <form
          onSubmit={ask}
          role="search"
          className="surface enter order-3 max-w-xl rounded-3xl p-4 sm:p-5 lg:col-start-1 lg:row-start-2 lg:self-start"
          style={{ ["--d" as string]: "100ms" }}
        >
          <label
            htmlFor="hero-ask"
            className="flex items-center gap-2 text-[15px] font-semibold text-ink"
          >
            <span className="bg-gradient-brand inline-flex h-7 w-7 items-center justify-center rounded-lg text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            {t.hero.askLabel}
          </label>
          <div className="mt-3 flex gap-2">
            <input
              ref={inputRef}
              id="hero-ask"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.hero.askPlaceholder}
              maxLength={300}
              autoComplete="off"
              className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-sheet/60 px-4 text-base text-ink outline-none transition-colors placeholder:text-ink-soft focus-visible:border-brand focus-visible:bg-paper focus-visible:outline-none"
            />
            <button
              type="submit"
              className="bg-gradient-brand inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-5 text-[15px] font-semibold text-white shadow-glow transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              {t.hero.askButton}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label={t.hero.useExample}>
            {t.hero.examples.map((example) => (
              <li key={example}>
                {/* Fills the box for editing — nothing is sent without the visitor. */}
                <button
                  type="button"
                  onClick={() => {
                    setQuestion(example);
                    inputRef.current?.focus();
                  }}
                  data-track="suggestion_clicked"
                  className="inline-flex min-h-10 items-center rounded-full border border-line bg-paper px-3.5 text-sm text-ink transition-colors hover:border-brand/40 hover:bg-brand/5 hover:text-brand"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-soft">{t.hero.askHint}</p>
        </form>

        <div
          className="enter relative order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          style={{ ["--d" as string]: "150ms" }}
        >
          <div
            aria-hidden="true"
            className="bg-gradient-brand absolute inset-[14%] -z-10 rounded-full opacity-25 blur-3xl dark:opacity-35"
          />
          <HeroStage
            className="aspect-[5/4] w-full"
            title={shop.short_name}
            tiles={[services.laptops.title, services.repairs.title, services.cctv.title]}
            label={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
          />

          <IsoCctv
            title=""
            className="float absolute -top-2 right-0 w-24 sm:w-32"
            {...floatStyle("8s", "0ms", "-3deg")}
          />
          <IsoRouter
            title=""
            className="float absolute -bottom-2 left-0 w-20 sm:bottom-10 sm:w-32"
            {...floatStyle("9s", "1200ms", "2deg")}
          />
          <IsoPrinter
            title=""
            className="float absolute left-6 top-4 hidden w-20 sm:block"
            {...floatStyle("10s", "600ms", "-2deg")}
          />

          <div className="glass absolute bottom-0 right-2 flex max-w-[16rem] items-center gap-3 rounded-2xl px-4 py-3 shadow-lift sm:right-6">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-sm leading-tight">
              <span className="block font-semibold text-ink">{t.partners.eyebrow}</span>
              <span className="block truncate text-ink-soft">
                {shop.brand_partners.join(" · ")}
              </span>
            </span>
          </div>
          <div className="glass absolute right-4 top-[38%] hidden items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-ink shadow-soft sm:flex">
            <Sparkles className="h-4 w-4 text-iris" aria-hidden="true" />
            {LOCALES.map((l) => LOCALE_META[l].nativeName).join(" · ")}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Per-device float timing (duration, delay, resting turn) as CSS variables. */
function floatStyle(t: string, d: string, r: string) {
  return { style: { ["--t" as string]: t, ["--d" as string]: d, ["--r" as string]: r } };
}
