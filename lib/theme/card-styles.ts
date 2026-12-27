/**
 * Class-string exports for the shared OSS card chrome.
 * Prefer <OssCard /> when possible: import OssCard from "@/components/ui/OssCard"
 */
import { ossCardVariants } from "@/lib/theme/oss-card-variants";

export const ossCard = ossCardVariants.default;
export const ossCardClickable = ossCardVariants.clickable;
export const ossCardPanel = ossCardVariants.panel;
export const ossCardBanner = ossCardVariants.banner;
export const ossCardSkeleton = ossCardVariants.skeleton;
export const ossCardBannerSkeleton = ossCardVariants["banner-skeleton"];
