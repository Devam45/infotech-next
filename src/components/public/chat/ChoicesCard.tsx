"use client";

/** The assistant's short questions with answers to tap; all answers go back as one message. */

import { useState } from "react";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

export interface Choice {
  question: string;
  options: string[];
}

export function ChoicesCard({
  questions,
  live,
  onAsk,
}: {
  questions: Choice[];
  /** Still waiting for the answers. */
  live: boolean;
  onAsk: (text: string) => void;
}) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<string[]>([]);
  const at = answers.length;
  const now = questions[at];

  if (!live || !now)
    return <p className="text-ink-soft">{questions.map((q) => q.question).join(" ")}</p>;

  const answer = (option: string) => {
    const all = [...answers, option];
    setAnswers(all);
    if (all.length === questions.length)
      onAsk(questions.map((q, i) => `${q.question} ${all[i]}`).join("\n"));
  };

  return (
    <section aria-label={t.chat.choices.label} className="surface w-full p-4">
      <div className="flex min-h-11 items-center justify-between text-[15px] text-ink-soft">
        {at > 0 ? (
          <button
            type="button"
            onClick={() => setAnswers(answers.slice(0, -1))}
            className="link -ml-1 text-aqua"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            {t.common.back}
          </button>
        ) : (
          t.chat.choices.label
        )}
        <span className="tabular">
          {interpolate(t.walk.position, { n: at + 1, total: questions.length })}
        </span>
      </div>
      <div key={at} className="hang-in" aria-live="polite">
        <h3 className="t-item font-display">{now.question}</h3>
        <ul className="mt-3 grid gap-2">
          {[...now.options, t.chat.choices.unsure].map((option) => (
            <li key={option}>
              <button
                type="button"
                onClick={() => answer(option)}
                className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-mist px-4 py-2 text-left font-bold leading-snug transition-[background-color,transform] duration-150 active:scale-[0.98] [@media(hover:hover)]:hover:bg-haze"
              >
                {option}
                <ArrowRight className="h-5 w-5 shrink-0 text-aqua" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
