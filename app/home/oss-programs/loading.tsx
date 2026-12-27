import { ossCardBannerSkeleton } from "@/lib/theme/card-styles";

export default function Loading() {
  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full mb-8">
        <div className="flex flex-col gap-5 w-full">
          <div className="h-9 w-56 bg-neutral-800/60 rounded animate-pulse" />
          <div className="h-8 w-full max-w-88 bg-neutral-800/50 rounded animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-4 gap-4 md:gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className={ossCardBannerSkeleton}>
            <div className="relative h-[108px] sm:h-[116px] md:h-[130px] lg:h-[140px] w-full bg-neutral-800/60" />
            <div className="relative -mt-7 ml-4 w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-neutral-700/70 border-[3px] border-[#0E0F10]" />
            <div className="pt-3 px-4 pb-4 flex flex-col gap-3">
              <div className="h-4 bg-neutral-700/60 rounded w-2/3" />
              <div className="space-y-1.5">
                <div className="h-3 bg-neutral-700/50 rounded w-full" />
                <div className="h-3 bg-neutral-700/50 rounded w-5/6" />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <div className="h-5 w-20 bg-neutral-800/60 rounded" />
                <div className="h-5 w-16 bg-neutral-800/60 rounded" />
                <div className="h-5 w-24 bg-neutral-800/60 rounded" />
              </div>
              <div className="mt-auto pt-3 border-t border-neutral-800/60 flex justify-end">
                <div className="h-4 w-24 bg-neutral-700/50 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
