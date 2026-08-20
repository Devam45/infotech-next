import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { FloatingActions } from "@/components/public/fabs/FloatingActions";
import { AnimatedMeshGradient } from "@/components/public/atmosphere/AnimatedMeshGradient";
import { GridOverlay } from "@/components/public/atmosphere/GridOverlay";
import { FloatingGlyphs } from "@/components/public/atmosphere/FloatingGlyphs";

/**
 * Public-facing layout shared by every customer-facing page.
 *
 * Layer stack (z-index):
 *   0: AnimatedMeshGradient (drifting color blobs)
 *   1: GridOverlay (faint dot grid mask)
 *   2: FloatingGlyphs (subtle tech icons drifting up)
 *   30: page content
 *   40: header (sticky) + FABs
 *
 * The atmosphere layers are aria-hidden and pointer-events-none so they
 * don't interfere with screen readers or clicks.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-[rgb(var(--bg-base))] text-[rgb(var(--text-primary))]">
      {/* Atmosphere layers — fixed position, behind everything */}
      <AnimatedMeshGradient />
      <GridOverlay />
      <FloatingGlyphs />

      {/* Content stack */}
      <div className="relative z-30 flex min-h-screen flex-col">
        <PublicHeader />
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <PublicFooter />
      </div>

      {/* FABs — top of everything */}
      <FloatingActions />
    </div>
  );
}
