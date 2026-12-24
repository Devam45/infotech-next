import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ pathname: "/", track: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/components/analytics/track", () => ({ track: mocks.track }));

import { AnalyticsListener } from "./AnalyticsListener";

function openAt(pathname: string, referrer = "") {
  mocks.pathname = pathname;
  Object.defineProperty(document, "referrer", { value: referrer, configurable: true });
  return render(<AnalyticsListener />);
}

describe("page views", () => {
  beforeEach(() => mocks.track.mockClear());

  it("records the page, and the other site the visit came from", () => {
    openAt("/hi/repairs/laptop", "https://www.google.com/search?q=private+words");
    expect(mocks.track).toHaveBeenCalledExactlyOnceWith("page_viewed", {
      surface: "repairs",
      properties: { path: "/hi/repairs/laptop", source: "google.com" },
    });
  });

  it("records each further page once, without the source again", () => {
    const view = openAt("/", "https://www.google.com/");
    view.rerender(<AnalyticsListener />);
    mocks.pathname = "/faq";
    view.rerender(<AnalyticsListener />);
    expect(mocks.track.mock.calls.map(([, options]) => options.properties)).toEqual([
      { path: "/", source: "google.com" },
      { path: "/faq" },
    ]);
  });

  it("does not call this site a source", () => {
    openAt("/", `${window.location.origin}/faq`);
    expect(mocks.track.mock.calls[0]![1].properties).toEqual({ path: "/" });
  });

  it.each(["/admin/inbox", "/login"])("records nothing on %s", (path) => {
    openAt(path);
    expect(mocks.track).not.toHaveBeenCalled();
  });
});
