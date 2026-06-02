"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Conversation } from "@/ports/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The conversation to display, or null while loading / when missing. */
  conversation: Conversation | null;
  /** Customer name to show in the header. */
  customerName: string;
}

/**
 * Best-effort message shape — the chatbot in Phase 4 will lock the exact
 * schema, but the common conventions are {role, content}. We handle the
 * common cases here and gracefully fall back to JSON.stringify for anything
 * unrecognized so the owner always sees something useful.
 *
 * content is typed as unknown because real messages may be a string, an
 * array of parts (multimodal), or something else entirely. We inspect at
 * runtime in getText().
 */
interface MessageShape {
  role?: string;
  content?: unknown;
  timestamp?: string;
  [key: string]: unknown;
}

function isMessageShape(x: unknown): x is MessageShape {
  return typeof x === "object" && x !== null;
}

function getRole(m: MessageShape): "user" | "assistant" | "system" | "other" {
  const role = String(m.role ?? "").toLowerCase();
  if (role === "user" || role === "customer") return "user";
  if (role === "assistant" || role === "agent" || role === "bot") return "assistant";
  if (role === "system") return "system";
  return "other";
}

function getText(m: MessageShape): string {
  if (typeof m.content === "string") return m.content;
  // Array-of-parts shape (e.g. multimodal content).
  if (Array.isArray(m.content)) {
    return (m.content as unknown[])
      .map((p) => (typeof p === "string" ? p : ((p as { text?: string }).text ?? "")))
      .filter(Boolean)
      .join(" ");
  }
  return JSON.stringify(m);
}

/**
 * Style each bubble by speaker. User on the right (blue), agent on the left (gray).
 * System messages render small and centered.
 */
function bubbleClasses(role: ReturnType<typeof getRole>): {
  align: string;
  bubble: string;
  label: string;
} {
  if (role === "user") {
    return {
      align: "justify-end",
      bubble: "bg-blue-600 text-white",
      label: "text-blue-700",
    };
  }
  if (role === "system") {
    return {
      align: "justify-center",
      bubble: "bg-gray-100 text-gray-600 text-xs italic",
      label: "text-gray-500",
    };
  }
  // assistant + other
  return {
    align: "justify-start",
    bubble: "bg-gray-100 text-gray-900",
    label: "text-gray-700",
  };
}

export function TranscriptDialog({ open, onOpenChange, conversation, customerName }: Props) {
  // Hindi/Marathi share the Devanagari script — both get the same treatment.
  // The lang attribute helps screen readers + browser text-rendering hints.
  const lang = conversation?.language ?? "en";
  const useDevanagariSpacing = lang === "hi" || lang === "mr";

  const messages: MessageShape[] = Array.isArray(conversation?.messages)
    ? (conversation!.messages.filter(isMessageShape) as MessageShape[])
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-hidden bg-white p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle>Transcript — {customerName}</DialogTitle>
          <DialogDescription>
            {conversation
              ? `${messages.length} message${messages.length === 1 ? "" : "s"} · Language: ${lang.toUpperCase()}`
              : "Loading…"}
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable message area; header + footer stay anchored. */}
        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-6 py-4" lang={lang}>
          {!conversation ? (
            <p className="text-center text-sm text-gray-500">Loading transcript…</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-gray-500">No messages in this conversation.</p>
          ) : (
            messages.map((m, idx) => {
              const role = getRole(m);
              const cls = bubbleClasses(role);
              const text = getText(m);
              return (
                <div key={idx} className={`flex ${cls.align}`}>
                  <div className="flex max-w-[80%] flex-col gap-1">
                    {role !== "system" && (
                      <span className={`text-xs font-medium ${cls.label}`}>
                        {role === "user" ? customerName : role === "assistant" ? "Agent" : role}
                      </span>
                    )}
                    <div
                      className={`rounded-2xl px-3 py-2 text-sm ${cls.bubble} ${
                        useDevanagariSpacing ? "leading-relaxed" : ""
                      }`}
                      style={useDevanagariSpacing ? { lineHeight: "1.8" } : undefined}
                    >
                      {text}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t bg-gray-50 px-6 py-3 text-xs text-gray-500">
          AI agent transcripts are kept for owner review and quality control.
        </div>
      </DialogContent>
    </Dialog>
  );
}
