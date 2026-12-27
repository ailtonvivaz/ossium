/**
 * Minimal Datasite analytics bridge.
 *
 * `DatasiteScript` loads the Datasite client, which exposes
 * `window.datasite`. This module keeps every call site on one API
 * (`datasite.track(event, properties)`) and forwards events to:
 *   1. `window.datasite.track` when the Datasite client is present, otherwise
 *   2. the existing GTM dataLayer so the current tag setup can route them.
 *
 * It is intentionally browser-only and silently no-ops on the server.
 */

export type DatasiteEvent =
  | "sign_up"
  | "sign_in"
  | "sign_out"
  | "sign_in_failed"
  | "oauth_sign_in"
  | "onboarding_completed"
  | "feature_used"
  | "search_performed"
  | "file_uploaded"
  | "form_started"
  | "form_submitted"
  | "contact_request"
  | "contact_form_submitted";

export type DatasiteProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

type DatasiteGlobal = {
  track?: (event: string, properties?: Record<string, unknown>) => void;
};

type DatasiteWindow = Window & {
  datasite?: DatasiteGlobal;
  dataLayer?: unknown[];
};

/**
 * Never forward credentials, payment secrets or personal identifiers even if a
 * future caller accidentally adds them to an event payload.
 */
const SENSITIVE_PROPERTY_KEY =
  /(pass(word)?|token|secret|api[_-]?key|authorization|cookie|session|card|cvv|cvc|iban|account[_-]?number|payment[_-]?method|email|phone|address)/i;

function sanitizeProperties(
  properties?: DatasiteProperties
): Record<string, string | number | boolean> | undefined {
  if (!properties) return undefined;

  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null) continue;
    if (SENSITIVE_PROPERTY_KEY.test(key)) continue;
    clean[key] = value;
  }

  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function track(
  event: DatasiteEvent,
  properties?: DatasiteProperties
): void {
  if (typeof window === "undefined") return;

  const payload = sanitizeProperties(properties);
  const w = window as DatasiteWindow;

  try {
    if (typeof w.datasite?.track === "function") {
      w.datasite.track(event, payload);
      return;
    }

    // Fall back to the existing GTM container instead of loading a second
    // analytics library when no Datasite client has been injected.
    if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({ event, ...(payload ?? {}) });
    }
  } catch (error) {
    console.warn("[datasite] Failed to track event", event, error);
  }
}

export const datasite = { track };

/* -------------------------------------------------------------------------- */
/* Attribution                                                                */
/* -------------------------------------------------------------------------- */

const ATTRIBUTION_KEY = "ossium:datasite:attribution";

export type DatasiteAttribution = {
  referral_source?: string;
  campaign?: string;
};

function readSessionJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSessionJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be unavailable in private browsing */
  }
}

/**
 * Capture first-touch campaign/referral data from the current URL or the
 * external referrer. Safe to call on every page mount.
 */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;

  try {
    const params = new URLSearchParams(window.location.search);
    const stored = readSessionJson<DatasiteAttribution>(ATTRIBUTION_KEY) ?? {};

    let referrerHost: string | undefined;
    if (document.referrer) {
      try {
        const referrer = new URL(document.referrer);
        if (referrer.origin !== window.location.origin) {
          referrerHost = referrer.hostname;
        }
      } catch {
        /* ignore malformed referrers */
      }
    }

    const referral_source =
      params.get("utm_source") ||
      params.get("ref") ||
      params.get("referral_source") ||
      stored.referral_source ||
      referrerHost;
    const campaign =
      params.get("utm_campaign") || params.get("campaign") || stored.campaign;

    if (referral_source || campaign) {
      writeSessionJson(ATTRIBUTION_KEY, {
        ...(referral_source ? { referral_source } : {}),
        ...(campaign ? { campaign } : {}),
      });
    }
  } catch {
    /* ignore */
  }
}

export function getAttribution(): DatasiteAttribution {
  captureAttribution();
  return readSessionJson<DatasiteAttribution>(ATTRIBUTION_KEY) ?? {};
}

/* -------------------------------------------------------------------------- */
/* Pending OAuth attempt                                                      */
/* -------------------------------------------------------------------------- */

const PENDING_AUTH_KEY = "ossium:datasite:pending-auth";

export type PendingAuthAttempt = {
  provider: string;
  startedAt: number;
};

/** Mark an OAuth click so the post-redirect session can emit the right event. */
export function markAuthAttempt(provider: string): void {
  writeSessionJson(PENDING_AUTH_KEY, {
    provider,
    startedAt: Date.now(),
  } satisfies PendingAuthAttempt);
}

/** Read and clear the pending OAuth attempt (one event per attempt). */
export function takeAuthAttempt(): PendingAuthAttempt | null {
  if (typeof window === "undefined") return null;

  const attempt = readSessionJson<PendingAuthAttempt>(PENDING_AUTH_KEY);
  try {
    sessionStorage.removeItem(PENDING_AUTH_KEY);
  } catch {
    /* ignore */
  }

  if (
    !attempt ||
    typeof attempt.provider !== "string" ||
    typeof attempt.startedAt !== "number"
  ) {
    return null;
  }

  return attempt;
}

export function clearAuthAttempt(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_AUTH_KEY);
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------------------- */
/* Pending checkout                                                           */
/* -------------------------------------------------------------------------- */
