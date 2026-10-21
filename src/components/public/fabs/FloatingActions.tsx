import { WhatsAppFab } from "./WhatsAppFab";
import { ChatFab } from "./ChatFab";

/** Floating actions on tablet and desktop; phones use MobileActionBar. */
export function FloatingActions() {
  return (
    <div
      data-analytics-surface="fab"
      className="fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-2 md:flex"
    >
      <ChatFab />
      <WhatsAppFab />
    </div>
  );
}
