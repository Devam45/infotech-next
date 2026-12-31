import { ClosureNotice } from "@/components/public/ClosureNotice";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { FloatingActions } from "@/components/public/fabs/FloatingActions";
import { MobileActionBar } from "@/components/public/fabs/MobileActionBar";
import { ChatProvider } from "@/components/public/chat/ChatProvider";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { env } from "@/infrastructure/env";
import { getI18n } from "@/i18n/server";

/**
 * Public-facing layout shared by every customer-facing page.
 *
 * Phones get one dock (call, WhatsApp, ask) at the bottom; wider screens get
 * floating buttons. Both step aside while a 3D story with its own bar is on
 * screen. ChatProvider lets any page open the assistant.
 */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  const machines = DeviceTypeSchema.options.map((device) => {
    const { name, whatsapp, jobs } = t.repairs.devices[device];
    return { device, name, whatsapp, jobs: jobs.map((job) => job.title) };
  });
  return (
    <ChatProvider machines={machines} photos={env.CHAT_PHOTO_MODELS !== ""}>
      <div className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-stone text-ink">
        <ClosureNotice />
        <PublicHeader />
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <PublicFooter />
        {/* Inside the page's own layer, so the phone menu can lie over them. */}
        <FloatingActions />
        <MobileActionBar />
      </div>
    </ChatProvider>
  );
}
