export default function CuratedGuideLoading() {
  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="animate-pulse space-y-6">
        <div className="h-9 w-80 max-w-full rounded bg-white/5" />
        <div className="h-4 w-full max-w-xl rounded bg-white/5" />
        <div className="h-8 w-full max-w-88 rounded bg-white/5" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-8 w-28 rounded-full bg-white/5" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-lg border border-neutral-800/50 bg-[lab(6.49385%_0_0)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
