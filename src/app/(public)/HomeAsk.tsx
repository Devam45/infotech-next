"use client";

/**
 * The one live thing on the page: ask the assistant about the real stock.
 * A large spectrum headline and a pill field ringed by a slowly turning
 * spectrum glow; example questions fill the field for editing (nothing is
 * sent without the visitor).
 */

import { useRef, useState, type FormEvent } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";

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
    <section className="px-4 py-28 text-center sm:px-6 lg:py-36">
      <div className="mx-auto max-w-3xl">
        <Sparkles className="rise mx-auto h-10 w-10 text-iris" aria-hidden="true" />
        <h2 className="rise mt-5 font-display text-[clamp(2.5rem,1.4rem+4vw,4.75rem)] font-extrabold">
          <span className="text-gradient">{t.hero.askLabel}</span>
        </h2>
        <p className="rise mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
          {t.hero.askHint}
        </p>

        <form onSubmit={ask} role="search" className="rise mx-auto mt-12 max-w-2xl">
          <div className="ring-spectrum rounded-full">
            <div className="flex items-center gap-2 rounded-full bg-paper p-2 pl-6">
              <label htmlFor="home-ask" className="sr-only">
                {t.hero.askLabel}
              </label>
              <input
                ref={inputRef}
                id="home-ask"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.hero.askPlaceholder}
                maxLength={300}
                autoComplete="off"
                className="h-12 min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-soft focus-visible:outline-none"
              />
              <button
                type="submit"
                aria-label={t.hero.askButton}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        <ul
          className="rise mt-8 flex flex-wrap justify-center gap-2"
          aria-label={t.hero.useExample}
        >
          {t.hero.examples.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => {
                  setQuestion(example);
                  inputRef.current?.focus();
                }}
                data-track="suggestion_clicked"
                className="inline-flex min-h-11 items-center rounded-full bg-sheet px-4 text-[15px] text-ink transition-colors hover:bg-ink hover:text-paper"
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
