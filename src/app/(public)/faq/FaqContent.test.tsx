import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { FaqContent } from "./FaqContent";

vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat: vi.fn() }),
}));

describe("FaqContent", () => {
  it.each(["en", "hi", "mr"] as const)("names the owner in the closing box (%s)", (locale) => {
    render(
      <I18nProvider locale={locale} dictionary={getDictionary(locale)}>
        <ShopProvider settings={makeShopSettings({ owner_name: "Asha Owner" })}>
          <FaqContent faqs={[]} translated={false} />
        </ShopProvider>
      </I18nProvider>,
    );
    expect(document.body).not.toHaveTextContent("{owner}");
    expect(screen.getByText(/Asha/)).toBeInTheDocument();
  });
});
