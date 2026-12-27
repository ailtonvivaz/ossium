import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import { cn } from "@/lib/utils";

export default function RepoDetailLoading() {
  return (
    <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 animate-pulse">
      <div className="mx-auto max-w-7xl">
        <div className="h-4 w-24 rounded bg-white/5 mb-6" />
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 min-w-0 space-y-5">
            <div className="flex gap-3">
              <div className="size-12 rounded-lg bg-white/5 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-7 w-48 rounded bg-white/5" />
                <div className="h-4 w-full max-w-md rounded bg-white/5" />
              </div>
            </div>
            <div className="h-9 w-full max-w-lg rounded-full bg-white/5" />
            <div className={cn(ossCardVariants.skeleton, "h-56")} />
            <div className={cn(ossCardVariants.skeleton, "h-28")} />
          </div>
          <div className="w-full lg:w-[30%] space-y-4">
            <div className={cn(ossCardVariants.skeleton, "h-40")} />
            <div className={cn(ossCardVariants.skeleton, "h-24")} />
            <div className={cn(ossCardVariants.skeleton, "h-20")} />
          </div>
        </div>
      </div>
    </div>
  );
}
