import Link from "next/link";
import { container } from "@/infrastructure/container";
import { Button } from "@/components/ui/button";
import { AdminFaqList } from "./AdminFaqList";

interface PageProps {
  searchParams: { saved?: string };
}

export default async function FaqAdminPage({ searchParams }: PageProps) {
  const items = await container.faqRepository.findAll();
  const publishedCount = items.filter((i) => i.is_published).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">FAQ</h1>
          <p className="text-sm text-gray-500">
            {items.length} {items.length === 1 ? "entry" : "entries"} ({publishedCount} published).
            Edits go live on the public /faq page within seconds.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/faq/new">New FAQ entry</Link>
        </Button>
      </div>

      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          FAQ saved.
        </div>
      )}

      <AdminFaqList items={items} />
    </div>
  );
}
