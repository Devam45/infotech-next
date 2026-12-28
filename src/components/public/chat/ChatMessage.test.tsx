import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import type { UIMessage } from "ai";
import { I18nProvider } from "@/i18n/client";
import { getDictionary, publicDictionary } from "@/i18n/dictionaries";
import { ChatMessage } from "./ChatMessage";

function renderMessage(message: UIMessage) {
  return render(
    <I18nProvider locale="en" dictionary={publicDictionary(getDictionary("en"))}>
      <ChatMessage message={message} onAsk={() => {}} />
    </I18nProvider>,
  );
}

const chunk = (docTitle: string, content: string) => ({
  docTitle,
  docCategory: "buying",
  language: "en",
  content,
  similarity: 0.8,
});

describe("ChatMessage", () => {
  it("labels an assistant answer as AI-generated and opens each source to its passage", () => {
    renderMessage({
      id: "a1",
      role: "assistant",
      parts: [
        {
          type: "tool-query_knowledge",
          toolCallId: "c1",
          state: "output-available",
          input: { query: "ssd vs hdd", language: "en" },
          output: {
            chunks: [
              chunk("SSD buying guide", "An SSD boots in seconds."),
              chunk("SSD buying guide", "A weaker match from the same guide."),
              chunk("Laptop care", "Keep vents clear."),
            ],
          },
        },
        { type: "text", text: "Go for an SSD." },
      ],
    } as UIMessage);

    expect(screen.getByText("AI-generated answer")).toBeInTheDocument();
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(screen.getByText("An SSD boots in seconds.")).toBeInTheDocument();
    expect(screen.queryByText("A weaker match from the same guide.")).toBeNull();
  });

  const statusMessage = (output: unknown) =>
    ({
      id: "s1",
      role: "assistant",
      parts: [
        {
          type: "tool-check_repair_status",
          toolCallId: "c1",
          state: "output-available",
          input: { reference: "T-1A2B3C", customerPhone: "9812345678" },
          output,
        },
      ],
    }) as UIMessage;

  it("shows a found repair as a status card with its last update", () => {
    renderMessage(
      statusMessage({
        found: true,
        reference: "T-1A2B3C",
        kind: "repair",
        deviceType: "laptop",
        status: "in_progress",
        requestedOn: "2026-12-20",
        updatedOn: "2026-12-23",
      }),
    );
    expect(screen.getByText("Being worked on")).toBeInTheDocument();
    expect(screen.getByText("Reference T-1A2B3C")).toBeInTheDocument();
    expect(screen.getByText(/Last updated 23 Dec/)).toBeInTheDocument();
  });

  it("leaves a booking that wasn't found to the assistant's own words", () => {
    renderMessage(statusMessage({ found: false, reason: "no_match" }));
    expect(screen.getByTestId("chat-message-assistant")).toBeEmptyDOMElement();
  });

  it("says that it checked the stock, also when nothing was found", () => {
    renderMessage({
      id: "a2",
      role: "assistant",
      parts: [
        {
          type: "tool-search_inventory",
          toolCallId: "c2",
          state: "output-available",
          input: { query: "mac" },
          output: { products: [] },
        },
        { type: "text", text: "None right now." },
      ],
    } as unknown as UIMessage);
    expect(screen.getByText("Checked the shop's stock")).toBeInTheDocument();
  });

  it("does not label the customer's own message", () => {
    renderMessage({ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] });
    expect(screen.queryByText("AI-generated answer")).toBeNull();
  });

  it("does not label a fallback reply (assistant paused or down) as AI-generated", () => {
    renderMessage({
      id: "f1",
      role: "assistant",
      metadata: { fallback: true },
      parts: [{ type: "text", text: "Please WhatsApp us." }],
    });
    expect(screen.getByText("Please WhatsApp us.")).toBeInTheDocument();
    expect(screen.queryByText("AI-generated answer")).toBeNull();
  });
});
