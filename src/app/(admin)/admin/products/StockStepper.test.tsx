import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { StockStepper } from "./StockStepper";

const setQuantityAction = vi.hoisted(() => vi.fn());
vi.mock("./actions", () => ({ setQuantityAction }));

function renderStepper(quantity = 3) {
  return render(
    <I18nProvider locale="en" dictionary={{ admin: getDictionary("en").admin }}>
      <StockStepper id="p1" name="Dell Inspiron" quantity={quantity} />
    </I18nProvider>,
  );
}

const more = () => fireEvent.click(screen.getByRole("button", { name: "One more in stock" }));
const less = () => fireEvent.click(screen.getByRole("button", { name: "One less in stock" }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  setQuantityAction.mockReset();
});

describe("StockStepper", () => {
  it("saves the final count once, after the last tap", async () => {
    setQuantityAction.mockResolvedValue({ ok: true });
    renderStepper(3);
    more();
    more();
    less();
    more();
    expect(screen.getByRole("status")).toHaveTextContent("5");
    expect(setQuantityAction).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(800));
    expect(setQuantityAction).toHaveBeenCalledTimes(1);
    expect(setQuantityAction).toHaveBeenCalledWith("p1", 5);
  });

  it("never goes below zero and does not save an unchanged count", async () => {
    renderStepper(0);
    expect(screen.getByRole("button", { name: "One less in stock" })).toBeDisabled();
    more();
    less();
    await act(() => vi.advanceTimersByTimeAsync(800));
    expect(setQuantityAction).not.toHaveBeenCalled();
  });

  it("puts the saved count back and says so when saving fails", async () => {
    setQuantityAction.mockResolvedValue({ ok: false });
    renderStepper(3);
    more();
    await act(() => vi.advanceTimersByTimeAsync(800));
    expect(screen.getByRole("status")).toHaveTextContent("3");
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't save the stock count");
  });

  it("still sends a pending count when the list is left early", () => {
    setQuantityAction.mockResolvedValue({ ok: true });
    const { unmount } = renderStepper(3);
    more();
    unmount();
    expect(setQuantityAction).toHaveBeenCalledWith("p1", 4);
  });
});
