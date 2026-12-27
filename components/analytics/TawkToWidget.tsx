"use client";

import {
  COOKIE_CONSENT_EVENT,
  readCookieConsent,
  type CookieConsentPreferences,
} from "@/lib/cookie-consent";
import { deferThirdParty } from "@/lib/defer-third-party";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const TAWK_SRC = "https://embed.tawk.to/6a4b2918da3fb71d53340f95/1jsqph2vl";

type TawkApi = {
  hideWidget?: () => void;
  showWidget?: () => void;
  onLoad?: () => void;
  __ossiumVisibilityHooked?: boolean;
};

function getTawkApi(): TawkApi | undefined {
  return (window as Window & { Tawk_API?: TawkApi }).Tawk_API;
}

function isTawkLoaded() {
  return Boolean(document.querySelector(`script[src="${TAWK_SRC}"]`));
}

function injectTawk() {
  if (isTawkLoaded()) return;

  const w = window as Window & {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
  };
  w.Tawk_API = w.Tawk_API || {};
  w.Tawk_LoadStart = new Date();

  const s1 = document.createElement("script");
  s1.async = true;
  s1.src = TAWK_SRC;
  s1.charset = "UTF-8";
  s1.setAttribute("crossorigin", "*");
  s1.setAttribute("fetchpriority", "low");

  const s0 = document.getElementsByTagName("script")[0];
  if (s0?.parentNode) {
    s0.parentNode.insertBefore(s1, s0);
  } else {
    document.head.appendChild(s1);
  }
}

/** Desired visibility — applied immediately and again when Tawk finishes loading. */
let desiredVisible = false;

function applyTawkVisibility() {
  const api = getTawkApi();
  if (!api) return;

  try {
    if (desiredVisible) {
      api.showWidget?.();
    } else {
      api.hideWidget?.();
    }
  } catch {
    // Widget may not be fully ready
  }
}

function setTawkVisibility(visible: boolean) {
  desiredVisible = visible;

  const w = window as Window & { Tawk_API?: TawkApi };
  w.Tawk_API = w.Tawk_API || {};
  const api = w.Tawk_API;

  // Hook onLoad once so late-loading widget respects latest desired state
  if (!api.__ossiumVisibilityHooked) {
    api.__ossiumVisibilityHooked = true;
    const prevOnLoad = api.onLoad;
    api.onLoad = () => {
      prevOnLoad?.();
      applyTawkVisibility();
    };
  }

  applyTawkVisibility();
}

/** Live chat only on the contact page (and nested contact routes if any). */
function shouldShowTawk(pathname: string): boolean {
  return pathname === "/contact" || pathname.startsWith("/contact/");
}

export default function TawkToWidget() {
  const pathname = usePathname();
  const loadingRef = useRef(false);
  const [allowed, setAllowed] = useState(false);

  const showOnPath = shouldShowTawk(pathname);

  useEffect(() => {
    const apply = (prefs: CookieConsentPreferences | null) => {
      setAllowed(Boolean(prefs?.functional));
    };

    apply(readCookieConsent());

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<CookieConsentPreferences>).detail;
      apply(detail ?? readCookieConsent());
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onChange);
  }, []);

  useEffect(() => {
    if (!allowed || !showOnPath) {
      setTawkVisibility(false);
      return;
    }

    // Already loaded — just show
    if (isTawkLoaded()) {
      setTawkVisibility(true);
      return;
    }

    // Schedule load once; if cancelled before inject, allow retry
    if (loadingRef.current) return;
    loadingRef.current = true;

    const cancel = deferThirdParty(() => {
      injectTawk();
      setTawkVisibility(true);
      // Keep loadingRef true — script is now present / loading
    }, 5000);

    return () => {
      cancel();
      // If script never landed, allow a future effect to schedule again
      if (!isTawkLoaded()) {
        loadingRef.current = false;
      }
    };
  }, [showOnPath, allowed]);

  return null;
}
