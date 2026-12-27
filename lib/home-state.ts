/**
 * Top OSS home list state: URL query params + sessionStorage for scroll/return.
 * Survives repo-detail navigation so filters, page, and scroll restore.
 */

import {
  OSS_CATEGORY_IDS,
  type OssCategoryId,
} from "@/lib/oss-categories";

export const HOME_SCROLL_KEY = "ossium:home:scrollY";
export const HOME_RETURN_URL_KEY = "ossium:home:returnUrl";

export type HomeListFilters = {
  language: string;
  popularity: string;
  categories: OssCategoryId[];
};

export type HomeListState = {
  query: string;
  filters: HomeListFilters;
  page: number;
};

export const EMPTY_HOME_FILTERS: HomeListFilters = {
  language: "",
  popularity: "",
  categories: [],
};

const POPULARITY_VALUES = new Set([
  "legendary",
  "famous",
  "popular",
  "rising",
]);

function parseCategories(raw: string | null): OssCategoryId[] {
  if (!raw) return [];
  const ids = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((id): id is OssCategoryId => OSS_CATEGORY_IDS.has(id));
  // de-dupe preserve order
  const seen = new Set<string>();
  const out: OssCategoryId[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Read list state from a URLSearchParams (or current location). */
export function parseHomeStateFromSearchParams(
  sp: URLSearchParams,
): HomeListState {
  const query = (sp.get("q") || sp.get("query") || "").trim().slice(0, 200);
  const language = (sp.get("language") || sp.get("lang") || "")
    .trim()
    .toLowerCase()
    .slice(0, 40);
  const popularityRaw = (sp.get("popularity") || "").trim().toLowerCase();
  const popularity = POPULARITY_VALUES.has(popularityRaw) ? popularityRaw : "";
  const categories = parseCategories(
    sp.get("category") || sp.get("categories"),
  );
  const pageRaw = parseInt(sp.get("page") || "1", 10);
  const page =
    Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, 500) : 1;

  return {
    query,
    filters: { language, popularity, categories },
    page,
  };
}

export function readHomeStateFromLocation(): HomeListState {
  if (typeof window === "undefined") {
    return { query: "", filters: { ...EMPTY_HOME_FILTERS }, page: 1 };
  }
  return parseHomeStateFromSearchParams(
    new URLSearchParams(window.location.search),
  );
}

/** Build /home?… path for current list state (omit empty defaults). */
export function buildHomePath(state: {
  query: string;
  filters: HomeListFilters;
  page: number;
}): string {
  const params = new URLSearchParams();
  const q = state.query.trim();
  if (q) params.set("q", q);
  if (state.filters.language) params.set("language", state.filters.language);
  if (state.filters.popularity)
    params.set("popularity", state.filters.popularity);
  if (state.filters.categories.length > 0) {
    params.set("category", state.filters.categories.join(","));
  }
  if (state.page > 1) params.set("page", String(state.page));
  const qs = params.toString();
  return qs ? `/home?${qs}` : "/home";
}

/** Write list URL into the address bar without a navigation (SPA-friendly). */
export function replaceHomeUrl(state: {
  query: string;
  filters: HomeListFilters;
  page: number;
}): string {
  const path = buildHomePath(state);
  if (typeof window === "undefined") return path;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== path) {
    window.history.replaceState(window.history.state, "", path);
  }
  try {
    sessionStorage.setItem(HOME_RETURN_URL_KEY, path);
  } catch {
    /* ignore */
  }
  return path;
}

export function saveHomeScrollAndReturnUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const y = window.scrollY || window.pageYOffset || 0;
    sessionStorage.setItem(HOME_SCROLL_KEY, String(Math.max(0, Math.floor(y))));
    const path = `${window.location.pathname}${window.location.search}`;
    if (path.startsWith("/home")) {
      sessionStorage.setItem(HOME_RETURN_URL_KEY, path);
    }
  } catch {
    /* ignore */
  }
}

export function takeHomeScrollY(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(HOME_SCROLL_KEY);
    if (raw == null) return null;
    sessionStorage.removeItem(HOME_SCROLL_KEY);
    const y = Number(raw);
    return Number.isFinite(y) && y >= 0 ? y : null;
  } catch {
    return null;
  }
}

/** Last Top OSS URL with filters, or "/home". */
export function getHomeReturnUrl(): string {
  if (typeof window === "undefined") return "/home";
  try {
    const raw = sessionStorage.getItem(HOME_RETURN_URL_KEY);
    if (raw && raw.startsWith("/home")) return raw;
  } catch {
    /* ignore */
  }
  return "/home";
}
