/** Questions on one board; each opens its answer under it. */

import { Plus } from "lucide-react";
import { Markdown } from "@/components/public/chat/Markdown";

export function FaqList({
  items,
}: {
  items: ReadonlyArray<{ id: string; question: string; answer: string }>;
}) {
  return (
    <div className="surface divide-y-2 divide-sheet px-5 sm:px-7">
      {items.map((item) => (
        <details key={item.id} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-bold leading-snug hover:text-aqua [&::-webkit-details-marker]:hidden">
            {item.question}
            <Plus
              className="h-6 w-6 shrink-0 text-aqua transition-transform duration-200 group-open:rotate-45"
              aria-hidden="true"
            />
          </summary>
          <div className="enter max-w-[68ch] pb-6 text-[1.0625rem]">
            <Markdown text={item.answer} />
          </div>
        </details>
      ))}
    </div>
  );
}
