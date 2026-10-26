import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { ReviewsTabSwitcher, type ReviewsTab } from "./ReviewsTabSwitcher";
import { ReviewCard } from "./ReviewCard";
import { NewReviewDialog } from "./NewReviewDialog";

export const dynamic = "force-dynamic";

function parseTab(value: string | undefined): ReviewsTab {
  return value === "approved" || value === "all" ? value : "pending";
}

export default async function ReviewsPage(props: { searchParams: Promise<{ tab?: string }> }) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const r = t.admin.reviews;
  const tab = parseTab(searchParams.tab);
  const [pending, approved, all] = await Promise.all([
    container.reviewRepository.findPending(),
    container.reviewRepository.findAllApproved(),
    container.reviewRepository.findAll(),
  ]);
  const visible = tab === "pending" ? pending : tab === "approved" ? approved : all;
  const emptyText =
    tab === "pending" ? r.emptyPending : tab === "approved" ? r.emptyApproved : r.emptyAll;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{r.title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{r.subtitle}</p>
        </div>
        <NewReviewDialog />
      </div>
      <ReviewsTabSwitcher
        active={tab}
        pendingCount={pending.length}
        approvedCount={approved.length}
        totalCount={all.length}
      />
      {visible.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
}
