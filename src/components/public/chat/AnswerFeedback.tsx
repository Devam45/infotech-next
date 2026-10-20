"use client";

/**
 * 👍/👎 under an assistant answer. One vote per answer, changeable; the
 * choice is remembered locally so it survives a refresh, and sent to
 * /api/events (turn_feedback) keyed by the server-generated message id.
 */

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { sendFeedback } from "@/components/analytics/track";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "iss_chat_feedback";

type Vote = 1 | -1;

function readVotes(): Record<string, Vote> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, Vote>) : {};
  } catch {
    return {};
  }
}

function saveVote(messageId: string, vote: Vote): void {
  try {
    const votes = readVotes();
    votes[messageId] = vote;
    // Keep the most recent 200 votes; older ones don't need a UI state.
    const trimmed = Object.fromEntries(Object.entries(votes).slice(-200));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Private mode — the vote is still sent.
  }
}

export function AnswerFeedback({ messageId }: { messageId: string }) {
  const { t } = useI18n();
  const [vote, setVote] = useState<Vote | null>(() => readVotes()[messageId] ?? null);

  const choose = (value: Vote) => {
    if (vote === value) return;
    setVote(value);
    saveVote(messageId, value);
    sendFeedback(messageId, value);
  };

  const button = (value: Vote, label: string, Icon: typeof ThumbsUp) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-label={label}
      aria-pressed={vote === value}
      title={label}
      className={cn(
        "rounded-lg p-1.5 transition-colors",
        vote === value
          ? value === 1
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-rose-600 dark:text-rose-400"
          : "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200",
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" fill={vote === value ? "currentColor" : "none"} />
    </button>
  );

  return (
    <div className="flex items-center gap-0.5 pl-1" role="group" aria-label={t.chat.feedback.label}>
      {button(1, t.chat.feedback.helpful, ThumbsUp)}
      {button(-1, t.chat.feedback.notHelpful, ThumbsDown)}
      {vote !== null && (
        <span className="ml-1 text-[11px] text-slate-400" role="status">
          {t.chat.feedback.thanks}
        </span>
      )}
    </div>
  );
}
