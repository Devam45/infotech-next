import Image from "next/image";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { signOutAction } from "@/app/(admin)/(auth-actions)/actions";
import { VerifyForm } from "./VerifyForm";
import { ADMIN_APP_METADATA } from "../../admin-app";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return {
    ...ADMIN_APP_METADATA,
    title: t.admin.login.verify.title,
    robots: { index: false, follow: false },
  };
}

export default async function VerifyPage() {
  const access = await checkOwner();
  if (access.status === "owner") redirect("/admin");
  if (access.status !== "mfa_required") redirect("/login");

  const [{ t, locale }, shop] = await Promise.all([getI18n(), getShopSettings()]);
  const v = t.admin.login.verify;

  return (
    <I18nProvider locale={locale} dictionary={{ admin: t.admin }}>
      <main
        id="main-content"
        className="aurora relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-background p-4"
      >
        <div className="relative w-full max-w-sm rounded-2xl border border-line/70 bg-card p-8 shadow-lift">
          <Image
            src="/logo-iss.png"
            alt=""
            width={120}
            height={68}
            className="mx-auto h-12 w-auto rounded-lg dark:h-16 dark:bg-white dark:p-2"
            priority
          />
          <h1 className="mt-5 text-center font-display text-2xl font-bold">{v.title}</h1>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            {interpolate(v.subtitle, { shop: shop.short_name })}
          </p>
          <div className="mt-6">
            <VerifyForm />
          </div>
          <form action={signOutAction} className="mt-4 text-center">
            <button
              type="submit"
              className="min-h-11 text-sm font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              {v.otherAccount}
            </button>
          </form>
          <p className="mt-2 text-center text-[13px] text-muted-foreground">{v.lostDevice}</p>
        </div>
      </main>
    </I18nProvider>
  );
}
