import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { signOutAction } from "@/app/(admin)/(auth-actions)/actions";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/public/LanguageSwitcher";
import { ThemeToggle } from "@/components/public/ThemeToggle";
import { getI18n } from "@/i18n/server";

export function AdminHeader({ userEmail }: { userEmail: string }) {
  const { t } = getI18n();
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/80 px-4 backdrop-blur-md md:px-6">
      <p className="min-w-0 truncate text-sm">
        <span className="hidden text-muted-foreground sm:inline">{t.admin.signedInAs} </span>
        <span className="font-medium">{userEmail}</span>
      </p>
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link href="/" target="_blank">
            <ExternalLink className="mr-1 h-4 w-4" aria-hidden="true" />
            {t.admin.viewSite}
          </Link>
        </Button>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm" aria-label={t.admin.signOut}>
            <LogOut className="h-4 w-4 sm:mr-1" aria-hidden="true" />
            <span className="hidden sm:inline">{t.admin.signOut}</span>
          </Button>
        </form>
      </div>
    </header>
  );
}
