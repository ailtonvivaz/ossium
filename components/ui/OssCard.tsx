"use client";

import { cn } from "@/lib/utils";
import {
  ossCardVariants,
  type OssCardVariant,
} from "@/lib/theme/oss-card-variants";
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
} from "react";

export type { OssCardVariant };
export { ossCardVariants };

type PolymorphicProps<T extends ElementType> = {
  as?: T;
  variant?: OssCardVariant;
  className?: string;
  children?: ReactNode;
  /** Adds a subtle gold/green accent ring for featured items. */
  featured?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/**
 * Shared OSS card chrome (lab fill, border, page-bg inset ring, optional hover).
 *
 * @example
 * <OssCard>…</OssCard>
 * <OssCard variant="panel" featured>…</OssCard>
 * <OssCard as="form" onSubmit={…}>…</OssCard>
 */
export default function OssCard<T extends ElementType = "div">({
  as,
  variant = "default",
  className,
  children,
  featured = false,
  ...props
}: PolymorphicProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cn(
        ossCardVariants[variant],
        featured && "ring-1 ring-[#09AE5B]/30 border-[#09AE5B]/20",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
