"use client";

/**
 * Renders one chat message, including "generative UI" for tool calls:
 *   - search_inventory → swipeable product cards (photo, price range, stock)
 *   - query_knowledge  → "from our guides" source chips; each opens to the
 *     passage the answer drew on, so the customer can check it
 *   - create_lead / create_ticket → confirmation card with reference code
 *   - check_repair_status → the booking's status and when it last changed
 * While a tool runs, a status pill shows what the assistant is doing.
 * Every assistant answer is labelled as AI-generated.
 */

import Image from "next/image";
import Link from "next/link";
import { m } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  ClipboardCheck,
  Loader2,
  MessageSquarePlus,
  Package,
  Search,
  Sparkles,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import type { UIMessage } from "ai";
import type {
  CheckRepairStatusResult,
  CreateLeadResult,
  CreateTicketResult,
  QueryKnowledgeResult,
  SearchInventoryResult,
} from "@/core/agent/ToolDispatcher";
import { useI18n } from "@/i18n/client";
import { formatCalendarDate, interpolate, publicPriceLabel } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { cn } from "@/lib/utils";
import { productTitle } from "@/lib/product-title";
import { Markdown } from "./Markdown";
import { AnswerFeedback } from "./AnswerFeedback";

type Part = UIMessage["parts"][number];
type ToolName =
  | "query_knowledge"
  | "search_inventory"
  | "create_lead"
  | "create_ticket"
  | "check_repair_status";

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
  check_repair_status: ClipboardCheck,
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
  const { t } = useI18n();
  if (message.role === "system") return null;
  const isUser = message.role === "user";
  const hasText = message.parts.some((p) => p.type === "text" && p.text.trim().length > 0);
  const showAiLabel = !isUser && hasText && !isFallbackReply(message);

  return (
    <m.div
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
                "max-w-[88%] break-words px-4 py-3 text-[15px] leading-relaxed",
                isUser
                  ? "bg-gradient-brand whitespace-pre-wrap rounded-2xl rounded-br-md text-white shadow-soft"
                  : "rounded-2xl rounded-bl-md border border-line/60 bg-paper text-ink shadow-soft",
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
      {showAiLabel && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 pl-1 text-[13px] text-ink-soft">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t.chat.aiLabel}
          </span>
          {showFeedback && <AnswerFeedback messageId={message.id} />}
        </div>
      )}
    </m.div>
  );
}

/** A fixed "please WhatsApp us" reply (assistant paused or down); no AI wrote it. */
export function isFallbackReply(message: UIMessage): boolean {
  return (message.metadata as { fallback?: unknown } | undefined)?.fallback === true;
}

/**
 * Feedback is only meaningful for finished AI answers that carry the
 * server-generated id (restored history, local placeholders and fallback
 * replies don't).
 */
export function canRateMessage(message: UIMessage, streaming: boolean): boolean {
  return (
    message.role === "assistant" &&
    !streaming &&
    !isFallbackReply(message) &&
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
    case "check_repair_status":
      return <RepairStatusCard result={part.output as CheckRepairStatusResult} />;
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
    <div className="inline-flex min-h-9 items-center gap-2 rounded-full bg-paper px-3 text-[13px] font-medium text-ink-soft shadow-soft">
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
            className="flex w-48 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line/60 bg-paper shadow-soft"
          >
            <div className="relative aspect-[4/3] bg-sheet">
              {p.imageUrl ? (
                <Image src={p.imageUrl} alt={title} fill sizes="176px" className="object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-ink-soft">
                  <Package className="h-8 w-8" aria-hidden="true" />
                  <span className="text-[13px]">{t.chat.product.noImage}</span>
                </div>
              )}
              <span
                className={cn(
                  "absolute left-0 top-2 px-2 py-0.5 text-[13px] font-semibold",
                  p.inStock ? "bg-paper text-ok" : "bg-paper text-danger",
                )}
              >
                {p.inStock ? t.common.inStock : t.common.outOfStock}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-3">
              {p.brand && (
                <p className="text-[13px] font-semibold text-ink-soft">
                  {p.brand}
                </p>
              )}
              <h4 className="line-clamp-2 font-display text-base font-bold leading-tight text-ink">
                {p.name}
              </h4>
              <p className="tabular mt-1 font-display text-[17px] font-bold text-ink">
                {publicPriceLabel(p.priceMin, p.priceMax, locale, {
                  onRequest: t.common.priceOnRequest,
                  approx: t.common.approxPrice,
                })}
              </p>
              <div className="mt-auto flex gap-1.5 pt-2">
                <Link
                  href={p.url}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-ink px-2 text-sm font-semibold text-paper transition-colors hover:bg-ink/85"
                >
                  {t.chat.product.view}
                </Link>
                <button
                  type="button"
                  onClick={() => onAsk(interpolate(t.chat.askAboutProduct, { product: title }))}
                  className="inline-flex h-11 items-center rounded-xl bg-brand/10 px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-ink"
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
  // Best-matching passage per guide (chunks arrive ranked).
  const docs = new Map<string, string>();
  for (const c of result?.chunks ?? []) {
    if (c.docTitle && !docs.has(c.docTitle)) docs.set(c.docTitle, c.content);
  }
  if (docs.size === 0) return null;
  return (
    <div className="flex max-w-[88%] flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-soft">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        {t.chat.tools.sources}
      </span>
      {[...docs].slice(0, 3).map(([title, passage]) => (
        <details key={title} className="group rounded-2xl bg-paper text-[13px] text-ink-soft open:w-full">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-full px-3 hover:text-ink [&::-webkit-details-marker]:hidden">
            {title}
            <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="max-h-48 overflow-y-auto px-3 pb-3 leading-relaxed">
            <Markdown text={passage} />
          </div>
        </details>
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
      <div role="alert" className="flex max-w-[88%] items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-[15px] text-danger">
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
    // The confirmation card: a gradient edge and the reference set large
    // (tabular figures, not a code face).
    <m.div
      initial={{ y: 8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="w-full max-w-[88%] overflow-hidden rounded-2xl border border-line/60 bg-paper shadow-soft"
    >
      <div aria-hidden="true" className="bg-gradient-brand h-1.5" />
      <div className="px-5 pb-4 pt-4">
        <p className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
          {title}
        </p>
        <p className="tabular mt-2 font-display text-[1.75rem] font-extrabold leading-none text-ink">
          {interpolate(t.chat.capture.reference, { ref: result.reference })}
        </p>
      </div>
      <p className="mx-3 border-t border-dashed border-line px-2 pb-4 pt-3 text-[15px] text-ink-soft">
        {t.chat.capture.followUp}
        {kind === "ticket" && ` ${t.chat.capture.statusHint}`}
      </p>
    </m.div>
  );
}

type RepairStatus = Extract<CheckRepairStatusResult, { found: true }>["status"];
const STATUS_ICONS: Record<RepairStatus, { Icon: typeof Search; tone: string }> = {
  new: { Icon: ClipboardCheck, tone: "text-brand" },
  in_progress: { Icon: Wrench, tone: "text-brand" },
  completed: { Icon: CheckCircle2, tone: "text-ok" },
  cancelled: { Icon: CircleSlash, tone: "text-ink-soft" },
};

/** A booking that wasn't found gets no card: the assistant's reply says what to check. */
function RepairStatusCard({ result }: { result: CheckRepairStatusResult }) {
  const { t, locale } = useI18n();
  if (!result?.found) return null;
  const { Icon, tone } = STATUS_ICONS[result.status];
  const updated = formatCalendarDate(result.updatedOn, locale, { day: "numeric", month: "short" });
  return (
    <div className="w-full max-w-[88%] rounded-2xl border border-line/60 bg-paper px-5 py-4 shadow-soft">
      <p className="tabular text-[13px] font-medium text-ink-soft">
        {interpolate(t.chat.capture.reference, { ref: result.reference })}
      </p>
      <p className="mt-1 flex items-center gap-2 font-display text-lg font-bold text-ink">
        <Icon className={cn("h-5 w-5 shrink-0", tone)} aria-hidden="true" />
        {t.chat.repairStatus[result.status]}
      </p>
      <p className="mt-1 text-[13px] text-ink-soft">
        {interpolate(t.chat.repairStatus.updated, { date: updated })}
      </p>
    </div>
  );
}
