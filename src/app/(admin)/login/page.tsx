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

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = getI18n();
  return { title: t.admin.login.title, robots: { index: false, follow: false } };
}

export default async function LoginPage() {
  const access = await checkOwner();
  if (access.status === "owner") redirect("/admin");

  const [{ t, locale }, shop] = await Promise.all([getI18n(), getShopSettings()]);

  return (
    <I18nProvider locale={locale} dictionary={{ admin: t.admin }}>
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-muted/40 p-4">
        <div
          aria-hidden="true"
          className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-brand-accent/20 blur-3xl"
        />
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <div className="relative w-full max-w-sm rounded-3xl border border-border bg-card p-8 shadow-xl">
          <Image
            src="/logo-iss.png"
            alt=""
            width={120}
            height={68}
            className="mx-auto h-12 w-auto"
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
