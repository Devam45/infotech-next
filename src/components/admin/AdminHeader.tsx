import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { signOutAction } from "@/app/(admin)/(auth-actions)/actions";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/public/LanguageSwitcher";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { ThemeToggle } from "@/components/public/ThemeToggle";
import { getI18n } from "@/i18n/server";

/**
 * Admin top bar: today's shop status first (what the owner needs at the
 * counter), then language, theme, the public site and sign-out. The
 * signed-in email is on the sign-out control, not the headline.
 */
export async function AdminHeader({ userEmail }: { userEmail: string }) {
  const { t } = await getI18n();
  return (
    <header className="glass sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-x-0 border-t-0 border-b-line/60 px-4 md:px-8">
      <OpenNowBadge className="bg-card" />
      <div className="flex items-center gap-1.5">
        <LanguageSwitcher className="hidden bg-card sm:inline-flex" />
        <ThemeToggle />
        <Button asChild variant="ghost" className="hidden sm:inline-flex">
          <Link href="/" target="_blank">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {t.admin.viewSite}
          </Link>
        </Button>
        <form action={signOutAction}>
          <Button
            type="submit"
            variant="ghost"
            aria-label={`${t.admin.signOut} (${userEmail})`}
            title={`${t.admin.signedInAs} ${userEmail}`}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.admin.signOut}</span>
          </Button>
        </form>
      </div>
    </header>
  );
}
