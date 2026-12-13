import { ClosureNotice } from "@/components/public/ClosureNotice";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { FloatingActions } from "@/components/public/fabs/FloatingActions";
import { MobileActionBar } from "@/components/public/fabs/MobileActionBar";
import { ChatProvider } from "@/components/public/chat/ChatProvider";

/**
 * Public-facing layout shared by every customer-facing page.
 *
 * The showroom floor as the ground; each page paints its own walls with the
 * light of its demo screens. Phones get one floating
 * dock (call · WhatsApp · ask) instead of
 * floating buttons, so nothing covers content; wider screens get the
 * floating buttons. ChatProvider lets any page open the assistant.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatProvider>
      <div className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-stone pb-24 text-ink md:pb-0">
        <ClosureNotice />
        <PublicHeader />
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <PublicFooter />
      </div>
      <FloatingActions />
      <MobileActionBar />
    </ChatProvider>
  );
}
