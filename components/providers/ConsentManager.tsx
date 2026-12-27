"use client";

import { writeCookieConsent, hasCookieConsent } from "@/lib/cookie-consent";
import { useSessionContext } from "@/lib/session-context";
import { useEffect } from "react";

export default function ConsentManager() {
  const { data, isPending } = useSessionContext();


  useEffect(() => {
    if (isPending) return;

    // Auto-grant necessary-only consent if no prior consent exists
    // (seeds defaults that gate third-party widgets like Tawk)
    if (!hasCookieConsent()) {
      writeCookieConsent({ analytics: false, functional: false });
    }
  }, [isPending]);

  return null;
}
