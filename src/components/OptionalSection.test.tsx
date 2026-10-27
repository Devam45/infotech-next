import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OptionalSection } from "./OptionalSection";

function Broken(): never {
  throw new Error("supabase 502");
}

describe("OptionalSection", () => {
  it("hides only the failing section and keeps its neighbours", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <main>
        <p>hero</p>
        <OptionalSection name="reviews">
          <Broken />
        </OptionalSection>
        <OptionalSection name="featured">
          <p>featured</p>
        </OptionalSection>
      </main>,
    );
    expect(screen.getByText("hero")).toBeInTheDocument();
    expect(screen.getByText("featured")).toBeInTheDocument();
    expect(console.warn).toHaveBeenCalledWith(
      "[OptionalSection] reviews hidden after an error",
      expect.any(Error),
    );
  });
});
