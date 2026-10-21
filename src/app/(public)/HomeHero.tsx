"use client";

/**
 * Home hero: the shop's counter slip. A paper panel with the striped band
 * across its top, the shop's label, what the shop is and where (h1), live
 * hours, the two ways people actually reach Rahul (WhatsApp, call), and the
 * one live thing — ask the assistant about the real stock. Beside it sits
 * an item "on the counter today", passed in by the server (`aside`).
 *
 * Everything is visible on first paint; the entrance is CSS and only runs
 * when the visitor allows motion.
 */

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle, Phone, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { telUrl, whatsappUrl } from "@/lib/shop";

export function HomeHero({ aside }: { aside?: ReactNode }) {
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

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    openChat(q || undefined);
    setQuestion("");
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="enter bg-paper lg:col-span-7">
          <div aria-hidden="true" className="stripe-band h-10 sm:h-14" />

          <div className="px-6 pb-8 pt-7 sm:px-10 sm:pb-10">
            <Image
              src="/logo-iss.png"
              alt=""
              width={160}
              height={90}
              priority
              className="h-12 w-auto sm:h-14"
            />

            <h1 className="mt-8 font-display text-[clamp(2.2rem,0.8rem+3.6vw,4.5rem)] font-extrabold text-ink">
              {interpolate(t.hero.title, vars)}
            </h1>
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
              {interpolate(t.hero.subtitle, vars)}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={whatsappUrl(shop.phone_mobile, t.wa.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 bg-wa px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-wa/90 active:translate-y-px"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t.fab.whatsappTooltip}
              </a>
              <a
                href={telUrl(shop.phone_mobile)}
                className="inline-flex h-12 items-center gap-2 bg-ink px-6 text-[15px] font-semibold text-paper transition-[background-color,transform] duration-150 hover:bg-ink/85 active:translate-y-px"
              >
                <Phone className="h-5 w-5" aria-hidden="true" />
                {t.fab.call}
              </a>
              <OpenNowBadge className="h-12 bg-sheet" />
              <Link
                href="/inventory"
                className="group inline-flex h-12 items-center gap-2 px-2 text-[15px] font-semibold text-ink transition-colors hover:text-brand"
              >
                {t.hero.browse}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* The tear-off part of the slip: ask the assistant. */}
          <form onSubmit={ask} role="search" className="perforation mx-6 pb-8 pt-7 sm:mx-10">
            <label htmlFor="hero-ask" className="text-[15px] font-semibold text-ink">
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
                className="h-12 min-w-0 flex-1 bg-sheet px-4 text-base text-ink outline-none placeholder:text-ink-soft focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand"
              />
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center gap-2 bg-brand px-5 text-[15px] font-semibold text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand/90 active:translate-y-px"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t.hero.askButton}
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
                    className="inline-flex min-h-11 items-center bg-sheet px-3.5 text-sm text-ink transition-colors hover:bg-ink hover:text-paper"
                  >
                    {example}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-ink-soft">{t.hero.askHint}</p>
          </form>
        </div>

        {aside && (
          <div className="enter lg:col-span-5" style={{ ["--d" as string]: "140ms" }}>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}
