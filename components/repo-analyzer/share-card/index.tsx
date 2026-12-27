"use client";

import { forwardRef } from "react";
import type { ShareCardProps } from "./types";
import { getScoreConfig } from "./utils";
import { DetailedVariant } from "./variants/DetailedVariant";

export type { ShareCardProps };
export { CARD_SCALE, CARD_SIZE_LABEL } from "./constants";

export const ShareCard = forwardRef<HTMLDivElement, ShareCardProps>(
  function ShareCard({ data, showWatermark = true, className }, ref) {
    const config = getScoreConfig(data.overallScore);

    return (
      <DetailedVariant
        ref={ref}
        data={data}
        config={config}
        showWatermark={showWatermark}
        className={className}
      />
    );
  },
);
