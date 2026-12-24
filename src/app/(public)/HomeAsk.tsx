"use client";

/**
 * The assistant, open on the page: the headline and example questions on
 * the left; on the right the chat window itself, as customers see it, with
 * its real greeting and the question box. Example questions fill the box
 * for editing; nothing is sent without the visitor.
 */

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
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
    <section className="field-mari px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
        <div>
          <h2 className="font-display text-[clamp(2.4rem,1.4rem+3.6vw,4.5rem)] text-[#6e1536]">
            {t.hero.askLabel}
          </h2>
          <p className="mt-4 max-w-md text-lg sm:text-xl">{t.hero.askHint}</p>
          <ul className="mt-7 flex flex-wrap gap-2" aria-label={t.hero.useExample}>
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
                  className="btn btn-line min-h-11 rounded-full px-4 text-base"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface overflow-hidden text-ink shadow-lift [--focus:rgb(var(--c-ink))]">
          <div className="field-maroon flex items-center gap-3 px-5 py-4">
            <span className="flex h-11 shrink-0 items-center rounded-md bg-white px-1.5">
              <Image src="/logo-iss.png" alt="" width={44} height={25} className="h-6 w-auto" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl">{t.chat.title}</p>
              <p className="truncate text-[15px] text-white/85">{t.chat.statusIdle}</p>
            </div>
          </div>

          <div className="px-5 py-7">
            <p className="font-display text-2xl">
              {interpolate(t.chat.greetingTitle, { shortName: shop.short_name })}
            </p>
            <p className="mt-2 max-w-[48ch]">
              {interpolate(t.chat.greetingBody, {
                owner: shop.owner_name.split(" ")[0] ?? shop.owner_name,
              })}
            </p>
          </div>

          <form onSubmit={ask} role="search" className="flex gap-2 p-3 pt-0">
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
              className="h-[3.25rem] min-w-0 flex-1 rounded-md bg-sheet px-4 text-base outline-none placeholder:text-ink-soft focus-visible:shadow-[inset_0_0_0_3px_rgb(var(--c-ink))] focus-visible:outline-none"
            />
            <button type="submit" className="btn btn-main shrink-0 px-4 sm:px-6">
              <Sparkles aria-hidden="true" />
              {t.hero.askButton}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
