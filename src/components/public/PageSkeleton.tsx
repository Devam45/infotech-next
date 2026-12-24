/** A page before its content: the wall, and boards still to be lettered. */
export function PageSkeleton({ boards = 6 }: { boards?: number }) {
  return (
    <div aria-busy="true">
      <div className="field-cobalt px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16">
        <div className="mx-auto max-w-7xl">
          <div className="h-14 w-4/5 max-w-xl rounded-xl bg-white/25 lg:h-20" />
          <div className="mt-5 h-6 w-3/5 max-w-lg rounded-xl bg-white/20" />
        </div>
      </div>
      <div className="mx-auto grid max-w-[84rem] gap-5 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
        {Array.from({ length: boards }, (_, i) => (
          <div key={i} className="surface space-y-3 p-5">
            <div className="aspect-[4/3] rounded-3xl bg-sheet" />
            <div className="h-7 w-3/4 rounded-xl bg-sheet" />
            <div className="h-4 w-1/2 rounded-xl bg-sheet" />
          </div>
        ))}
      </div>
    </div>
  );
}
