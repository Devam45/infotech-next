import { redirect } from "next/navigation";
import { container } from "@/infrastructure/container";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";
import { ADMIN_APP_METADATA } from "../admin-app";

export const dynamic = "force-dynamic";

export const metadata = ADMIN_APP_METADATA;

const BADGE_CAP = 100;

/** New leads + new repairs for the Inbox badge (0 if the count fails: the badge is a hint). */
async function newInboxCount(): Promise<number> {
  try {
    const [leads, tickets] = await Promise.all([
      container.leadRepository.search({ statuses: ["new"], limit: BADGE_CAP }),
      container.ticketRepository.search({ statuses: ["new"], limit: BADGE_CAP }),
    ]);
    return leads.length + tickets.length;
  } catch (err) {
    logger.warn("inbox badge count failed", {
      err: err instanceof Error ? err.message : String(err),
    });
    return 0;
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await checkOwner();
  // Password done, 6-digit code still owed: finish signing in.
  if (access.status === "mfa_required") redirect("/login/verify");
  // Anonymous or not on the owner allowlist: back to login.
  if (access.status !== "owner") redirect("/login");
  const { t, locale } = await getI18n();
  const badges = { inbox: await newInboxCount() };

  return (
    // The root layout only ships the public dictionary; admin screens get
    // the admin section here so it never reaches customers' browsers.
    <I18nProvider locale={locale} dictionary={{ admin: t.admin }}>
      <div className="admin-app flex min-h-screen bg-background">
        <AdminSidebar badges={badges} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader userEmail={access.user.email ?? ""} />
          <main id="main-content" className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
        <AdminBottomNav badges={badges} />
      </div>
    </I18nProvider>
  );
}
