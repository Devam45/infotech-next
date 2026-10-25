import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

function Page({ dirty }: { dirty: boolean }) {
  useUnsavedChangesWarning(dirty, "Leave?");
  return (
    <>
      <a href="/admin/inbox">inbox</a>
      <a href="#prices">jump</a>
      <a href="/admin" target="_blank">
        new tab
      </a>
    </>
  );
}

/** Whether the click went through (was not cancelled by the warning). */
function click(name: string): boolean {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  screen.getByText(name).dispatchEvent(event);
  return !event.defaultPrevented;
}

afterEach(() => vi.restoreAllMocks());

describe("useUnsavedChangesWarning", () => {
  it("asks before following a link away from a dirty form, and stays if cancelled", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<Page dirty />);
    expect(click("inbox")).toBe(false);
    expect(confirm).toHaveBeenCalledWith("Leave?");
    // Confirmed: the click reaches the link (stopped here so jsdom doesn't navigate).
    confirm.mockReturnValue(true);
    const reached = vi.fn((e: Event) => e.preventDefault());
    screen.getByText("inbox").addEventListener("click", reached);
    click("inbox");
    expect(reached).toHaveBeenCalledOnce();
  });

  it("ignores same-page and new-tab links, and clean forms", () => {
    const confirm = vi.spyOn(window, "confirm");
    const { rerender } = render(<Page dirty />);
    click("jump");
    click("new tab");
    rerender(<Page dirty={false} />);
    click("inbox");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks the browser to confirm a reload while dirty", () => {
    render(<Page dirty />);
    const event = new Event("beforeunload", { cancelable: true });
    fireEvent(window, event);
    expect(event.defaultPrevented).toBe(true);
  });
});
