export const COOKIE_CONSENT_KEY = "ossium:cookie-consent";
export const COOKIE_CONSENT_VERSION = 2;
export const COOKIE_CONSENT_EVENT = "ossium:cookie-consent-change";

export type CookieConsentPreferences = {
  version: number;
  necessary: true;
  analytics: boolean;
  functional: boolean;
  updatedAt: string;
};

export type CookieCategoryId = "necessary" | "analytics" | "functional";

export function getDefaultConsent(all = false): CookieConsentPreferences {
  return {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: all,
    functional: all,
    updatedAt: new Date().toISOString(),
  };
}

export function getNecessaryOnlyConsent(): CookieConsentPreferences {
  return getDefaultConsent(false);
}

export function readCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (parsed.version !== COOKIE_CONSENT_VERSION) return null;
    return {
      version: COOKIE_CONSENT_VERSION,
      necessary: true,
      analytics: Boolean(parsed.analytics),
      functional: Boolean(parsed.functional),
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function writeCookieConsent(
  prefs: Omit<CookieConsentPreferences, "necessary" | "version" | "updatedAt"> & {
    analytics: boolean;
    functional: boolean;
  }
): CookieConsentPreferences {
  const next: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: prefs.analytics,
    functional: prefs.functional,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_EVENT, { detail: next })
    );
  }
  return next;
}

export function hasCookieConsent(): boolean {
  return readCookieConsent() !== null;
}
