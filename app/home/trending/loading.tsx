/** Route-level skeleton — matches TrendingClient / HomeClient card layout. */
export default function Loading() {
  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full mb-8">
        <div className="h-9 sm:h-10 bg-neutral-800/50 rounded w-48 animate-pulse" />
        <div className="h-9 bg-neutral-800/40 rounded w-full max-w-68 animate-pulse" />
        <div className="flex flex-wrap gap-3">
          <div className="h-9 bg-neutral-800/40 rounded w-36 animate-pulse" />
          <div className="h-9 bg-neutral-800/40 rounded w-36 animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div
            key={idx}
            className="outline outline-1 outline-transparent relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] min-h-[220px] animate-pulse"
          >
            <div className="relative z-[2] flex items-start gap-3 w-full">
              <div className="size-14 bg-neutral-800/50 rounded-lg shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                <div className="h-3 bg-neutral-800/50 rounded w-full" />
                <div className="h-3 bg-neutral-800/50 rounded w-2/3" />
              </div>
            </div>
            <div className="relative z-[2] flex flex-wrap items-center gap-2">
              <div className="h-6 bg-neutral-800/50 rounded-md w-20" />
              <div className="h-6 bg-neutral-800/50 rounded-md w-16" />
              <div className="h-5 bg-neutral-800/50 rounded-sm w-16" />
            </div>
            <div className="relative z-[2] mt-auto flex flex-col gap-2.5 w-full">
              <div className="h-4 bg-neutral-800/50 rounded w-full" />
              <div className="h-4 bg-neutral-800/50 rounded w-full" />
              <div className="h-4 bg-neutral-800/50 rounded w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
