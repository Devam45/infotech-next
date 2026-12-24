/** The board with its lines still unpainted, the same size as the real one. */
export function HomeFeaturedProductsSkeleton() {
  return (
    <section aria-busy="true" className="field-cobalt px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="h-14 w-4/5 max-w-2xl rounded-xl bg-white/25 lg:h-20" />
        <div className="mt-4 h-6 w-3/5 max-w-lg rounded-xl bg-white/20" />
        <div className="surface mt-10 divide-y-4 divide-sheet px-5 sm:px-9 sm:py-3 lg:w-2/3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3 py-7">
              <div className="h-8 w-3/5 rounded-xl bg-sheet" />
              <div className="h-4 w-2/5 rounded-xl bg-sheet" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
