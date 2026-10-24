"use client";

/**
 * The counter laptop: the one live thing on the page. The headline and the
 * example questions sit on the wall to the left; on the right a demo
 * laptop stands on the shop counter, its screen the assistant's question
 * box — ask about the real stock in English, हिन्दी or मराठी. Example
 * questions fill the box for editing; nothing is sent without the visitor.
 */

import { useRef, useState, type FormEvent } from "react";
import { ArrowUp } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { DemoLaptop } from "@/components/public/table/DemoLaptop";
import { OnCounter } from "@/components/public/table/Fixtures";

export function HomeAsk() {
  const { t } = useI18n();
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
    <section className="wall-mint overflow-hidden px-4 pb-36 pt-24 sm:px-6 lg:px-8 lg:pb-60 lg:pt-32">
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

        <OnCounter className="rise [perspective:1800px]">
          <DemoLaptop hue="violet" awake>
            <form
              onSubmit={ask}
              role="search"
              className="my-auto flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 shadow-lift"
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
                className="h-11 min-w-0 flex-1 bg-transparent text-[clamp(0.85rem,1.4vw,1.05rem)] text-[#16131f] outline-none placeholder:text-[#4e4860] focus-visible:outline-none"
              />
              <button
                type="submit"
                aria-label={t.hero.askButton}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#16131f] text-white transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </DemoLaptop>
        </OnCounter>
      </div>
    </section>
  );
}
