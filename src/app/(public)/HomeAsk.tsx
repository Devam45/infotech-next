"use client";

/**
 * The assistant, on the page: the lit counter, who you are talking to, and a
 * box to ask in. Example questions fill the box for editing; nothing is sent
 * without the visitor.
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
    <section className="dark relative isolate overflow-hidden bg-stone text-ink">
      <div className="relative h-60 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[62%]">
        <Image
          src="/walk/counter.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 62vw, 100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-stone to-stone/0 lg:bg-gradient-to-r"
        />
      </div>
      <div className="relative mx-auto max-w-[84rem] px-4 pb-16 sm:px-6 lg:px-8 lg:py-28">
        <div className="lg:max-w-[36rem]">
          <h2 className="font-display text-[clamp(2rem,1.3rem+3vw,3.75rem)] leading-[1.04]">
            {t.hero.askLabel}
          </h2>
          <p className="mt-4 max-w-[48ch] text-lg text-ink/85">
            {interpolate(t.chat.greetingBody, {
              owner: shop.owner_name.split(" ")[0] ?? shop.owner_name,
            })}
          </p>
          <form
            onSubmit={ask}
            role="search"
            className="mt-7 flex items-center gap-2 rounded-2xl bg-paper p-2 shadow-[inset_0_0_0_1px_rgb(var(--input))] focus-within:shadow-[inset_0_0_0_2px_rgb(var(--c-lamp))]"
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
              className="h-14 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-ink-soft focus-visible:outline-none sm:px-4"
            />
            <button type="submit" className="btn btn-main min-h-14 shrink-0 px-4 sm:px-6">
              <Sparkles aria-hidden="true" />
              {t.hero.askButton}
            </button>
          </form>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={t.hero.useExample}>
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
                  className="min-h-11 rounded-full bg-sheet px-4 text-base transition-colors duration-150 [@media(hover:hover)]:hover:bg-lamp [@media(hover:hover)]:hover:text-coal"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-ink-soft">{t.hero.askHint}</p>
        </div>
      </div>
    </section>
  );
}
