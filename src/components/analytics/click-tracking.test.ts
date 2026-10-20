import { describe, expect, it } from "vitest";
import { classifyClick, isTrackedPath, pageSurface } from "./click-tracking";

function dom(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
}

const PRODUCT = "22bcdc85-83db-495a-a995-b22fbe390e19";

describe("classifyClick", () => {
  it("records WhatsApp links as escalations, with the marked surface", () => {
    const root = dom(
      `<div data-analytics-surface="chat"><a href="https://wa.me/919820261344?text=hi"><span id="t">WhatsApp</span></a></div>`,
    );
    expect(classifyClick(root.querySelector("#t")!, "/")).toEqual({
      name: "escalation_clicked",
      surface: "chat",
      properties: { channel: "whatsapp" },
    });
  });

  it("records tel: links as call escalations, surface from the page", () => {
    const root = dom(`<a id="t" href="tel:+919820261344">Call</a>`);
    expect(classifyClick(root.querySelector("#t")!, `/inventory/${PRODUCT}`)).toEqual({
      name: "escalation_clicked",
      surface: "product",
      properties: { channel: "call" },
    });
  });

  it("records product links opened from the chat only", () => {
    const inChat = dom(
      `<div data-analytics-surface="chat"><a id="t" href="/inventory/${PRODUCT}">View</a></div>`,
    );
    expect(classifyClick(inChat.querySelector("#t")!, "/faq")).toEqual({
      name: "product_opened_from_chat",
      surface: "chat",
      properties: { product_id: PRODUCT },
    });
    const onPage = dom(`<a id="t" href="/inventory/${PRODUCT}">View</a>`);
    expect(classifyClick(onPage.querySelector("#t")!, "/inventory")).toBeNull();
  });

  it("records known data-track events and ignores unknown ones", () => {
    const root = dom(
      `<div data-analytics-surface="chat"><button data-track="suggestion_clicked"><b id="a">chip</b></button><button id="b" data-track="page_view">x</button></div>`,
    );
    expect(classifyClick(root.querySelector("#a")!, "/")).toEqual({
      name: "suggestion_clicked",
      surface: "chat",
    });
    expect(classifyClick(root.querySelector("#b")!, "/")).toBeNull();
  });

  it("falls back to the page surface for unknown region names", () => {
    const root = dom(`<div data-analytics-surface="sidebar"><a id="t" href="tel:1">x</a></div>`);
    expect(classifyClick(root.querySelector("#t")!, "/contact")?.surface).toBe("contact");
  });

  it("ignores ordinary links and the admin area", () => {
    const root = dom(`<a id="a" href="/about">About</a><a id="b" href="tel:1">x</a>`);
    expect(classifyClick(root.querySelector("#a")!, "/")).toBeNull();
    expect(classifyClick(root.querySelector("#b")!, "/admin/inbox")).toBeNull();
    expect(classifyClick(root.querySelector("#b")!, "/login")).toBeNull();
  });
});

describe("pageSurface / isTrackedPath", () => {
  it.each([
    ["/", "home"],
    ["/inventory", "inventory"],
    [`/inventory/${PRODUCT}`, "product"],
    ["/contact", "contact"],
    ["/faq", "faq"],
    ["/about", "about"],
    ["/gallery", "gallery"],
    ["/privacy", "other"],
  ])("%s → %s", (path, surface) => {
    expect(pageSurface(path)).toBe(surface);
  });

  it("excludes only admin and login", () => {
    expect(isTrackedPath("/administrator-guide")).toBe(true);
    expect(isTrackedPath("/admin")).toBe(false);
  });
});
