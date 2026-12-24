"use client";

/**
 * Home first viewport: the shop's sign on the wall — what it is and where,
 * live hours, WhatsApp, and the Ask field — and below it the demo table,
 * where each switched-on laptop is one part of the shop with its real
 * stock and price range on the tag.
 */

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronRight, MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { DemoTable, type TableStock, type TableUnit } from "@/components/public/table/DemoTable";
import { whatsappUrl } from "@/lib/shop";

export type HeroStock = Record<"laptops" | "cctv" | "printers", TableStock>;

export function HomeHero({ stock }: { stock: HeroStock }) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const items = t.services.items;
  const vars = {
    locality: shop.address_locality,
    year: shop.founded_year,
    brands: shop.brand_partners.join(", "),
  };

  // A category with nothing listed sends the visitor to the shop, not to an empty list.
  const shelf = (slug: keyof HeroStock) =>
    stock[slug].count > 0 ? `/inventory?category=${slug}` : "/contact";

  const units: TableUnit[] = [
    {
      key: "laptops",
      hue: "coral",
      href: shelf("laptops"),
      ...items.laptops,
      stock: stock.laptops,
      note: t.table.laptopNote,
    },
    { key: "repairs", hue: "violet", href: "/contact", ...items.repairs, note: t.table.repairNote },
    {
      key: "cctv",
      hue: "mint",
      href: shelf("cctv"),
      ...items.cctv,
      stock: stock.cctv,
      note: t.table.cctvNote,
    },
    {
      key: "printers",
      hue: "sunset",
      href: shelf("printers"),
      ...items.printers,
      stock: stock.printers,
      note: t.table.printerNote,
    },
  ];

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    openChat(q || undefined);
    setQuestion("");
  }

  const intro = (
    <div className="grid items-end gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
      <div className="enter">
        <h1 className="font-display text-[clamp(2.3rem,0.9rem+3.6vw,4.25rem)] font-extrabold leading-[0.98] text-ink">
          {interpolate(t.hero.title, vars)}
        </h1>
        <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-ink-soft">
          {interpolate(t.hero.subtitle, vars)}
        </p>
      </div>

      <div className="enter flex flex-col gap-3" style={{ ["--d" as string]: "120ms" }}>
        <label
          htmlFor="hero-ask"
          className="flex items-center gap-1.5 text-[15px] font-semibold text-ink"
        >
          <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
          {t.hero.askLabel}
        </label>
        <form
          onSubmit={ask}
          role="search"
          aria-label={t.hero.askLabel}
          className="-mt-1 flex gap-2"
        >
          <input
            ref={inputRef}
            id="hero-ask"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.hero.askPlaceholderShort}
            maxLength={300}
            autoComplete="off"
            className="h-14 min-w-0 flex-1 rounded-2xl border border-line bg-paper px-4 text-[15px] text-ink shadow-soft outline-none transition-colors placeholder:text-ink-soft focus-visible:border-brand focus-visible:outline-none sm:px-5 sm:text-[17px]"
          />
          <button
            type="submit"
            className="bg-gradient-brand inline-flex h-14 shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 text-[15px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 sm:px-5"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.hero.askButton}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.general)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-wa px-6 text-[17px] font-semibold text-white shadow-soft transition-transform duration-200 hover:-translate-y-0.5"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {t.fab.whatsappTooltip}
          </a>
          <Link
            href="/inventory"
            className="group inline-flex h-12 items-center gap-1 px-2 text-[17px] font-semibold text-ink hover:text-brand"
          >
            {t.hero.browse}
            <ChevronRight
              className="h-5 w-5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </div>
  );

  return <DemoTable units={units} intro={intro} stickers={shop.brand_partners} />;
}
