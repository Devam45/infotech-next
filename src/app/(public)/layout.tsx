import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { FloatingActions } from "@/components/public/fabs/FloatingActions";
import { ChatProvider } from "@/components/public/chat/ChatProvider";
import { AnimatedMeshGradient } from "@/components/public/atmosphere/AnimatedMeshGradient";
import { GridOverlay } from "@/components/public/atmosphere/GridOverlay";
import { FloatingGlyphs } from "@/components/public/atmosphere/FloatingGlyphs";

/**
 * Public-facing layout shared by every customer-facing page.
 *
 * Layer stack (z-index):
 *   0: AnimatedMeshGradient (drifting colour blobs)
 *   1: GridOverlay (faint dot grid mask)
 *   2: FloatingGlyphs (subtle tech icons drifting up)
 *   30: page content
 *   40: header (sticky) + FABs
 *   50: AI assistant panel
 *
 * ChatProvider lets any page open the assistant (hero prompt bar,
 * product "Ask AI" buttons) and lazily mounts the chat panel.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatProvider>
      <div className="relative min-h-screen overflow-x-clip bg-[rgb(var(--bg-base))] text-[rgb(var(--text-primary))]">
        <AnimatedMeshGradient />
        <GridOverlay />
        <FloatingGlyphs />

        <div className="relative z-30 flex min-h-screen flex-col">
          <PublicHeader />
          <main id="main-content" className="flex-1" tabIndex={-1}>
            {children}
          </main>
          <PublicFooter />
        </div>

        <FloatingActions />
      </div>
    </ChatProvider>
  );
}
