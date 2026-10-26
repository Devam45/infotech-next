import Link from "next/link";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { Button } from "@/components/ui/button";
import { TranscriptList } from "./TranscriptList";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function TranscriptsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const page = Math.max(1, Number(searchParams.page) || 1);
  // Fetch one extra row to know whether an older page exists.
  const rows = await container.conversationRepository.findRecent(
    PAGE_SIZE + 1,
    (page - 1) * PAGE_SIZE,
  );
  const conversations = rows.slice(0, PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.transcripts.title}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.transcripts.subtitle}</p>
      </div>
      {conversations.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {t.admin.transcripts.empty}
        </div>
      ) : (
        <TranscriptList conversations={conversations} />
      )}
      <div className="flex justify-between">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/transcripts?page=${page - 1}`}>{t.common.previous}</Link>
          </Button>
        ) : (
          <span />
        )}
        {hasMore && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/transcripts?page=${page + 1}`}>{t.admin.transcripts.loadMore}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
