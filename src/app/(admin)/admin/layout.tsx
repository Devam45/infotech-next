import { redirect } from "next/navigation";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await checkOwner();
  // Anonymous or not on the owner allowlist: back to login.
  if (access.status !== "owner") redirect("/login");
  const { t, locale } = getI18n();

  return (
    // The root layout only ships the public dictionary; admin screens get
    // the admin section here so it never reaches customers' browsers.
    <I18nProvider locale={locale} dictionary={{ admin: t.admin }}>
      <div className="flex min-h-screen bg-background">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader userEmail={access.user.email ?? ""} />
          <main id="main-content" className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
        <AdminBottomNav />
      </div>
    </I18nProvider>
  );
}
