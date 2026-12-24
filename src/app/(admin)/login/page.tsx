import Image from "next/image";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { LanguageSwitcher } from "@/components/public/LanguageSwitcher";
import { ThemeToggle } from "@/components/public/ThemeToggle";
import { LoginForm } from "./LoginForm";
import { ADMIN_APP_METADATA } from "../admin-app";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return {
    ...ADMIN_APP_METADATA,
    title: t.admin.login.title,
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage() {
  const access = await checkOwner();
  if (access.status === "owner") redirect("/admin");
  if (access.status === "mfa_required") redirect("/login/verify");

  const [{ t, locale }, shop] = await Promise.all([getI18n(), getShopSettings()]);

  return (
    <I18nProvider locale={locale} dictionary={{ admin: t.admin }}>
      <main
        id="main-content"
        className="aurora relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-background p-4"
      >
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <div className="relative w-full max-w-sm rounded-2xl border border-line/70 bg-card p-8 shadow-lift">
          <Image
            src="/logo-iss.png"
            alt=""
            width={120}
            height={68}
            className="mx-auto h-12 w-auto rounded-lg dark:h-16 dark:bg-white dark:p-2"
            priority
          />
          <h1 className="mt-5 text-center font-display text-2xl font-bold">
            {t.admin.login.title}
          </h1>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            {interpolate(t.admin.login.subtitle, { shop: shop.short_name })}
          </p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </div>
      </main>
    </I18nProvider>
  );
}
