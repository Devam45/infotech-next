import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { UndoProvider, useAnnounceChange } from "./UndoBar";
import type { UpdateState } from "./actions";

vi.mock("./actions", () => ({}));

function Trigger({ undo }: { undo: () => Promise<UpdateState> }) {
  const announce = useAnnounceChange();
  return (
    <button type="button" onClick={() => announce({ text: "Ravi: Won", undo })}>
      change
    </button>
  );
}

function renderBar(undo: () => Promise<UpdateState>) {
  render(
    <I18nProvider locale="en" dictionary={{ admin: getDictionary("en").admin }}>
      <UndoProvider>
        <Trigger undo={undo} />
      </UndoProvider>
    </I18nProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "change" }));
}

describe("UndoProvider", () => {
  it("shows the change and puts the old status back on Undo", async () => {
    const undo = vi.fn(async () => ({ error: null, message: "ok" }));
    renderBar(undo);
    expect(screen.getByRole("status")).toHaveTextContent("Ravi: Won");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Undo" })));
    expect(undo).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says when the undo did not go through", async () => {
    renderBar(async () => ({ error: "failed", message: null }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Undo" })));
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't undo");
  });
});
