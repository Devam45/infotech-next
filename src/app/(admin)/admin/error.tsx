"use client";

/**
 * Admin error boundary: keeps the admin menu around the message, in the
 * owner's words (not the customer page's "WhatsApp us"). Mostly hit when
 * Supabase is briefly unreachable; the digest matches the server log line.
 */

import { useEffect } from "react";
import Link from "next/link";
import { LayoutDashboard, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();
  const e = t.admin.errorPage;

  useEffect(() => {
    console.error("[AdminError]", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
      <TriangleAlert className="h-10 w-10 text-danger" aria-hidden="true" />
      <h1 className="mt-4 font-display text-2xl font-bold">{e.title}</h1>
      <p className="mt-2 text-muted-foreground">{e.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={reset}>
          <RefreshCw className="mr-1 h-4 w-4" aria-hidden="true" />
          {e.retry}
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin">
            <LayoutDashboard className="mr-1 h-4 w-4" aria-hidden="true" />
            {e.dashboard}
          </Link>
        </Button>
      </div>
      {error.digest && (
        <p className="mt-6 text-[13px] text-muted-foreground">
          {interpolate(e.ref, { ref: error.digest })}
        </p>
      )}
    </div>
  );
}
