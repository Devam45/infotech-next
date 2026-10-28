import type { Metadata } from "next";

/**
 * Makes the dashboard installable from the admin and login pages ("Add to
 * Home screen"); see src/app/admin.webmanifest. `icons` replaces the root
 * layout's set, so the favicon is repeated here.
 */
export const ADMIN_APP_METADATA: Metadata = {
  manifest: "/admin.webmanifest",
  icons: { icon: "/favicon.ico", apple: "/admin-icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default" },
};
