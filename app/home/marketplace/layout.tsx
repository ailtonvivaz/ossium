import { isMarketplaceEnabled } from "@/lib/feature-flags";
import { Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Gates all /home/marketplace/* routes while the feature is locked.
 */
export default function MarketplaceLayout({ children }: { children: ReactNode }) {
  if (isMarketplaceEnabled()) {
    return children;
  }

  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <Lock className="h-6 w-6 text-neutral-500" aria-hidden />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-neutral-200 sm:text-2xl">
        Marketplace is locked
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-neutral-500">
        This feature is temporarily unavailable. We&apos;re still building it — check
        back later.
      </p>
      <Link
        href="/home"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-white px-4 text-sm font-semibold text-black transition-colors hover:bg-white/90"
      >
        Back to Home
      </Link>
    </div>
  );
}
