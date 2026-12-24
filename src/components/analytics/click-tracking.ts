/**
 * Delegated click tracking: one document listener turns clicks into
 * analytics events, so new WhatsApp/phone links are tracked without
 * touching each component.
 *
 *   wa.me / api.whatsapp.com link  → escalation_clicked { channel: "whatsapp" }
 *   tel: link                      → escalation_clicked { channel: "call" }
 *   /inventory/<id> link in chat   → product_opened_from_chat { product_id }
 *   element with data-track="…"    → that event (if it is a known event)
 *
 * The surface is the nearest [data-analytics-surface] ancestor (chat, fab,
 * header, footer), otherwise derived from the page path.
 */

import {
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_SURFACES,
  type AnalyticsEventName,
  type AnalyticsSurface,
} from "@/core/domain/analytics-events";
import { splitLocalePath } from "@/i18n/config";

export interface ClickEvent {
  name: AnalyticsEventName;
  surface: AnalyticsSurface;
  properties?: Record<string, string>;
}

const PRIVATE_PATHS = ["/admin", "/login"];

export function isTrackedPath(pathname: string): boolean {
  return !PRIVATE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Surface for events that don't come from a marked region. */
export function pageSurface(pathname: string): AnalyticsSurface {
  const { path } = splitLocalePath(pathname);
  if (path === "/") return "home";
  if (path.startsWith("/inventory/")) return "product";
  if (path.startsWith("/inventory")) return "inventory";
  for (const s of ["repairs", "contact", "faq", "about", "gallery"] as const) {
    if (path.startsWith(`/${s}`)) return s;
  }
  return "other";
}

function isSurface(value: string | undefined): value is AnalyticsSurface {
  return (ANALYTICS_SURFACES as readonly string[]).includes(value ?? "");
}

function isEventName(value: string | undefined): value is AnalyticsEventName {
  return (ANALYTICS_EVENT_NAMES as readonly string[]).includes(value ?? "");
}

export function classifyClick(target: Element, pathname: string): ClickEvent | null {
  if (!isTrackedPath(pathname)) return null;

  const region = target.closest<HTMLElement>("[data-analytics-surface]")?.dataset.analyticsSurface;
  const surface = isSurface(region) ? region : pageSurface(pathname);

  const tagged = target.closest<HTMLElement>("[data-track]");
  if (tagged && isEventName(tagged.dataset.track)) {
    return { name: tagged.dataset.track, surface };
  }

  const link = target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return null;
  const href = link.getAttribute("href") ?? "";

  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) {
    return { name: "escalation_clicked", surface, properties: { channel: "whatsapp" } };
  }
  if (/^tel:/i.test(href)) {
    return { name: "escalation_clicked", surface, properties: { channel: "call" } };
  }
  const product = /^\/inventory\/([0-9a-f-]{36})(?:[/?#]|$)/i.exec(href);
  if (product && surface === "chat") {
    return {
      name: "product_opened_from_chat",
      surface,
      properties: { product_id: product[1]!.toLowerCase() },
    };
  }
  return null;
}
