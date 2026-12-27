"use client";

import { techBadgeClassName } from "@/lib/repo-analyzer/tech-colors";
import { cn } from "@/lib/utils";

export function TechBadge({
  name,
  size = "md",
  className,
  suffix,
}: {
  name: string;
  size?: "sm" | "md";
  className?: string;
  /** Optional suffix e.g. file count */
  suffix?: string | number;
}) {
  return (
    <span className={cn(techBadgeClassName(name, size), className)}>
      {name}
      {suffix != null && suffix !== "" ? (
        <span className="opacity-70 font-medium ml-1">· {suffix}</span>
      ) : null}
    </span>
  );
}
