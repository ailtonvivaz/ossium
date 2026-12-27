/**
 * Full class strings for OSS card chrome (complete literals for Tailwind).
 * Used by <OssCard /> and legacy className exports — keep server-safe (no "use client").
 */

const raise =
  "[&>*]:z-[2] [&>*:not(.absolute)]:relative";

export const ossCardVariants = {
  default: `outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise} transform-gpu hover:bg-[#1A1A1A]`,
  clickable: `outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise} transform-gpu cursor-pointer hover:bg-[#1A1A1A]`,
  panel: `outline outline-1 outline-transparent transition duration-100 ease-out relative w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-4 sm:p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise}`,
  banner: `outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] rounded-lg overflow-hidden after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise} transform-gpu hover:bg-[#1A1A1A]`,
  skeleton: `outline outline-1 outline-transparent relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise} animate-pulse`,
  "banner-skeleton": `outline outline-1 outline-transparent relative flex flex-col w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] rounded-lg overflow-hidden after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] ${raise} animate-pulse`,
} as const;

export type OssCardVariant = keyof typeof ossCardVariants;
