import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS, HoldButton } from "./HoldButton";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const onConfirm = vi.fn();
  render(<HoldButton onConfirm={onConfirm}>Clear chat</HoldButton>);
  return { onConfirm, button: screen.getByRole("button", { name: "Clear chat" }) };
}

describe("HoldButton", () => {
  it("does nothing on a short press", () => {
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(HOLD_MS - 50));
    fireEvent.pointerUp(button);
    act(() => vi.advanceTimersByTime(HOLD_MS));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms once after a full hold", () => {
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(HOLD_MS * 3));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("can be held from the keyboard, ignoring key repeat", () => {
    const { onConfirm, button } = setup();
    fireEvent.keyDown(button, { key: "Enter" });
    act(() => vi.advanceTimersByTime(HOLD_MS / 2));
    fireEvent.keyDown(button, { key: "Enter", repeat: true });
    act(() => vi.advanceTimersByTime(HOLD_MS / 2));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
