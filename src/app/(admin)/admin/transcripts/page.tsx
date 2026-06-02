import Link from "next/link";
import { MessageSquare } from "lucide-react";

export default function TranscriptsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Transcripts</h1>
        <p className="text-sm text-gray-500">Chatbot conversation history.</p>
      </div>
      <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-gray-300" />
        <p className="mt-2 text-sm text-gray-600">
          Standalone transcripts browser isn&apos;t built yet.
        </p>
        <p className="mt-1 text-sm text-gray-500">
          To view a specific conversation, open the related lead or ticket in the{" "}
          <Link href="/admin/inbox" className="font-medium text-blue-600 hover:underline">
            Inbox
          </Link>{" "}
          and click its &ldquo;Transcript&rdquo; button.
        </p>
      </div>
    </div>
  );
}
