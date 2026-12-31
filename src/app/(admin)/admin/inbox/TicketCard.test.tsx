import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { en } from "@/i18n/dictionaries/en";
import { ShopProvider } from "@/components/providers/ShopProvider";
import type { ShopSettings, Ticket } from "@/ports/types";

vi.mock("./actions", () => ({ updateTicketAction: vi.fn() }));
vi.mock("./reply-actions", () => ({ draftReplyAction: vi.fn() }));

import { TicketCard } from "./TicketCard";
import { UndoProvider } from "./UndoBar";

const REVIEW_URL = "https://g.page/r/example/review";
const ticket = {
  id: "t1",
  customer_name: "Asha",
  customer_phone: "+919000000001",
  device_type: "laptop",
  urgency: "low",
  status: "completed",
  problem_description: "Screen",
  created_at: "2026-12-01T10:00:00Z",
} as Ticket;

function show(over: Partial<Ticket>, reviewUrl?: string) {
  render(
    <I18nProvider locale="en" dictionary={en}>
      <ShopProvider settings={{ shop_name: "Test Shop" } as ShopSettings}>
        <UndoProvider>
          <TicketCard ticket={{ ...ticket, ...over }} conversation={null} reviewUrl={reviewUrl} />
        </UndoProvider>
      </ShopProvider>
    </I18nProvider>,
  );
  return screen.queryByRole("link", { name: en.admin.inbox.askReview });
}

describe("review request", () => {
  it("opens WhatsApp with the message and the shop's review link, for the owner to send", () => {
    const url = new URL(show({}, REVIEW_URL)!.getAttribute("href")!);
    expect(url.host + url.pathname).toBe("wa.me/919000000001");
    const text = url.searchParams.get("text")!;
    for (const part of ["Asha", "Test Shop", REVIEW_URL]) expect(text).toContain(part);
  });

  it("is offered only for a finished repair", () => {
    expect(show({ status: "in_progress" }, REVIEW_URL)).toBeNull();
  });

  it("is hidden until the shop's review link is set", () => {
    expect(show({}, undefined)).toBeNull();
  });
});
