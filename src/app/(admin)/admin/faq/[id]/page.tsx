import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { FaqForm } from "../FaqForm";

interface PageProps {
  params: { id: string };
}

export default async function EditFaqPage({ params }: PageProps) {
  const faq = await container.faqRepository.findById(params.id);
  if (!faq) notFound();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Edit FAQ entry</h1>
        <p className="text-sm text-gray-500">
          Changes go live on the public /faq page within seconds of saving.
        </p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <FaqForm initial={faq} />
      </div>
    </div>
  );
}
