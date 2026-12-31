"use client";

/** Types of product the shop sells but has not listed online: a picture each, and one tap to ask. */

import Image from "next/image";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useChatController } from "@/components/public/chat/ChatProvider";

export interface CategoryTile {
  slug: string;
  label: string;
  picture: string;
}

export function MoreAtTheShop({ tiles }: { tiles: CategoryTile[] }) {
  const { t } = useI18n();
  const { openChat } = useChatController();
  if (tiles.length === 0) return null;

  return (
    <section className="mt-16 lg:mt-20">
      <h2 className="t-section font-display">{t.inventory.more.title}</h2>
      <p className="mt-4 max-w-[60ch] text-lg text-ink-soft">{t.inventory.more.body}</p>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
        {tiles.map(({ slug, label, picture }) => (
          <li key={slug}>
            <button
              type="button"
              onClick={() =>
                openChat(interpolate(t.inventory.empty.askAiPrompt, { query: label }), {
                  surface: "inventory",
                })
              }
              className="surface group flex h-full w-full flex-col overflow-hidden text-left"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-mist">
                <Image
                  src={picture}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 20vw, (min-width: 640px) 30vw, 50vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </span>
              <span className="flex flex-1 flex-col p-3.5 sm:p-4">
                <span className="font-display text-lg leading-tight">{label}</span>
                <span className="mt-auto flex items-center gap-1.5 pt-2 text-[15px] text-aqua">
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t.common.askAi}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
