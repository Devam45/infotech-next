import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { UIMessage } from "ai";
import { I18nProvider } from "@/i18n/client";
import { getDictionary, publicDictionary } from "@/i18n/dictionaries";
import { AnswerFeedback } from "./AnswerFeedback";
import { canRateMessage } from "./ChatMessage";

const sendFeedback = vi.hoisted(() => vi.fn());
vi.mock("@/components/analytics/track", () => ({ sendFeedback }));

function renderFeedback(messageId = "msg-1") {
  return render(
    <I18nProvider locale="en" dictionary={publicDictionary(getDictionary("en"))}>
      <AnswerFeedback messageId={messageId} />
    </I18nProvider>,
  );
}

afterEach(() => {
  localStorage.clear();
  sendFeedback.mockClear();
});

describe("AnswerFeedback", () => {
  it("sends a vote once, marks it pressed and thanks the customer", () => {
    renderFeedback();
    const up = screen.getByRole("button", { name: "Helpful" });
    fireEvent.click(up);
    fireEvent.click(up);
    expect(sendFeedback).toHaveBeenCalledTimes(1);
    expect(sendFeedback).toHaveBeenCalledWith("msg-1", 1);
    expect(up).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Thanks for the feedback");
  });

  it("lets the customer change their vote and remembers it", () => {
    const { unmount } = renderFeedback();
    fireEvent.click(screen.getByRole("button", { name: "Helpful" }));
    fireEvent.click(screen.getByRole("button", { name: "Not helpful" }));
    expect(sendFeedback).toHaveBeenLastCalledWith("msg-1", -1);
    unmount();
    renderFeedback();
    expect(screen.getByRole("button", { name: "Not helpful" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("canRateMessage", () => {
  const msg = (over: Partial<UIMessage>): UIMessage =>
    ({
      id: "3f1c2d4e-5a6b",
      role: "assistant",
      parts: [{ type: "text", text: "Hi" }],
      ...over,
    }) as UIMessage;

  it("allows finished assistant answers with a server id", () => {
    expect(canRateMessage(msg({}), false)).toBe(true);
  });

  it("rejects fallback replies (no AI wrote them)", () => {
    expect(canRateMessage(msg({ metadata: { fallback: true } }), false)).toBe(false);
  });

  it("rejects streaming, customer, restored, id-less and text-less messages", () => {
    expect(canRateMessage(msg({}), true)).toBe(false);
    expect(canRateMessage(msg({ role: "user" }), false)).toBe(false);
    expect(canRateMessage(msg({ id: "restored-3" }), false)).toBe(false);
    expect(canRateMessage(msg({ id: "" }), false)).toBe(false);
    expect(canRateMessage(msg({ parts: [{ type: "text", text: "  " }] }), false)).toBe(false);
  });
});
