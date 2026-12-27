"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  ctaSecondaryClassSm,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";

/** ~8 lines at 1.5 rem line-height + padding */
const COLLAPSED_MAX = "max-h-[12.5rem]"; // ~8 lines

/**
 * Collapsible README / CONTRIBUTING block.
 * Preview first; single "View full" / "Hide" control under the content.
 */
export function ExpandableDoc({
  title,
  empty,
  children,
  hasContent,
  /** When false, only the collapsible body is shown (parent owns the heading). */
  showTitle = true,
}: {
  title: string;
  empty?: ReactNode;
  children: ReactNode;
  hasContent: boolean;
  showTitle?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  if (!hasContent) {
    return showTitle ? (
      <div className="border-t border-neutral-800/60 pt-4">
        <h3 className="text-sm font-semibold text-white mb-3">{title}</h3>
        {empty}
      </div>
    ) : (
      <>{empty}</>
    );
  }

  return (
    <div className={showTitle ? "border-t border-neutral-800/60 pt-4" : undefined}>
      {showTitle ? (
        <h3 className="text-sm font-semibold text-white mb-3">{title}</h3>
      ) : null}

      <div
        className={cn(
          "relative rounded-lg border border-neutral-800/50 bg-black/20 p-4 sm:p-5",
          expanded
            ? "max-h-[48rem] overflow-y-auto"
            : cn(COLLAPSED_MAX, "overflow-hidden"),
        )}
      >
        {children}
        {!expanded ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0a0a0b] via-[#0a0a0b]/80 to-transparent rounded-b-lg"
            aria-hidden
          />
        ) : null}
      </div>

      <div className="flex justify-center mt-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={cn(ctaSecondaryClassSm, "gap-1.5")}
          style={ctaSecondaryStyle}
        >
          {expanded ? (
            <>
              <ChevronUp size={14} />
              Hide
            </>
          ) : (
            <>
              <ChevronDown size={14} />
              View full {title}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
