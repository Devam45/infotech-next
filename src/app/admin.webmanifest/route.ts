/**
 * Web app manifest for the owner dashboard, so the owner can add it to the
 * phone's home screen and open it like an app (start: /admin; signed out,
 * that lands on /login). Linked only from the admin and login pages, so the
 * public site is never installed as the dashboard. Public on purpose: the
 * browser fetches it without cookies, and it holds no private data.
 */

import { getI18n } from "@/i18n/server";
import { getShopSettings } from "@/infrastructure/shop-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const { t } = await getI18n();
  // Settings unavailable: the app is still installable under the generic name.
  const shopName = await getShopSettings().then(
    (s) => s.short_name,
    () => null,
  );

  return Response.json(
    {
      id: "/admin",
      name: shopName ? `${shopName} — ${t.admin.title}` : t.admin.title,
      short_name: t.admin.title,
      start_url: "/admin",
      scope: "/",
      display: "standalone",
      background_color: "#0e0c14",
      theme_color: "#0e0c14",
      icons: [
        { src: "/admin-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/admin-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/admin-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
