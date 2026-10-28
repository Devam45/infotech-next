"use client";

/**
 * The assistant, open on the page: the headline and example questions on
 * the left; on the right the chat window itself, as customers see it, with
 * its real greeting and the question box. Example questions fill the box
 * for editing; nothing is sent without the visitor.
 */

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { ArrowUp } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";

export function HomeAsk() {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    openChat(q || undefined);
    setQuestion("");
  }

  return (
    <section className="wall-mint overflow-hidden px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1fr_1.35fr]">
        <div className="rise">
          <h2 className="font-display text-[clamp(2.4rem,1.4rem+3.6vw,4.5rem)] font-extrabold text-ink">
            {t.hero.askLabel}
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft sm:text-xl">
            {t.hero.askHint}
          </p>
          <ul className="mt-8 flex flex-wrap gap-2" aria-label={t.hero.useExample}>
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
                  className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-[15px] text-ink shadow-soft transition-colors hover:bg-ink hover:text-paper"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rise overflow-hidden rounded-[1.75rem] bg-paper shadow-lift">
          <div className="bg-gradient-brand flex items-center gap-3 px-5 py-4 text-white">
            <span className="flex h-11 shrink-0 items-center rounded-xl bg-white px-1.5 shadow-soft">
              <Image src="/logo-iss.png" alt="" width={44} height={25} className="h-6 w-auto" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold leading-tight">{t.chat.title}</p>
              <p className="truncate text-[13px] text-white/80">{t.chat.statusIdle}</p>
            </div>
          </div>

          <div className="bg-sheet/50 px-5 py-6 sm:py-8">
            <div className="max-w-[34rem] rounded-2xl rounded-bl-md border border-line/60 bg-paper px-4 py-3 shadow-soft">
              <p className="font-display text-lg font-bold text-ink">
                {interpolate(t.chat.greetingTitle, { shortName: shop.short_name })}
              </p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                {interpolate(t.chat.greetingBody, {
                  owner: shop.owner_name.split(" ")[0] ?? shop.owner_name,
                })}
              </p>
            </div>
          </div>

          <div className="border-t border-line/70 p-3">
            <form
              onSubmit={ask}
              role="search"
              className="flex items-center gap-1.5 rounded-2xl border border-line bg-paper p-1.5 pl-4 shadow-soft transition-colors focus-within:border-brand"
            >
              <label htmlFor="home-ask" className="sr-only">
                {t.hero.askLabel}
              </label>
              <input
                ref={inputRef}
                id="home-ask"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.hero.askPlaceholderShort}
                maxLength={300}
                autoComplete="off"
                className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-soft focus-visible:outline-none"
              />
              <button
                type="submit"
                aria-label={t.hero.askButton}
                className="bg-gradient-brand inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
