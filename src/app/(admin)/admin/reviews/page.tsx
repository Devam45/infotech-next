import { container } from "@/infrastructure/container";
import { ReviewsTabSwitcher, type ReviewsTab } from "./ReviewsTabSwitcher";
import { ReviewCard } from "./ReviewCard";
import { NewReviewDialog } from "./NewReviewDialog";

interface PageProps {
  searchParams: {
    tab?: string;
  };
}

function parseTab(value: string | undefined): ReviewsTab {
  if (value === "approved" || value === "all") return value;
  return "pending"; // default
}

export default async function ReviewsPage({ searchParams }: PageProps) {
  const tab = parseTab(searchParams.tab);

  // Fetch all three states in parallel so the tab badges always show counts.
  const [pending, approved, all] = await Promise.all([
    container.reviewRepository.findPending(),
    container.reviewRepository.findAllApproved(),
    container.reviewRepository.findAll(),
  ]);

  const visible = tab === "pending" ? pending : tab === "approved" ? approved : all;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Reviews</h1>
          <p className="text-sm text-gray-500">
            Customer reviews. Pending ones await moderation; approved ones are public; featured ones
            appear on the homepage.
          </p>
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
        <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          {tab === "pending"
            ? "No pending reviews. Customer reviews awaiting moderation will appear here."
            : tab === "approved"
              ? "No approved reviews yet. Approve a pending review to make it public."
              : "No reviews yet. Click Add review to add one manually."}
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
