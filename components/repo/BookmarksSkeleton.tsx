import { cn } from "@/lib/utils";

function Bone({ className }: { className?: string }) {
  return (
    <div
      className={cn("rounded-md bg-neutral-800/55 animate-pulse", className)}
      aria-hidden
    />
  );
}

/** Skeleton matching Top OSS home cards */
export function BookmarksSkeleton() {
  return (
    <div
      className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8"
      aria-busy="true"
      aria-label="Loading bookmarks"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2.5 min-w-0 flex-1">
            <Bone className="h-3 w-16" />
            <div className="flex items-center gap-2.5">
              <Bone className="size-7 rounded-lg shrink-0" />
              <Bone className="h-8 w-48 sm:w-56" />
            </div>
            <Bone className="h-4 w-64 max-w-full" />
          </div>
          <Bone className="h-8 w-32 rounded-full shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg min-h-[220px]"
            >
              <div className="flex items-center gap-3 w-full pr-10">
                <Bone className="size-12 sm:size-14 rounded-lg shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <Bone className="h-4 w-32" />
                  <Bone className="h-3 w-40" />
                  <Bone className="h-3 w-full" />
                </div>
              </div>
              <Bone className="h-6 w-20 rounded-md" />
              <div className="mt-auto space-y-2.5 w-full">
                <Bone className="h-4 w-full" />
                <Bone className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
