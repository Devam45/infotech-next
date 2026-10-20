"use client";

/**
 * Renders one chat message, including "generative UI" for tool calls:
 *   - search_inventory → swipeable product cards (photo, price range, stock)
 *   - query_knowledge  → "from our guides" source chips
 *   - create_lead / create_ticket → confirmation card with reference code
 * While a tool runs, a status pill shows what the assistant is doing.
 */

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Package,
  Search,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import type { UIMessage } from "ai";
import type {
  CreateLeadResult,
  CreateTicketResult,
  QueryKnowledgeResult,
  SearchInventoryResult,
} from "@/core/agent/ToolDispatcher";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { cn } from "@/lib/utils";
import { productTitle } from "@/lib/product-title";
import { Markdown } from "./Markdown";
import { AnswerFeedback } from "./AnswerFeedback";

type Part = UIMessage["parts"][number];
type ToolName = "query_knowledge" | "search_inventory" | "create_lead" | "create_ticket";

interface ToolPart {
  type: `tool-${ToolName}`;
  toolCallId: string;
  state: string;
  output?: unknown;
}

const TOOL_ICONS: Record<ToolName, typeof Search> = {
  query_knowledge: BookOpen,
  search_inventory: Search,
  create_lead: MessageSquarePlus,
  create_ticket: Wrench,
};

/**
 * Customer-visible tools. Internal ones (e.g. the multi-agent handoff) are
 * not rendered.
 */
function isToolPart(part: Part): part is Part & ToolPart {
  return part.type.startsWith("tool-") && part.type.slice(5) in TOOL_ICONS;
}

export function ChatMessage({
  message,
  onAsk,
  showFeedback = false,
}: {
  message: UIMessage;
  onAsk: (text: string) => void;
  /** Show 👍/👎 (finished assistant answers from this server only). */
  showFeedback?: boolean;
}) {
  if (message.role === "system") return null;
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={cn("flex w-full flex-col gap-2", isUser ? "items-end" : "items-start")}
      data-testid={`chat-message-${message.role}`}
    >
      {message.parts.map((part, i) => {
        if (part.type === "text") {
          if (!part.text.trim()) return null;
          return (
            <div
              key={i}
              className={cn(
                "max-w-[88%] break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                isUser
                  ? "whitespace-pre-wrap rounded-br-md bg-gradient-to-br from-brand to-brand-light text-white shadow-md shadow-brand/20"
                  : "rounded-bl-md border border-slate-200/80 bg-white text-slate-800 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100",
              )}
            >
              {isUser ? part.text : <Markdown text={part.text} />}
            </div>
          );
        }
        if (isToolPart(part)) {
          return <ToolView key={part.toolCallId ?? i} part={part} onAsk={onAsk} />;
        }
        return null;
      })}
      {showFeedback && !isUser && <AnswerFeedback messageId={message.id} />}
    </motion.div>
  );
}

/**
 * Feedback is only meaningful for finished answers that carry the
 * server-generated id (restored history and local placeholders don't).
 */
export function canRateMessage(message: UIMessage, streaming: boolean): boolean {
  return (
    message.role === "assistant" &&
    !streaming &&
    /^[A-Za-z0-9_-]{1,100}$/.test(message.id) &&
    !message.id.startsWith("restored-") &&
    message.parts.some((p) => p.type === "text" && p.text.trim().length > 0)
  );
}

function ToolView({ part, onAsk }: { part: ToolPart; onAsk: (text: string) => void }) {
  const name = part.type.slice(5) as ToolName;
  if (part.state !== "output-available") return <ToolActivity name={name} failed={part.state === "output-error"} />;

  switch (name) {
    case "search_inventory":
      return <ProductResults result={part.output as SearchInventoryResult} onAsk={onAsk} />;
    case "query_knowledge":
      return <KnowledgeSources result={part.output as QueryKnowledgeResult} />;
    case "create_lead":
      return <CaptureCard kind="lead" result={part.output as CreateLeadResult} />;
    case "create_ticket":
      return <CaptureCard kind="ticket" result={part.output as CreateTicketResult} />;
    default:
      return null;
  }
}

function ToolActivity({ name, failed }: { name: ToolName; failed: boolean }) {
  const { t } = useI18n();
  const shop = useShop();
  const Icon = TOOL_ICONS[name] ?? Search;
  if (failed) return null;
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-brand-accent/25 bg-brand-accent/5 px-3 py-1.5 text-xs font-medium text-brand-accent">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="shimmer-text">
        {interpolate(t.chat.tools[name], { owner: shop.owner_name.split(" ")[0] ?? "" })}
      </span>
      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
    </div>
  );
}

function ProductResults({
  result,
  onAsk,
}: {
  result: SearchInventoryResult;
  onAsk: (text: string) => void;
}) {
  const { t, locale } = useI18n();
  const products = result?.products ?? [];
  if (products.length === 0) return null;

  return (
    <div className="-mx-1 flex w-[calc(100%+0.5rem)] snap-x gap-3 overflow-x-auto px-1 pb-2">
      {products.slice(0, 6).map((p) => {
        const title = productTitle(p.brand, p.name);
        return (
          <article
            key={p.id}
            className="flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700/80 dark:bg-slate-800"
          >
            <div className="relative aspect-[4/3] bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800">
              {p.imageUrl ? (
                <Image src={p.imageUrl} alt={title} fill sizes="176px" className="object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                  <Package className="h-8 w-8" aria-hidden="true" />
                  <span className="text-[10px]">{t.chat.product.noImage}</span>
                </div>
              )}
              <span
                className={cn(
                  "absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  p.inStock
                    ? "bg-emerald-500/90 text-white"
                    : "bg-slate-900/70 text-white dark:bg-slate-100/80 dark:text-slate-900",
                )}
              >
                {p.inStock ? t.common.inStock : t.common.outOfStock}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-3">
              {p.brand && (
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {p.brand}
                </p>
              )}
              <h4 className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-white">
                {p.name}
              </h4>
              <p className="mt-1 text-xs font-bold text-brand dark:text-brand-light">
                {publicPriceLabel(p.priceMin, p.priceMax, locale, {
                  onRequest: t.common.priceOnRequest,
                  approx: t.common.approxPrice,
                })}
              </p>
              <div className="mt-auto flex gap-1.5 pt-2">
                <Link
                  href={p.url}
                  className="flex-1 rounded-lg bg-slate-900 px-2 py-1.5 text-center text-[11px] font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  {t.chat.product.view}
                </Link>
                <button
                  type="button"
                  onClick={() => onAsk(interpolate(t.chat.askAboutProduct, { product: title }))}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-brand-accent hover:text-brand-accent dark:border-slate-600 dark:text-slate-200"
                  aria-label={`${t.chat.product.ask}: ${title}`}
                >
                  {t.chat.product.ask}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function KnowledgeSources({ result }: { result: QueryKnowledgeResult }) {
  const { t } = useI18n();
  const titles = [...new Set((result?.chunks ?? []).map((c) => c.docTitle).filter(Boolean))];
  if (titles.length === 0) return null;
  return (
    <div className="flex max-w-[88%] flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <BookOpen className="h-3 w-3" aria-hidden="true" />
        {t.chat.tools.sources}
      </span>
      {titles.slice(0, 3).map((title) => (
        <span
          key={title}
          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-700/70 dark:text-slate-300"
        >
          {title}
        </span>
      ))}
    </div>
  );
}

function CaptureCard({
  kind,
  result,
}: {
  kind: "lead" | "ticket";
  result: CreateLeadResult | CreateTicketResult;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;

  if (!result?.success) {
    return (
      <div className="flex max-w-[88%] items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
        <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t.chat.capture.failed}
      </div>
    );
  }

  const title =
    kind === "lead"
      ? interpolate(t.chat.capture.leadTitle, { owner })
      : "kind" in result && result.kind === "installation"
        ? t.chat.capture.installTitle
        : t.chat.capture.ticketTitle;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="flex max-w-[88%] items-start gap-3 rounded-2xl border border-emerald-300/60 bg-gradient-to-br from-emerald-50 to-white px-4 py-3 shadow-sm dark:border-emerald-700/50 dark:from-emerald-950/50 dark:to-slate-900"
    >
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      <div className="text-xs">
        <p className="font-semibold text-emerald-900 dark:text-emerald-200">{title}</p>
        <p className="mt-0.5 font-mono text-emerald-800 dark:text-emerald-300">
          {interpolate(t.chat.capture.reference, { ref: result.reference })}
        </p>
        <p className="mt-1 text-emerald-800/80 dark:text-emerald-300/80">{t.chat.capture.followUp}</p>
      </div>
    </motion.div>
  );
}
