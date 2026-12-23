import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { WhatsappDraftCard } from "./WhatsappDraftCard";

const renderCard = (draft: Parameters<typeof WhatsappDraftCard>[0]["draft"]) =>
  render(
    <I18nProvider locale="en" dictionary={getDictionary("en")}>
      <WhatsappDraftCard draft={draft} />
    </I18nProvider>,
  );

describe("WhatsappDraftCard", () => {
  it("opens WhatsApp with the message as the owner edited it", () => {
    renderCard({
      ready: true,
      customer_name: "Priya Sharma",
      phone: "+919876543210",
      message: "Hi Priya",
      checked: true,
    });
    expect(screen.queryByText(/couldn't confirm/)).toBeNull();
    const link = screen.getByRole("link", { name: /whatsapp/i });
    expect(link).toHaveAttribute("href", "https://wa.me/919876543210?text=Hi%20Priya");

    fireEvent.change(screen.getByLabelText("Message to Priya Sharma"), {
      target: { value: "Hi Priya, it's in stock & ready" },
    });
    expect(link).toHaveAttribute(
      "href",
      "https://wa.me/919876543210?text=Hi%20Priya%2C%20it's%20in%20stock%20%26%20ready",
    );
    expect(screen.getByText(/Nothing is sent until/)).toBeInTheDocument();
  });

  it("warns the owner when the facts in the draft could not be confirmed", () => {
    renderCard({ ready: true, customer_name: "P", phone: "+91", message: "Hi", checked: false });
    expect(screen.getByText(/couldn't confirm/)).toBeInTheDocument();
  });

  it("shows nothing when there was no such customer", () => {
    const { container } = renderCard({ ready: false });
    expect(container).toBeEmptyDOMElement();
  });
});
