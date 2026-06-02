import Link from "next/link";
import { Package, Inbox, Star, ArrowRight } from "lucide-react";
import { container } from "@/infrastructure/container";

export const dynamic = "force-dynamic";

interface StatCardProps {
  title: string;
  count: number;
  hint: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  highlightWhenAny?: boolean;
}

function StatCard({ title, count, hint, href, icon: Icon, highlightWhenAny }: StatCardProps) {
  const needsAttention = highlightWhenAny && count > 0;
  return (
    <Link
      href={href}
      className={`group relative block rounded-lg border bg-white p-6 shadow-sm transition-all hover:shadow-md ${
        needsAttention ? "border-amber-300 ring-1 ring-amber-100" : "border-gray-200"
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-gray-500" />
            <h3 className="text-sm font-medium text-gray-700">{title}</h3>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-gray-900">{count}</p>
          <p className="mt-1 text-xs text-gray-500">{hint}</p>
        </div>
        {needsAttention && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            Needs attention
          </span>
        )}
      </div>
      <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600 opacity-0 transition-opacity group-hover:opacity-100">
        View <ArrowRight className="h-3 w-3" />
      </div>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  // All three queries run in parallel — wall-clock cost is the slowest one,
  // not their sum.
  const [
    productCount,
    leadsNew,
    leadsContacted,
    leadsQualified,
    ticketsNew,
    ticketsInProgress,
    pendingReviews,
  ] = await Promise.all([
    container.productRepository.count({ is_active: true }),
    container.leadRepository.findByStatus("new"),
    container.leadRepository.findByStatus("contacted"),
    container.leadRepository.findByStatus("qualified"),
    container.ticketRepository.findByStatus("new"),
    container.ticketRepository.findByStatus("in_progress"),
    container.reviewRepository.findPending(),
  ]);

  const openInboxCount =
    leadsNew.length +
    leadsContacted.length +
    leadsQualified.length +
    ticketsNew.length +
    ticketsInProgress.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back. Quick overview of your shop.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Active products"
          count={productCount}
          hint={productCount === 1 ? "product in catalog" : "products in catalog"}
          href="/admin/products"
          icon={Package}
        />
        <StatCard
          title="Open inbox"
          count={openInboxCount}
          hint={
            openInboxCount === 1
              ? "lead or ticket awaiting action"
              : "leads and tickets awaiting action"
          }
          href="/admin/inbox"
          icon={Inbox}
          highlightWhenAny
        />
        <StatCard
          title="Pending reviews"
          count={pendingReviews.length}
          hint={
            pendingReviews.length === 1
              ? "review awaiting moderation"
              : "reviews awaiting moderation"
          }
          href="/admin/reviews"
          icon={Star}
          highlightWhenAny
        />
      </div>
    </div>
  );
}
