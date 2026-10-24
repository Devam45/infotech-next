"use client";

import { useChatController } from "@/components/public/chat/ChatProvider";
import { cn } from "@/lib/utils";
import { WhatsAppFab } from "./WhatsAppFab";
import { ChatFab } from "./ChatFab";

/**
 * Floating actions on tablet and desktop; phones use MobileActionBar.
 * Hidden while the chat is open, so they never sit under the panel.
 */
export function FloatingActions() {
  const { isOpen } = useChatController();
  return (
    <div
      data-analytics-surface="fab"
      className={cn(
        "fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-2 md:flex",
        isOpen && "md:hidden",
        // The home table's first viewport already holds WhatsApp and Ask.
        "[[data-table-in-view]_&]:md:hidden",
      )}
    >
      <ChatFab />
      <WhatsAppFab />
    </div>
  );
}
