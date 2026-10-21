import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { FloatingActions } from "@/components/public/fabs/FloatingActions";
import { MobileActionBar } from "@/components/public/fabs/MobileActionBar";
import { ChatProvider } from "@/components/public/chat/ChatProvider";

/**
 * Public-facing layout shared by every customer-facing page.
 *
 * A flat stone ground; pages are built from paper panels on it (DESIGN.md).
 * Phones get one bottom action bar (call · WhatsApp · ask) instead of
 * floating buttons, so nothing covers content; wider screens get the
 * floating buttons. ChatProvider lets any page open the assistant.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatProvider>
      <div className="flex min-h-screen flex-col overflow-x-clip bg-stone pb-16 text-ink md:pb-0">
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
