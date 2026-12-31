import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { MoreAtTheShop } from "./MoreAtTheShop";

const openChat = vi.fn();
vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat }),
}));

const show = (tiles: Parameters<typeof MoreAtTheShop>[0]["tiles"]) =>
  render(
    <I18nProvider locale="en" dictionary={getDictionary("en")}>
      <MoreAtTheShop tiles={tiles} />
    </I18nProvider>,
  );

it("asks the assistant about the type that was clicked", () => {
  show([{ slug: "keyboards", label: "Keyboards", picture: "/samples/keyboards.webp" }]);
  fireEvent.click(screen.getByRole("button", { name: /Keyboards/ }));
  expect(openChat).toHaveBeenCalledWith(expect.stringContaining("Keyboards"), {
    surface: "inventory",
  });
});

it("shows nothing when every type is listed", () => {
  expect(show([]).container).toBeEmptyDOMElement();
});
