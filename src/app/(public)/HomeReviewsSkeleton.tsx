/** The reviews wall before the words arrive, the same size as the real one. */
export function HomeReviewsSkeleton() {
  return (
    <section aria-busy="true" className="field-bubble px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div className="h-28 rounded-xl bg-white/20" />
        <div className="h-72 rounded-3xl bg-white/15" />
      </div>
    </section>
  );
}
