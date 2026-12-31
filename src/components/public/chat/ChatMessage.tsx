"use client";

/**
 * Renders one chat message, including "generative UI" for tool calls:
 *   - search_inventory → product cards (photo, price range, stock): one
 *     across the whole width, more in a row to swipe
 *   - query_knowledge  → "from our guides" source chips; each opens to the
 *     passage the answer drew on, so the customer can check it
 *   - create_lead / create_ticket → confirmation slip with reference code
 *   - check_repair_status → the booking's status and when it last changed
 *   - ask_choices      → short questions with answers to tap
 *   - data-repair (from the server, no tool) → the machine opened at the fault
 * The visitor's words stand in a bubble; the answer is plain text on the page.
 * A quiet line says what the assistant is looking up, and what it looked up.
 * Every assistant answer is labelled as AI-generated.
 */

import Link from "next/link";
import { useState } from "react";
import { m } from "framer-motion";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  ClipboardCheck,
  Columns3,
  Copy,
  Images,
  ListChecks,
  MessageSquarePlus,
  Search,
  Sparkles,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import type { UIMessage } from "ai";
import type { RepairRef } from "@/ports/ILanguageDetector";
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
import { ProductPicture } from "@/components/public/ProductPicture";
import { samplePicture } from "@/lib/sample-pictures";
import { Markdown } from "./Markdown";
import { AnswerFeedback } from "./AnswerFeedback";
import { ChoicesCard, type Choice } from "./ChoicesCard";
import { CompareTable } from "./CompareTable";
import { MachineCard } from "./MachineCard";

type Part = UIMessage["parts"][number];
type ToolName =
  | "query_knowledge"
  | "search_inventory"
  | "ask_choices"
  | "create_lead"
  | "create_ticket"
  | "check_repair_status";

interface ToolPart {
  type: `tool-${ToolName}`;
  toolCallId: string;
  state: string;
  input?: unknown;
  output?: unknown;
}

const TOOL_ICONS: Record<ToolName, typeof Search> = {
  query_knowledge: BookOpen,
  search_inventory: Search,
  ask_choices: ListChecks,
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
  streaming = false,
  showFeedback = false,
  newest = false,
  question,
}: {
  message: UIMessage;
  onAsk: (text: string) => void;
  /** Still being written. */
  streaming?: boolean;
  /** Show 👍/👎 (finished assistant answers from this server only). */
  showFeedback?: boolean;
  /** The last message of the chat: its machine is live and its questions wait for answers. */
  newest?: boolean;
  /** The customer's message this one answers. */
  question?: UIMessage;
}) {
  const { t } = useI18n();
  if (message.role === "system") return null;
  const isUser = message.role === "user";
  const hasText = message.parts.some((p) => p.type === "text" && p.text.trim().length > 0);
  const asks = message.parts.some((p) => p.type === "tool-ask_choices");
  const showAiLabel = !isUser && (hasText || asks) && !isFallbackReply(message);
  const photo = photoOf(message);

  return (
    <m.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={cn("flex w-full flex-col gap-3", isUser ? "items-end" : "items-start")}
      data-testid={`chat-message-${message.role}`}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- the visitor's own photo, from this tab
        <img src={photo} alt={t.chat.photo.alt} className="max-h-56 max-w-[70%] rounded-2xl" />
      )}
      {message.parts.map((part, i) => {
        if (part.type === "data-repair") {
          return (
            <MachineCard
              key={i}
              repair={(part as { data?: Partial<RepairRef> }).data}
              live={newest}
              question={messageText(question)}
              withPhoto={question !== undefined && photoOf(question) !== null}
              onAsk={onAsk}
            />
          );
        }
        if (part.type === "text") {
          if (!part.text.trim()) return null;
          return (
            <div
              key={i}
              className={cn(
                "break-words text-[17px] leading-relaxed",
                isUser
                  ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-coal px-4 py-2.5 text-white dark:bg-haze"
                  : "w-full text-ink",
              )}
            >
              {isUser ? part.text : <Markdown text={part.text} />}
            </div>
          );
        }
        if (isToolPart(part)) {
          return (
            <ToolView
              key={part.toolCallId ?? i}
              part={part}
              onAsk={onAsk}
              newest={newest && !streaming}
            />
          );
        }
        return null;
      })}
      {showAiLabel && (
        <div className="-mt-1 flex w-full flex-wrap items-center">
          <span className="mr-auto inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-soft">
            <Sparkles className="h-4 w-4 text-warm" aria-hidden="true" />
            {t.chat.aiLabel}
          </span>
          {!streaming && hasText && <CopyAnswer text={messageText(message)} />}
          {showFeedback && <AnswerFeedback messageId={message.id} />}
        </div>
      )}
    </m.div>
  );
}

/** The small copy of the photo a message was written from; it never leaves this tab. */
export function photoOf(message: UIMessage): string | null {
  const photo = (message.metadata as { photo?: unknown } | undefined)?.photo;
  return typeof photo === "string" && photo.startsWith("data:image/") ? photo : null;
}

/** The words of a message, without its cards. */
export function messageText(message: UIMessage | undefined): string {
  return (message?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

function CopyAnswer({ text }: { text: string }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const label = done ? t.chat.copied : t.chat.copy;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() =>
        void navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            setTimeout(() => setDone(false), 1800);
          },
          () => {}, // not allowed to use the clipboard: nothing was copied, nothing is claimed
        )
      }
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-sheet hover:text-ink"
    >
      {done ? (
        <Check className="h-4 w-4 text-ok" aria-hidden="true" />
      ) : (
        <Copy className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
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

function ToolView({
  part,
  onAsk,
  newest,
}: {
  part: ToolPart;
  onAsk: (text: string) => void;
  newest: boolean;
}) {
  const name = part.type.slice(5) as ToolName;
  if (part.state !== "output-available")
    return <ToolActivity name={name} failed={part.state === "output-error"} />;

  switch (name) {
    case "search_inventory":
      return (
        <ProductResults
          result={part.output as SearchInventoryResult}
          compare={(part.input as { compare?: boolean } | undefined)?.compare === true}
          onAsk={onAsk}
        />
      );
    case "ask_choices":
      return (
        <ChoicesCard
          questions={(part.input as { questions?: Choice[] } | undefined)?.questions ?? []}
          live={newest}
          onAsk={onAsk}
        />
      );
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

/** One line of what the assistant looked up. */
const TRAIL = "flex items-center gap-2 text-[15px] text-ink-soft";

function ToolActivity({ name, failed }: { name: ToolName; failed: boolean }) {
  const { t } = useI18n();
  const shop = useShop();
  const Icon = TOOL_ICONS[name] ?? Search;
  if (failed) return null;
  return (
    <p className={TRAIL}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="shimmer-text">
        {interpolate(t.chat.tools[name], { owner: shop.owner_name.split(" ")[0] ?? "" })}
      </span>
    </p>
  );
}

function ProductResults({
  result,
  compare,
  onAsk,
}: {
  result: SearchInventoryResult;
  /** The customer asked for a comparison. */
  compare: boolean;
  onAsk: (text: string) => void;
}) {
  const { t, locale } = useI18n();
  const products = (result?.products ?? []).slice(0, 6);
  const one = products.length === 1;
  const [table, setTable] = useState(compare);
  const sideBySide = table && products.length > 1;
  const Switch = sideBySide ? Images : Columns3;

  return (
    <>
      <div className="flex w-full flex-wrap items-center justify-between gap-x-3">
        <p className={TRAIL}>
          <Check className="h-4 w-4 shrink-0 text-ok" aria-hidden="true" />
          {t.chat.tools.stockChecked}
        </p>
        {products.length > 1 && (
          <button
            type="button"
            onClick={() => setTable(!table)}
            className="link text-[15px] text-aqua"
          >
            <Switch className="h-5 w-5" aria-hidden="true" />
            {sideBySide ? t.chat.compare.hide : t.chat.compare.show}
          </button>
        )}
      </div>
      {sideBySide && <CompareTable products={products} />}
      {products.length > 0 && !sideBySide && (
        <div
          className={cn(
            "flex w-full gap-3",
            !one &&
              "-mx-5 w-[calc(100%+2.5rem)] snap-x scroll-px-5 overflow-x-auto px-5 pb-3 pt-px",
          )}
        >
          {products.map((p) => {
            const title = productTitle(p.brand, p.name);
            const sample = samplePicture(p.id, p.category);
            return (
              <article
                key={p.id}
                className={cn(
                  "surface flex overflow-hidden",
                  one ? "w-full" : "w-60 shrink-0 snap-start flex-col",
                )}
              >
                <div
                  className={cn(
                    "relative shrink-0 bg-mist",
                    one ? "min-h-52 w-[42%]" : p.imageUrl || sample ? "aspect-[4/3]" : "h-32",
                  )}
                >
                  <ProductPicture
                    photo={p.imageUrl}
                    sample={sample}
                    title={title}
                    brand={p.brand ?? p.name}
                    sizes="(min-width: 640px) 300px, 60vw"
                    plateClassName="p-3.5 [&>span:first-child]:text-2xl [&>span:last-child]:text-[13px]"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-4">
                  <h4 className="line-clamp-3 font-display text-lg leading-tight">{title}</h4>
                  <p className="tabular mt-1.5 font-bold">
                    {publicPriceLabel(p.priceMin, p.priceMax, locale, {
                      onRequest: t.common.priceOnRequest,
                      approx: t.common.approxPrice,
                    })}
                  </p>
                  <p className={cn("text-[15px]", p.inStock ? "text-ok" : "text-danger")}>
                    {p.inStock ? t.common.inStock : t.common.outOfStock}
                  </p>
                  <div className="mt-auto flex flex-col gap-2 pt-4">
                    <Link href={p.url} className="btn btn-main min-h-11 px-3 text-[15px]">
                      {t.chat.product.view}
                    </Link>
                    <button
                      type="button"
                      onClick={() => onAsk(interpolate(t.chat.askAboutProduct, { product: title }))}
                      className="btn btn-line min-h-11 px-3 text-[15px]"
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
      )}
    </>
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
    <div className="flex w-full flex-wrap items-center gap-2">
      <p className={TRAIL}>
        <Check className="h-4 w-4 shrink-0 text-ok" aria-hidden="true" />
        {t.chat.tools.sources}
      </p>
      {[...docs].slice(0, 3).map(([title, passage]) => (
        <details key={title} className="group rounded-lg bg-sheet text-[15px] open:w-full">
          <summary className="relative flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg px-3 font-medium after:absolute after:-inset-y-1 after:inset-x-0 [&::-webkit-details-marker]:hidden">
            {title}
            <ChevronDown
              className="h-4 w-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="max-h-56 overflow-y-auto px-3 pb-3 leading-relaxed text-ink-soft">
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
      <div
        role="alert"
        className="flex items-center gap-2 rounded-xl bg-sheet px-4 py-3 text-danger"
      >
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
    // The slip you keep: midnight, with the reference in lamp light.
    <m.div
      initial={{ y: 8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="dark w-full rounded-2xl bg-stone text-ink"
    >
      <div className="px-5 pb-4 pt-5">
        <p className="flex items-center gap-2 text-lg font-bold">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
          {title}
        </p>
        <p className="tabular mt-2 break-words font-display text-[1.75rem] leading-tight text-lamp">
          {interpolate(t.chat.capture.reference, { ref: result.reference })}
        </p>
      </div>
      <p className="mx-5 border-t border-dashed border-ink/30 pb-5 pt-4">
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
    <div className="surface w-full px-5 py-4">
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
