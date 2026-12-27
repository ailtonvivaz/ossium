"use client";

/**
 * Scan loader adapted from Uiverse.io by kat_2522
 * Used while a repository is being analyzed.
 */
export function ScanLoader({ label = "Scanning" }: { label?: string }) {
  return (
    <p className="repo-scan-loader" aria-label={`${label} in progress`}>
      <span>{label}</span>
    </p>
  );
}
