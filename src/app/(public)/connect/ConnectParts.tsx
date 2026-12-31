"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useI18n } from "@/i18n/client";

/** The address to paste into an AI app, with a button that copies it. */
export function ConnectAddress({ address }: { address: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-8 max-w-2xl">
      <label htmlFor="connect-address" className="font-bold">
        {t.connect.address}
      </label>
      <div className="mt-2 flex flex-col gap-2 rounded-xl border border-line bg-paper p-1.5 shadow-soft focus-within:border-brand sm:flex-row sm:items-center">
        <input
          id="connect-address"
          readOnly
          value={address}
          onFocus={(e) => e.target.select()}
          className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[17px] text-ink outline-none focus-visible:outline-none"
        />
        <button
          type="button"
          className="btn btn-main shrink-0"
          onClick={() =>
            void navigator.clipboard?.writeText(address).then(
              () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              },
              () => {}, // not allowed to use the clipboard: the address can still be selected
            )
          }
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{copied ? t.connect.copied : t.connect.copy}</span>
        </button>
      </div>
    </div>
  );
}

/** Example questions; tapped, the site's own assistant answers them here. */
export function ConnectQuestions() {
  const { t } = useI18n();
  const { openChat } = useChatController();
  return (
    <ul className="mt-6 border-t border-line">
      {t.connect.questions.map((question) => (
        <li key={question} className="border-b border-line">
          <button
            type="button"
            onClick={() => openChat(question)}
            data-track="suggestion_clicked"
            className="group flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left font-display text-lg sm:text-xl"
          >
            {question}
            <ArrowRight
              className="h-5 w-5 shrink-0 text-aqua transition-transform duration-150 [@media(hover:hover)]:group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
