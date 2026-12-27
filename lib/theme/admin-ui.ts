/**
 * Shared admin UI tokens — match Settings / Marketplace (not dashboard chrome).
 * Transparent fields, quiet borders, product CTAs.
 */

export const adminLabel =
  "block text-sm font-medium text-neutral-300 mb-1.5";

export const adminInput =
  "w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-colors disabled:opacity-50";

export const adminSelect =
  "w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-colors disabled:opacity-50 [&>option]:bg-neutral-900";

export const adminTextarea =
  "w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-colors resize-y min-h-[80px] disabled:opacity-50";

/** Quiet secondary action */
export const adminBtn =
  "inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-800 text-sm font-medium text-neutral-200 hover:bg-white/[0.04] hover:border-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

/** Compact chip / filter button */
export const adminChip =
  "inline-flex items-center justify-center h-8 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50";

export const adminChipIdle =
  "border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700";

export const adminChipActive =
  "border-neutral-600 bg-white/[0.06] text-white";

/** Destructive text button — no red glass fill */
export const adminBtnDanger =
  "inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-800 text-sm font-medium text-red-400/90 hover:bg-red-500/[0.08] hover:border-red-500/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

/** Row inside a list panel (no nested OssCard) */
export const adminRow =
  "flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3.5 border-b border-neutral-800/60 last:border-b-0";

/** Subtle meta line under titles */
export const adminMeta = "text-xs text-neutral-500";

export const adminMono = "font-mono text-[11px] text-neutral-600";
