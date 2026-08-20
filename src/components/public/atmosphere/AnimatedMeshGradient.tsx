/**
 * Three large blurred radial gradients drift slowly on independent timelines.
 * Together they create constant, calming color motion behind everything.
 * Pure CSS animation — no JS work per frame, GPU-accelerated.
 */
export function AnimatedMeshGradient() {
  return (
    <div
      aria-hidden="true"
      className="atmosphere-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute -top-1/4 -left-1/4 h-[80vh] w-[80vh] rounded-full blur-2xl sm:blur-3xl animate-mesh-drift-1 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--mesh-1) / var(--mesh-opacity)) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute top-1/4 -right-1/4 h-[90vh] w-[90vh] rounded-full blur-2xl sm:blur-3xl animate-mesh-drift-2 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--mesh-2) / var(--mesh-opacity)) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute -bottom-1/4 left-1/3 h-[70vh] w-[70vh] rounded-full blur-2xl sm:blur-3xl animate-mesh-drift-3 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--mesh-3) / var(--mesh-opacity)) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}