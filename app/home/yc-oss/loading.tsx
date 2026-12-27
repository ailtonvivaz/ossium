export default function Loading() {
  return (
    <div className="relative w-full min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div
            key={idx}
            className="outline outline-1 outline-transparent relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] animate-pulse min-h-[260px]"
          >
            <div className="relative z-[2] flex items-start gap-3">
              <div className="w-14 h-14 bg-neutral-800/50 rounded-lg shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                <div className="h-3 bg-neutral-800/50 rounded w-full" />
              </div>
            </div>
            <div className="relative z-[2] flex flex-wrap items-center gap-2">
              <div className="h-6 bg-neutral-800/50 rounded w-20" />
              <div className="h-6 bg-neutral-800/50 rounded w-16" />
            </div>
            <div className="relative z-[2] mt-auto flex items-center justify-between pt-2 border-t border-neutral-800/50">
              <div className="h-4 bg-neutral-800/50 rounded w-20" />
              <div className="h-4 bg-neutral-800/50 rounded w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
