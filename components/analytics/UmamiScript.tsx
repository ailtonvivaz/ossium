"use client";

import { deferThirdParty } from "@/lib/defer-third-party";
import { useEffect, useRef } from "react";

const UMAMI_SRC = "https://cloud.umami.is/script.js";
const UMAMI_WEBSITE_ID = "90e7b355-147e-42ed-86b5-e20b197f8519";

function isUmamiLoaded() {
  return Boolean(document.querySelector(`script[src="${UMAMI_SRC}"]`));
}

function injectUmami() {
  if (isUmamiLoaded()) return;
  const script = document.createElement("script");
  script.defer = true;
  script.src = UMAMI_SRC;
  script.setAttribute("data-website-id", UMAMI_WEBSITE_ID);
  script.setAttribute("fetchpriority", "low");
  document.head.appendChild(script);
}

export default function UmamiScript() {
  const scheduledRef = useRef(false);

  useEffect(() => {
    if (isUmamiLoaded() || scheduledRef.current) return;
    scheduledRef.current = true;

    const cancel = deferThirdParty(() => {
      injectUmami();
    }, 3000);

    return () => {
      cancel();
      if (!isUmamiLoaded()) {
        scheduledRef.current = false;
      }
    };
  }, []);

  return null;
}
