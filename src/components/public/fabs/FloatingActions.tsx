import { WhatsAppFab } from "./WhatsAppFab";
import { ChatFab } from "./ChatFab";

export function FloatingActions() {
  return (
    <div data-analytics-surface="fab" className="fixed bottom-4 right-4 z-40 flex flex-col gap-3 sm:bottom-6 sm:right-6">
      <ChatFab />
      <WhatsAppFab />
    </div>
  );
}