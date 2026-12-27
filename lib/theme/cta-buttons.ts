/**
 * Landing Hero CTA styles — must match components/ui/landing/Hero.tsx:
 * - Primary: light pill #E5E5E5, black text, optional arrow chip (Start Searching)
 * - Secondary: dark pill #242424, light text (Solve Bounties)
 */

import type { CSSProperties } from "react";

/** Primary: white/light fill (Hero “Start Searching”) */
export const ctaPrimaryStyle: CSSProperties = {
  backgroundColor: "#E5E5E5",
  color: "#000000",
  border: "none",
  borderRadius: 9999,
};

/** Secondary: charcoal fill (Hero “Solve Bounties”) */
export const ctaSecondaryStyle: CSSProperties = {
  backgroundColor: "#242424",
  color: "#E5E5E5",
  border: "none",
  borderRadius: 9999,
};

/**
 * Full primary — light rounded-full, black label.
 * Pair with optional trailing icon chip (see Hero) when you want the arrow look.
 */
export const ctaPrimaryClass =
  "inline-flex w-fit max-w-full items-center justify-center gap-2 sm:gap-2.5 rounded-full bg-[#E5E5E5] px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-black shadow-sm transition-colors duration-200 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** Full secondary — dark rounded-full */
export const ctaSecondaryClass =
  "inline-flex w-fit max-w-full items-center justify-center rounded-full bg-[#242424] px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** Compact primary (toolbars / dense UI) — same size mobile + desktop */
export const ctaPrimaryClassSm =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#E5E5E5] px-2.5 text-xs font-semibold text-black shadow-sm transition-colors duration-200 hover:bg-neutral-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** Compact secondary — same size mobile + desktop */
export const ctaSecondaryClassSm =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#242424] px-2.5 text-xs font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** Icon-only control — consistent circle (32px) */
export const ctaIconClass =
  "inline-flex size-8 shrink-0 items-center justify-center aspect-square !rounded-full overflow-hidden bg-[#242424] text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed p-0 border-0";

/** Black circle for primary CTA trailing arrow — consistent size */
export const ctaPrimaryIconChipClass =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black text-white";

/** Hero primary layout with asymmetric padding for icon chip */
export const ctaPrimaryWithChipClass =
  "inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-[#E5E5E5] pl-3.5 pr-1 py-1 text-xs font-semibold text-black shadow-sm transition-colors duration-200 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/**
 * Slightly larger primary+chip for marketing / hero only (if needed).
 * Default chip class above stays compact for dashboard + bot UI consistency.
 */
export const ctaPrimaryWithChipClassLg =
  "inline-flex w-fit max-w-full items-center gap-2 sm:gap-2.5 rounded-full bg-[#E5E5E5] pl-4 sm:pl-5 pr-1 sm:pr-1.5 py-1 sm:py-1.5 text-xs sm:text-sm font-semibold text-black shadow-sm transition-colors duration-200 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** @deprecated kept so older imports of ctaStyle don't break — no heavy green shadow */
export const CTA_SHADOW = "none";
export const ctaStyle: CSSProperties = {
  border: "none",
  borderRadius: 9999,
};
