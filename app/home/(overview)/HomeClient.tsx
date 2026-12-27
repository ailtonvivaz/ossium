'use client';
import { planFeedPage, buildFeedFromSlots, type RepoFeedItem, type RepoFeedSlot } from "@/lib/repo-feed";
import Select from "@/components/ui/Select";
import {
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useRepoBookmarks } from "@/lib/hooks/useRepoBookmarks";
import { startNavigationProgress } from "@/components/ui/NavigationProgress";
import {
  replaceHomeUrl,
  saveHomeScrollAndReturnUrl,
  takeHomeScrollY,
  type HomeListFilters,
} from "@/lib/home-state";
import {
  categoryLabel,
  OSS_CATEGORIES,
  type OssCategoryId,
} from "@/lib/oss-categories";
import { cn } from "@/lib/utils";
import { datasite } from "@/lib/datasite";

interface Repo {
  name?: string;
  language?: string | null;
  topics?: string[];
  category?: string;
  stargazers_count?: number;
  forks_count?: number;
  issues_count?: number;
  prs_count?: number;
  imgUrl?: string;
  customLogo?: string;
  popularity?: "legendary" | "famous" | "popular" | "rising";
  repoLink?: string;
  description?: string | null;
  company?: string;
  pushed_at?: string | null;
  updated_at?: string | null;
}

type FeedItem = RepoFeedItem<Repo>;
type FeedSlot = RepoFeedSlot;
const CARDS_PER_PAGE = 20;

function RepoCardSkeleton() {
  return (
    <div className="outline outline-1 outline-transparent relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] min-h-[220px] animate-pulse">
      <div className="relative z-[2] flex items-start gap-3 w-full">
        <div className="size-14 bg-neutral-800/50 rounded-lg shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
          <div className="h-3 bg-neutral-800/50 rounded w-full" />
          <div className="h-3 bg-neutral-800/50 rounded w-2/3" />
        </div>
      </div>
      <div className="relative z-[2] flex flex-wrap items-center gap-2">
        <div className="h-6 bg-neutral-800/50 rounded-md w-20" />
        <div className="h-6 bg-neutral-800/50 rounded-md w-16" />
        <div className="h-5 bg-neutral-800/50 rounded-sm w-16" />
      </div>
      <div className="relative z-[2] mt-auto flex flex-col gap-2.5 w-full">
        <div className="h-4 bg-neutral-800/50 rounded w-full" />
        <div className="h-4 bg-neutral-800/50 rounded w-full" />
        <div className="h-4 bg-neutral-800/50 rounded w-full" />
      </div>
    </div>
  );
}

/** Common languages for filter (server filters via cached metadata; no need to load all repos) */
const LANGUAGE_OPTIONS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "C#",
  "PHP",
  "Ruby",
  "Swift",
  "Kotlin",
  "Dart",
  "Shell",
  "Scala",
  "HTML",
  "CSS",
  "C",
  "Objective-C",
  "R",
];

const POPULARITY_OPTIONS = [
  { value: "legendary", label: "Legendary" },
  { value: "famous", label: "Famous" },
  { value: "popular", label: "Popular" },
  { value: "rising", label: "Rising" },
];

type RepoFilters = HomeListFilters;

const EMPTY_FILTERS: RepoFilters = {
  language: "",
  popularity: "",
  categories: [],
};

function filtersSignature(q: string, f: RepoFilters): string {
  return [
    q,
    f.language,
    f.popularity,
    f.categories.slice().sort().join(","),
  ].join("\0");
}

function countActiveFilters(f: RepoFilters): number {
  let n = 0;
  if (f.language) n += 1;
  if (f.popularity) n += 1;
  if (f.categories.length > 0) n += 1;
  return n;
}

/** Parse list state from the browser URL (client only). */
function readStateFromUrl(): {
  query: string;
  filters: RepoFilters;
  page: number;
} {
  if (typeof window === "undefined") {
    return { query: "", filters: EMPTY_FILTERS, page: 1 };
  }
  const sp = new URLSearchParams(window.location.search);
  const query = (sp.get("q") || sp.get("query") || "").trim().slice(0, 200);
  const language = (sp.get("language") || sp.get("lang") || "")
    .trim()
    .toLowerCase()
    .slice(0, 40);
  const popularityRaw = (sp.get("popularity") || "").trim().toLowerCase();
  const popularity = POPULARITY_OPTIONS.some((o) => o.value === popularityRaw)
    ? popularityRaw
    : "";
  const catRaw = sp.get("category") || sp.get("categories") || "";
  const validIds = new Set(OSS_CATEGORIES.map((c) => c.id));
  const categories = catRaw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((id): id is OssCategoryId => validIds.has(id as OssCategoryId));
  const pageRaw = parseInt(sp.get("page") || "1", 10);
  const page =
    Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, 500) : 1;
  return {
    query,
    filters: { language, popularity, categories },
    page,
  };
}

/** Curated-guide filter chip styles */
const CAT_CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-3 h-8 text-xs font-medium transition-colors max-w-[16rem]";
const CAT_CHIP_ON = "bg-[#E5E5E5] text-black border-transparent";
const CAT_CHIP_OFF =
  "border border-neutral-800 bg-[#242424] text-neutral-300 hover:bg-[#2e2e2e]";




const LANGUAGE_COLORS = {
  TypeScript: 'bg-blue-500/10 text-blue-400 border-blue-400/20',
  JavaScript: 'bg-yellow-500/10 text-yellow-400 border-yellow-400/20',
  Python: 'bg-emerald-500/10 text-emerald-400 border-emerald-400/20',
  Go: 'bg-cyan-500/10 text-cyan-400 border-cyan-400/20',
  Rust: 'bg-orange-500/10 text-orange-400 border-orange-400/20',
  Java: 'bg-red-500/10 text-red-400 border-red-400/20',
  'C++': 'bg-purple-500/10 text-purple-400 border-purple-400/20',
  'C#': 'bg-indigo-500/10 text-indigo-400 border-indigo-400/20',
  PHP: 'bg-violet-500/10 text-violet-400 border-violet-400/20',
  Ruby: 'bg-pink-500/10 text-pink-400 border-pink-400/20',
  Swift: 'bg-rose-500/10 text-rose-400 border-rose-400/20',
  Kotlin: 'bg-purple-600/10 text-purple-300 border-purple-300/20',
  Dart: 'bg-teal-500/10 text-teal-400 border-teal-400/20',
  Shell: 'bg-gray-500/10 text-gray-400 border-gray-400/20',
  Scala: 'bg-red-600/10 text-red-300 border-red-300/20',
  HTML: 'bg-orange-600/10 text-orange-300 border-orange-300/20',
  CSS: 'bg-blue-600/10 text-blue-300 border-blue-300/20',
  C: 'bg-gray-600/10 text-gray-300 border-gray-300/20',
  'Objective-C': 'bg-sky-600/10 text-sky-300 border-sky-300/20',
  R: 'bg-blue-700/10 text-blue-300 border-blue-300/20',
  default: 'bg-neutral-500/10 text-neutral-400 border-neutral-400/20',
};

const formatNumber = (n: number) =>
  n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` :
    n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` :
      n.toString();

/** Full locale count like OpenAlternative (e.g. 39,317) */
const formatCount = (n?: number | string | null) => {
  const num = typeof n === "number" ? n : typeof n === "string" ? Number(n) : NaN;
  return Number.isFinite(num) ? num.toLocaleString("en-US") : "0";
};

/** Relative last-commit label, OpenAlternative-style */
const formatLastCommit = (iso?: string | null) => {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffMs = Math.max(0, Date.now() - then);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
};

/** OpenAlternative-style stat row: label ····· value */
function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center gap-2 w-full min-w-0 text-sm leading-normal">
      <span className="shrink-0 text-neutral-400">{label}</span>
      <span
        className="flex-1 min-w-3 border-b border-dotted border-neutral-700/80 translate-y-px"
        aria-hidden="true"
      />
      <span className="shrink-0 tabular-nums text-neutral-200 whitespace-nowrap">
        {value}
      </span>
    </li>
  );
}

const renderCell = (record: Repo, key: keyof Repo) => {
  const value = record[key];

  switch (key) {
    case "name":
      return record.repoLink ? (
        <div className="relative inline-block">
          <Link
            href={`/home/repos/${record.repoLink}`}
            onClick={() => saveHomeScrollAndReturnUrl()}
            className="flex items-center gap-2 group hover:text-yellow-300 transition"
          >
            <span className="font-medium group">
              {value || record.repoLink.split("/")[1]}
            </span>
            <div className="absolute left-3/4 top-4 cursor-pointer mt-2 w-64 p-3 rounded-lg bg-linear-to-r from-neutral-900/95 to-neutral-950/95 backdrop-blur-xl text-neutral-200 text-sm shadow-xl border border-neutral-700/40 opacity-0 scale-95 translate-y-1 group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 transition-all duration-300 ease-out z-20 before:content-[''] before:absolute before:top-0 before:left-6 before:w-0 before:h-0 before:border-l-6 before:border-r-6 before:border-b-6 before:border-l-transparent before:border-r-transparent before:border-b-neutral-900/95 before:-translate-y-1.5">
              <div className="relative">
                <div className="absolute inset-0 rounded-md blur-md bg-linear-to-r from-emerald-400/15 via-sky-400/10 to-purple-500/15 animate-pulse"></div>
                <div className="relative z-10 font-medium leading-relaxed tracking-wide">
                  {record.description || (
                    <span className="text-neutral-500 italic">No description available</span>
                  )}
                </div>
              </div>
            </div>
          </Link>
        </div>
      ) : (
        <span className="text-neutral-400 text-sm">-</span>
      );

    case "language": {
      if (!value) return <span className="text-neutral-400 text-sm">-</span>;
      const colorClass = LANGUAGE_COLORS[value as keyof typeof LANGUAGE_COLORS] ?? LANGUAGE_COLORS.default;
      return (
        <span className={`capitalize whitespace-nowrap font-semibold text-xs px-2.5 py-1 rounded-md border transition-all duration-200 w-fit hover:scale-105 hover:shadow-sm ${colorClass}`}>
          {value}
        </span>
      );
    }

    case "popularity":
      return (
        <span className={`capitalize font-semibold text-xs w-fit px-2 py-1 rounded-md ${value === "legendary" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-400/20" :
          value === "famous" ? "bg-purple-500/10 text-purple-400 border border-purple-400/20" :
            value === "popular" ? "bg-sky-500/10 text-sky-400 border border-sky-400/20" :
              "bg-green-500/10 text-green-400 border border-green-400/20"
          }`}>
          {value ?? "-"}
        </span>
      );

    case "topics":
      if (Array.isArray(value) && value.length > 0) {
        return (
          <>
            {value.slice(0, 2).map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="bg-neutral-800/50 text-xs text-neutral-300 px-2 py-1 rounded-sm border border-neutral-700/30 font-medium hover:bg-neutral-700/50 transition-colors"
              >
                {tag}
              </span>
            ))}
          </>
        );
      } else {
        return null;
      }

    case "category": {
      if (!value || typeof value !== "string") return null;
      return (
        <span className="capitalize font-semibold text-xs w-fit px-2.5 py-1 rounded-md border bg-neutral-500/10 text-neutral-400 border-neutral-400/20">
          {categoryLabel(value)}
        </span>
      );
    }

    case "stargazers_count":
      return (
        <span className="font-mono font-medium tabular-nums tracking-wider text-sm">
          Stars {typeof value === "number" ? formatNumber(value) : "0"}
        </span>
      );

    default:
      return <span className="text-neutral-400 text-sm">{value ?? ""}</span>;
  }
};

type PageCacheEntry = {
  repos: Repo[];
  repoOffset: number;
  feedSlots: FeedSlot[];
  totalPages: number;
  totalRepos: number;
};

function makePageCacheKey(page: number, q: string, f: RepoFilters): string {
  return `${page}\0${filtersSignature(q, f)}`;
}

export default function Page() {
  const router = useRouter();
  const [pageRepos, setPageRepos] = useState<Repo[]>([]);
  const [repoOffset, setRepoOffset] = useState(0);
  const [feedSlots, setFeedSlots] = useState<FeedSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [filters, setFilters] = useState<RepoFilters>(EMPTY_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllCats, setShowAllCats] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRepos, setTotalRepos] = useState(0);
  /** False until URL query has been applied (avoids empty flash then correct fetch). */
  const [urlReady, setUrlReady] = useState(false);
  /** repoFullName (lowercase) → verified claim on ossium */
  const [claimedRepos, setClaimedRepos] = useState<Set<string>>(new Set());
  const {
    isBookmarked,
    toggle: toggleBookmark,
    isLoggedIn: bookmarkLoggedIn,
  } = useRepoBookmarks();

  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSearchRef = useRef(debouncedQuery);
  const lastTrackedSearchRef = useRef<string | null>(null);
  /** In-session cache so page 1 → 2 → 1 does not refetch / skeleton again */
  const pageCacheRef = useRef<Map<string, PageCacheEntry>>(new Map());
  const filtersKeyRef = useRef(filtersSignature(debouncedQuery, filters));
  /** Scroll Y to restore after list data paints (from sessionStorage). */
  const pendingScrollY = useRef<number | null>(null);
  const scrollRestoredRef = useRef(false);

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  // Hydrate filters / search / page from URL once on mount
  useEffect(() => {
    const s = readStateFromUrl();
    setQuery(s.query);
    setDebouncedQuery(s.query);
    lastSearchRef.current = s.query;
    setFilters(s.filters);
    setCurrentPage(s.page);
    filtersKeyRef.current = filtersSignature(s.query, s.filters);
    const y = takeHomeScrollY();
    if (y != null && y > 0) {
      pendingScrollY.current = y;
      scrollRestoredRef.current = false;
    }
    // Prefer browser restoring scroll on history back when possible
    try {
      if ("scrollRestoration" in history) {
        history.scrollRestoration = "auto";
      }
    } catch {
      /* ignore */
    }
    setUrlReady(true);
  }, []);

  // Keep address bar in sync (bookmarkable / back-button friendly)
  useEffect(() => {
    if (!urlReady) return;
    replaceHomeUrl({
      query: debouncedQuery,
      filters,
      page: currentPage,
    });
  }, [urlReady, debouncedQuery, filters, currentPage]);

  // Restore scroll after filtered data is on screen
  useEffect(() => {
    if (!urlReady || isLoading) return;
    if (scrollRestoredRef.current) return;
    const y = pendingScrollY.current;
    if (y == null || y <= 0) {
      scrollRestoredRef.current = true;
      return;
    }
    scrollRestoredRef.current = true;
    pendingScrollY.current = null;
    // Double rAF: wait for layout after feed paints
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo(0, y);
      });
    });
  }, [urlReady, isLoading, pageRepos, feedSlots]);

  const patchFilter = useCallback(
    <K extends keyof RepoFilters>(key: K, value: RepoFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    },
    []
  );

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setCurrentPage(1);
  }, []);

  const toggleCategory = useCallback((id: OssCategoryId) => {
    setFilters((prev) => {
      const has = prev.categories.includes(id);
      const categories = has
        ? prev.categories.filter((c) => c !== id)
        : [...prev.categories, id];
      return { ...prev, categories };
    });
    setCurrentPage(1);
  }, []);

  // Public verified claims for Top OSS badges (lightweight)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/claims");
        if (!res.ok) return;
        const data = (await res.json()) as {
          claimed?: { repo?: string }[];
        };
        if (cancelled || !Array.isArray(data.claimed)) return;
        setClaimedRepos(
          new Set(
            data.claimed
              .map((c) => (c.repo || "").toLowerCase())
              .filter(Boolean)
          )
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounce search; reset to page 1 only when the search string actually changes
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (lastSearchRef.current === query) return;
      lastSearchRef.current = query;
      setDebouncedQuery(query);
      setCurrentPage(1);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Allow the same query to be reported again after the user clears it.
  useEffect(() => {
    if (!debouncedQuery.trim()) lastTrackedSearchRef.current = null;
  }, [debouncedQuery]);

  // True when a page looks like unhydrated stubs (0/0/—) from a cold cache miss
  const isStubPage = (repos: Repo[]) => {
    if (repos.length === 0) return false;
    const stubs = repos.filter(
      (r) =>
        (r.stargazers_count ?? 0) === 0 &&
        (r.forks_count ?? 0) === 0 &&
        !r.pushed_at &&
        !r.updated_at &&
        !r.language
    );
    return stubs.length >= Math.ceil(repos.length / 2);
  };

  const trackSearchIfNeeded = (resultCount: number) => {
    const query = debouncedQuery.trim();
    if (!query || lastTrackedSearchRef.current === query) return;
    lastTrackedSearchRef.current = query;
    datasite.track("search_performed", {
      search_type: "repos",
      result_count: resultCount,
    });
  };

  const applyPageEntry = (entry: PageCacheEntry) => {
    setPageRepos(entry.repos);
    setRepoOffset(entry.repoOffset);
    setFeedSlots(entry.feedSlots);
    setTotalPages(entry.totalPages);
    setTotalRepos(entry.totalRepos);
    setLoadError(null);
    setIsLoading(false);
  };

  // Load the repository slice for this page.
  useEffect(() => {
    if (!urlReady) return;

    let cancelled = false;
    const controller = new AbortController();

    // Search/filter change → drop cached pages (results are different)
    const filtersKey = filtersSignature(debouncedQuery, filters);
    if (filtersKeyRef.current !== filtersKey) {
      pageCacheRef.current.clear();
      filtersKeyRef.current = filtersKey;
    }

    const cacheKey = makePageCacheKey(currentPage, debouncedQuery, filters);
    const cached = pageCacheRef.current.get(cacheKey);
    if (cached) {
      applyPageEntry(cached);
      trackSearchIfNeeded(cached.totalRepos);
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    const fetchRepos = async (
      offset: number,
      perPage: number,
      bustCache: boolean
    ) => {
      const params = new URLSearchParams({
        offset: String(Math.max(0, offset)),
        per_page: String(Math.max(1, perPage)),
      });
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (filters.language) params.set("language", filters.language);
      if (filters.popularity) params.set("popularity", filters.popularity);
      if (filters.categories.length > 0) {
        params.set("category", filters.categories.join(","));
      }
      if (bustCache) params.set("_", String(Date.now()));

      const res = await fetch(`/api/oss-overview?${params}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Failed to load projects (${res.status})`);
      }
      return (await res.json()) as {
        repos?: Repo[];
        total?: number;
        incomplete?: boolean;
      };
    };

    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const roughPlan = planFeedPage(currentPage, CARDS_PER_PAGE);
        let data = await fetchRepos(
          roughPlan.repoOffset,
          Math.max(1, roughPlan.repoCount || 1),
          false
        );
        if (cancelled) return;

        const total =
          typeof data.total === "number" && data.total >= 0 ? data.total : 0;
        if (!cancelled) setTotalRepos(total);
        const feedCards = total;
        const pages = Math.max(1, Math.ceil(feedCards / CARDS_PER_PAGE) || 1);
        const page = Math.min(currentPage, pages);

        const plan = planFeedPage(page, CARDS_PER_PAGE, total);

        // Clamp page without aborting this request mid-flight (avoid blank flash)
        if (page !== currentPage) {
          // Defer page state update; still finish rendering this clamped page
          Promise.resolve().then(() => {
            if (!cancelled) setCurrentPage(page);
          });
        }

        if (plan.repoCount === 0) {
          if (cancelled) return;
          const emptyEntry: PageCacheEntry = {
            repos: [],
            repoOffset: 0,
            feedSlots: plan.slots,
            totalPages: pages,
            totalRepos: total,
          };
          pageCacheRef.current.set(
            makePageCacheKey(page, debouncedQuery, filters),
            emptyEntry
          );
          applyPageEntry(emptyEntry);
          trackSearchIfNeeded(total);
          return;
        }

        const windowChanged =
          plan.repoOffset !== roughPlan.repoOffset ||
          plan.repoCount !== roughPlan.repoCount;

        if (windowChanged) {
          data = await fetchRepos(plan.repoOffset, plan.repoCount, false);
          if (cancelled) return;
        }

        let repos = Array.isArray(data.repos) ? data.repos : [];

        // Cold cache / rate-limit can return stub zeros — retry once
        if (repos.length > 0 && (data.incomplete || isStubPage(repos))) {
          await new Promise((r) => setTimeout(r, 400));
          if (cancelled) return;
          data = await fetchRepos(plan.repoOffset, plan.repoCount, true);
          if (cancelled) return;
          repos = Array.isArray(data.repos) ? data.repos : [];
        }

        if (cancelled) return;

        // Don't cache incomplete stub pages — allow a real retry next visit
        const entry: PageCacheEntry = {
          repos,
          repoOffset: plan.repoOffset,
          feedSlots: plan.slots,
          totalPages: pages,
          totalRepos: total,
        };
        if (!isStubPage(repos)) {
          pageCacheRef.current.set(
            makePageCacheKey(page, debouncedQuery, filters),
            entry
          );
        }
        applyPageEntry(entry);
        trackSearchIfNeeded(total);
      } catch (err) {
        if (
          cancelled ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        console.error("[Top OSS] load failed:", err);
        setLoadError(
          err instanceof Error ? err.message : "Failed to load projects"
        );
        setPageRepos([]);
        setFeedSlots([]);
        setRepoOffset(0);
        setTotalPages(1);
        setTotalRepos(0);
        setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [urlReady, currentPage, debouncedQuery, filters]);

  /** Client-side nav to repo detail — save scroll + list URL so Back restores state */
  const handleRepoRedirect = useCallback(
    (repoLink?: string) => {
      if (!repoLink) return;
      const clean = repoLink
        .replace(/^https?:\/\/github\.com\//i, "")
        .replace(/\.git$/i, "")
        .replace(/\/$/, "");
      if (/^[\w.-]+\/[\w.-]+$/.test(clean)) {
        saveHomeScrollAndReturnUrl();
        // Card uses router.push (not <Link>) — start top progress bar explicitly
        startNavigationProgress();
        router.push(`/home/repos/${clean}`);
        return;
      }
      window.open(
        `https://github.com/${repoLink}`,
        "_blank",
        "noopener,noreferrer",
      );
    },
    [router],
  );


  const feed = useMemo(
    () => buildFeedFromSlots(feedSlots, pageRepos, repoOffset),
    [feedSlots, pageRepos, repoOffset]
  );

  const safePage = Math.min(currentPage, totalPages);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const popularityLabel =
    POPULARITY_OPTIONS.find((o) => o.value === filters.popularity)?.label ??
    filters.popularity;
  const languageLabel =
    LANGUAGE_OPTIONS.find((l) => l.toLowerCase() === filters.language) ??
    filters.language;

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex flex-col gap-5 w-full">
            <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
              <span>Top</span>
              <span>OSS</span>
            </div>
            <div className="relative w-full max-w-88">
              <svg
                className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
                />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search open source projects..."
                aria-label="Search open source projects"
                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
                style={{
                  borderImage:
                    "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
                }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto sm:items-start sm:justify-end shrink-0">
            <Select
              value={filters.language}
              onChange={(e) => patchFilter("language", e.target.value)}
              options={LANGUAGE_OPTIONS.map((lang) => ({
                value: lang.toLowerCase(),
                label: lang,
              }))}
              placeholder="All Languages"
            />
            <Select
              value={filters.popularity}
              onChange={(e) => patchFilter("popularity", e.target.value)}
              options={POPULARITY_OPTIONS}
              placeholder="All Popularity"
            />
          </div>
        </div>

        {/* Category multi-select — same chip style as Curated Guide */}
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => patchFilter("categories", [])}
            aria-pressed={filters.categories.length === 0}
            className={cn(
              CAT_CHIP_BASE,
              filters.categories.length === 0 ? CAT_CHIP_ON : CAT_CHIP_OFF,
            )}
          >
            <LayoutGrid size={12} />
            All
          </button>
          {OSS_CATEGORIES.slice(0, showAllCats ? undefined : 10).map((cat) => {
            const selected = filters.categories.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                title={
                  selected
                    ? `Remove filter: ${cat.label}`
                    : cat.description || `Filter by ${cat.label}`
                }
                onClick={() => toggleCategory(cat.id)}
                aria-pressed={selected}
                className={cn(CAT_CHIP_BASE, selected ? CAT_CHIP_ON : CAT_CHIP_OFF)}
              >
                <span className="truncate">{cat.label}</span>
              </button>
            );
          })}
          {!showAllCats && OSS_CATEGORIES.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAllCats(true)}
              className={cn(CAT_CHIP_BASE, CAT_CHIP_OFF)}
            >
              <span className="truncate">+{OSS_CATEGORIES.length - 10} more</span>
              <ChevronDown size={12} />
            </button>
          )}
          {showAllCats && (
            <button
              type="button"
              onClick={() => setShowAllCats(false)}
              className={cn(CAT_CHIP_BASE, CAT_CHIP_OFF)}
            >
              <span className="truncate">Hide</span>
              <ChevronDown size={12} className="rotate-180" />
            </button>
          )}
        </div>

        {/* Active filter chips */}
        {activeFilterCount > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-neutral-500 shrink-0">
              {isLoading
                ? "Filtering…"
                : `${totalRepos.toLocaleString("en-US")} result${totalRepos === 1 ? "" : "s"}`}
            </span>
            {filters.language ? (
              <button
                type="button"
                onClick={() => patchFilter("language", "")}
                className="inline-flex items-center gap-1 rounded-sm bg-neutral-800/60 border border-neutral-700/40 px-2 py-0.5 text-xs text-neutral-300 hover:border-neutral-600 transition"
              >
                Lang: {languageLabel}
                <X size={11} className="text-neutral-500" />
              </button>
            ) : null}
            {filters.popularity ? (
              <button
                type="button"
                onClick={() => patchFilter("popularity", "")}
                className="inline-flex items-center gap-1 rounded-sm bg-neutral-800/60 border border-neutral-700/40 px-2 py-0.5 text-xs text-neutral-300 hover:border-neutral-600 transition"
              >
                {popularityLabel}
                <X size={11} className="text-neutral-500" />
              </button>
            ) : null}
            {filters.categories.map((cat) => (
              <button
                key={`chip-cat-${cat}`}
                type="button"
                onClick={() => toggleCategory(cat)}
                className={cn(CAT_CHIP_BASE, CAT_CHIP_ON, "h-7 pr-2")}
              >
                <span className="truncate">{categoryLabel(cat)}</span>
                <X size={12} className="opacity-70 shrink-0" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-neutral-500 hover:text-neutral-300 underline underline-offset-2 transition"
            >
              Clear
            </button>
          </div>
        ) : null}
      </div>

      {loadError && !isLoading ? (
        <div className="rounded-lg border border-dashed border-red-500/30 bg-red-500/5 px-4 py-8 text-center">
          <p className="text-sm text-red-300">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 text-xs text-neutral-300 underline underline-offset-2 hover:text-white"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: 9 }).map((_, idx) => (
            <RepoCardSkeleton key={idx} />
          ))}
        </div>
      ) : pageRepos.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {feed.map((item) => {
              const record = item.repo;
              const title =
                record.name ||
                record.company ||
                record.repoLink?.split("/")[1] ||
                "Unknown";
              const logoSrc =
                record.customLogo ||
                (record.imgUrl
                  ? `${record.imgUrl}${record.imgUrl.includes("?") ? "&" : "?"}s=128`
                  : "");

              const repoKey = (record.repoLink || "").toLowerCase();
              const isVerifiedClaim = repoKey
                ? claimedRepos.has(repoKey)
                : false;

              const bookmarked = record.repoLink
                ? isBookmarked(record.repoLink)
                : false;

              return (
                <article
                  key={item.key}
                  onClick={() => handleRepoRedirect(record.repoLink)}
                  className="outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu cursor-pointer hover:bg-[#1A1A1A] min-h-[220px]"
                >
                  <div className="absolute top-3 right-3 z-[5] flex items-center gap-0.5">
                    {record.repoLink ? (
                      <button
                        type="button"
                        title={bookmarked ? "Remove bookmark" : "Bookmark"}
                        aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
                        onClick={async (e) => {
                          e.stopPropagation();
                          const result = await toggleBookmark(record.repoLink!, {
                            description: record.description,
                            language: record.language,
                            stargazersCount: record.stargazers_count,
                            logoUrl: record.customLogo || record.imgUrl,
                            htmlUrl: `https://github.com/${record.repoLink}`,
                          });
                          if (result.error) {
                            toast.error(result.error);
                            return;
                          }
                          if (result.bookmarked) {
                            toast.success(
                              bookmarkLoggedIn
                                ? "Bookmarked"
                                : "Bookmarked on this device",
                            );
                          } else {
                            toast.message("Removed bookmark");
                          }
                        }}
                        className={cn(
                          "inline-flex size-8 items-center justify-center rounded-md bg-transparent transition-colors",
                          bookmarked
                            ? "text-sky-400 hover:text-sky-300"
                            : "text-neutral-500 hover:text-neutral-200",
                        )}
                      >
                        <Bookmark
                          size={15}
                          className={bookmarked ? "fill-current" : ""}
                        />
                      </button>
                    ) : null}
                  </div>

                  <div
                    className={cn(
                      "relative z-[2] flex items-center gap-3 w-full",
                      record.repoLink ? "pr-10" : "",
                    )}
                  >
                    {logoSrc ? (
                      <div className="relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
                        <Image
                          src={logoSrc}
                          alt={`${title} avatar`}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      </div>
                    ) : null}
                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
                      <h3 className="font-medium text-white text-sm sm:text-base truncate flex items-center gap-1.5 min-w-0 leading-snug">
                        <span className="truncate">{title}</span>
                        {isVerifiedClaim ? (
                          <span
                            className="shrink-0 inline-flex"
                            title="Verified claimed project"
                            aria-label="Verified claimed project"
                          >

                          </span>
                        ) : null}
                      </h3>
                      {record.description ? (
                        <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                          {record.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="relative z-[2] flex flex-wrap items-center gap-2">
                    {renderCell(record, "category")}
                    {renderCell(record, "language")}
                    {renderCell(record, "popularity")}
                    {renderCell(record, "topics")}
                  </div>

                  <ul className="relative z-[2] flex flex-col gap-y-1.5 w-full mt-auto">
                    <StatRow
                      label="Stars"
                      value={formatCount(record.stargazers_count)}
                    />
                    <StatRow
                      label="Open Issues"
                      value={formatCount(record.issues_count)}
                    />
                    <StatRow
                      label="Open PRs"
                      value={formatCount(record.prs_count)}
                    />
                    <StatRow
                      label="Last commit"
                      value={formatLastCommit(
                        record.pushed_at ?? record.updated_at
                      )}
                    />
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4 py-8">
            <button
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage <= 1}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <span className="text-sm text-neutral-400 tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage >= totalPages}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <p className="text-neutral-400 font-medium text-base mb-2">
            No repositories found
          </p>
          <p className="text-sm text-neutral-500 mb-4">
            Try adjusting your search or filters
          </p>
          {activeFilterCount > 0 || query.trim() ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                lastSearchRef.current = "";
                clearFilters();
              }}
              className="text-xs text-neutral-300 underline underline-offset-2 hover:text-white transition"
            >
              Reset search &amp; filters
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
