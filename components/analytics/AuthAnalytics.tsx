"use client";

import {
  captureAttribution,
  datasite,
  getAttribution,
  takeAuthAttempt,
} from "@/lib/datasite";
import { useSessionContext } from "@/lib/session-context";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** A user created this recently is treated as a new sign-up, not a sign-in. */
const SIGN_UP_WINDOW_MS = 5 * 60 * 1000;
/** Ignore abandoned OAuth attempts older than this. */
const PENDING_ATTEMPT_TTL_MS = 10 * 60 * 1000;

/**
 * Global auth event bridge.
 *
 * OAuth redirects to /home, so tracking cannot live inside the /auth page.
 * This component runs once the session exists anywhere in the app, consumes the
 * pending provider recorded at the OAuth click, and emits exactly one auth
 * event for that attempt.
 */
export default function AuthAnalytics() {
  const { data, isPending } = useSessionContext();
  const trackedRef = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    captureAttribution();
  }, [pathname]);

  useEffect(() => {
    if (isPending || !data?.user || trackedRef.current) return;

    const attempt = takeAuthAttempt();
    if (!attempt || Date.now() - attempt.startedAt > PENDING_ATTEMPT_TTL_MS) {
      return;
    }

    trackedRef.current = true;

    const createdAt = new Date(
      (data.user as { createdAt?: string | Date }).createdAt ?? 0
    ).getTime();
    const isNewUser =
      Number.isFinite(createdAt) && Date.now() - createdAt < SIGN_UP_WINDOW_MS;

    if (isNewUser) {
      const attribution = getAttribution();
      datasite.track("sign_up", {
        method: attempt.provider,
        plan: "free",
        referral_source: attribution.referral_source,
        campaign: attribution.campaign,
      });
      return;
    }

    datasite.track("oauth_sign_in");
  }, [data, isPending]);

  return null;
}
