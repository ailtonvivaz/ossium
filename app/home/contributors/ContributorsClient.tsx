"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  memo,
  type ReactNode,
} from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import {
  AlertCircle,
  GitPullRequest,
  Trophy,
  Loader2,
  Search,
  CircleDot,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";

/** Local hero animation for the leaderboard banner (public/) */
const HERO_BANNER = "/video/girl-behind-curtains.gif";
const PER_PAGE = 25;

interface Contributor {
  userId: string;
  githubUsername: string | null;
  name: string;
  avatarUrl: string | null;
  githubAvatarUrl: string | null;
  bannerUrl?: string | null;
  isPremium?: boolean;
  statusTag?: string | null;
  mergedPRs: number;
  openPRs: number;
  closedPRs: number;
  totalAdditions: number | null;
  totalDeletions: number | null;
  openIssues: number;
  closedIssues: number;
  contributionScore: number;
}

interface ContributorsResponse {
  contributors: Contributor[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  totalPages: number;
}

interface UserProfileResponse {
  user: {
    id: string;
    name: string;
    image: string | null;
    bannerUrl?: string | null;
    githubUsername: string | null;
    githubConnected?: boolean;
    isPremium: boolean;
    statusTag?: string | null;
  };
  stats: {
    contributionScore: number;
    totalPRs: number;
    mergedPRs: number;
    totalIssues: number;
    closedIssues: number;
  } | null;
}

const MOTIVATION_QUOTES = [
  "Ship small. Merge often.",
  "One PR today beats ten tomorrow.",
  "Read the issue twice. Code once.",
  "Good first issues build great careers.",
  "Consistency beats intensity on the board.",
  "Docs PRs count. Your future self thanks you.",
  "Open source is a marathon, not a sprint.",
  "Leave the codebase better than you found it.",
  "Reviews teach more than tutorials.",
  "Your next merge is one commit away.",
  "Quiet contributors move mountains.",
  "Start with a failing test, finish with a green CI.",
];

/** Deterministic by UTC calendar day so SSR and client hydrate the same text. */
function useMotivationQuote() {
  return useMemo(() => {
    const dayKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
    let hash = 0;
    for (let i = 0; i < dayKey.length; i++) {
      hash = (hash * 31 + dayKey.charCodeAt(i)) | 0;
    }
    const idx = Math.abs(hash) % MOTIVATION_QUOTES.length;
    return MOTIVATION_QUOTES[idx];
  }, []);
}

async function fetchContributors(
  page: number,
  search: string
): Promise<ContributorsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PER_PAGE),
    ...(search && { search }),
  });

  const res = await fetch(`/api/contributors?${params}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${res.status}`);
  }
  return res.json();
}

function avatarSrc(c: Pick<Contributor, "avatarUrl" | "githubAvatarUrl" | "githubUsername">) {
  return (
    c.avatarUrl ||
    c.githubAvatarUrl ||
    (c.githubUsername
      ? `https://github.com/${c.githubUsername}.png?size=80`
      : null)
  );
}

function monogram(name: string | null | undefined, fallback: string) {
  const n = (name || fallback || "?").trim();
  return n.charAt(0).toUpperCase() || "?";
}

function RankBadge({ index }: { index: number }) {
  if (index === 0) {
    return (
      <span className="inline-flex size-7 sm:size-8 items-center justify-center rounded-full border-2 border-yellow-400/80 bg-yellow-400/10 text-xs sm:text-sm font-bold text-yellow-300 tabular-nums shadow-[0_0_12px_rgba(250,204,21,0.25)]">
        1
      </span>
    );
  }
  if (index === 1) {
    return (
      <span className="inline-flex size-7 sm:size-8 items-center justify-center rounded-full border-2 border-neutral-400/70 bg-neutral-400/10 text-xs sm:text-sm font-bold text-neutral-300 tabular-nums">
        2
      </span>
    );
  }
  if (index === 2) {
    return (
      <span className="inline-flex size-7 sm:size-8 items-center justify-center rounded-full border-2 border-orange-500/70 bg-orange-500/10 text-xs sm:text-sm font-bold text-orange-300 tabular-nums">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex size-7 sm:size-8 items-center justify-center rounded-full bg-neutral-800/80 text-xs sm:text-sm font-semibold text-neutral-400 tabular-nums">
      {index + 1}
    </span>
  );
}

function Avatar({
  src,
  name,
  githubUsername,
  size = 40,
}: {
  src: string | null;
  name: string;
  githubUsername?: string | null;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const initial = monogram(name, githubUsername || "");

  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-full border border-neutral-700/50 bg-gradient-to-br from-zinc-700 to-zinc-900"
      style={{ width: size, height: size }}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt=""
          fill
          className="object-cover"
          sizes={`${size}px`}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm font-bold text-white">
          {initial}
        </div>
      )}
    </div>
  );
}

const ContributorRow = memo(function ContributorRow({
  contributor,
  index,
}: {
  contributor: Contributor;
  index: number;
}) {
  const href = contributor.githubUsername
    ? `/u/${contributor.githubUsername}`
    : "#";
  const displayName =
    contributor.name?.trim() ||
    (contributor.githubUsername
      ? `@${contributor.githubUsername}`
      : "Unknown");
  const src = avatarSrc(contributor);
  const banner = contributor.bannerUrl?.trim() || null;

  return (
    <Link
      href={href}
      className="group relative block border-b border-neutral-800/60 last:border-b-0 overflow-hidden hover:bg-white/[0.03] transition-colors"
      prefetch={true}
    >
      {banner ? (
        <>
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.22] group-hover:opacity-[0.30] transition-opacity"
            style={{
              backgroundImage: `url(${banner})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-r from-[lab(6.5%_0_0)] via-[lab(6.5%_0_0)]/85 to-[lab(6.5%_0_0)]/55"
          />
        </>
      ) : null}

      <div className="relative z-[1] grid grid-cols-[2.5rem_minmax(0,1fr)] sm:grid-cols-[2.75rem_minmax(0,1.4fr)_5.5rem_5rem_5rem] lg:grid-cols-[3rem_minmax(0,1.6fr)_6.5rem_5.5rem_5.5rem_5.5rem] items-center gap-x-3 gap-y-1 px-3 sm:px-4 py-3">
        <div className="flex justify-center">
          <RankBadge index={index} />
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar
            src={src}
            name={displayName}
            githubUsername={contributor.githubUsername}
            size={36}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-medium text-sm text-neutral-100 truncate group-hover:text-white transition-colors">
                {displayName}
              </span>

            </div>
            {contributor.githubUsername ? (
              <span className="block text-xs text-neutral-500 truncate">
                @{contributor.githubUsername}
              </span>
            ) : null}
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end gap-1.5 tabular-nums text-sm font-semibold text-yellow-400">
          <Trophy className="size-3.5 opacity-80" aria-hidden />
          {contributor.contributionScore.toLocaleString()}
        </div>

        <div className="hidden sm:flex items-center justify-end gap-1.5 tabular-nums text-sm text-neutral-200">
          <GitPullRequest className="size-3.5 text-emerald-400/90" aria-hidden />
          {contributor.mergedPRs.toLocaleString()}
        </div>

        <div className="hidden sm:flex items-center justify-end gap-1.5 tabular-nums text-sm text-neutral-300">
          <GitPullRequest className="size-3.5 text-sky-400/90" aria-hidden />
          {contributor.openPRs.toLocaleString()}
        </div>

        <div className="hidden lg:flex items-center justify-end gap-1.5 tabular-nums text-sm text-neutral-300">
          <AlertCircle className="size-3.5 text-violet-400/90" aria-hidden />
          {contributor.closedIssues.toLocaleString()}
        </div>

        {/* Mobile score only */}
        <div className="sm:hidden col-span-2 flex items-center justify-between pl-[2.5rem] pt-0.5">
          <span className="text-[11px] text-neutral-500">Score</span>
          <span className="text-sm font-semibold text-yellow-400 tabular-nums">
            {contributor.contributionScore.toLocaleString()}
          </span>
        </div>
      </div>
    </Link>
  );
});

ContributorRow.displayName = "ContributorRow";

function TableHeader() {
  return (
    <div className="hidden sm:grid grid-cols-[2.75rem_minmax(0,1.4fr)_5.5rem_5rem_5rem] lg:grid-cols-[3rem_minmax(0,1.6fr)_6.5rem_5.5rem_5.5rem_5.5rem] items-center gap-x-3 px-3 sm:px-4 py-2.5 border-b border-neutral-800/80 text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
      <span className="text-center">#</span>
      <span>Name</span>
      <span className="text-right">Score</span>
      <span className="text-right">Merged</span>
      <span className="text-right">Open</span>
      <span className="hidden lg:block text-right">Issues</span>
    </div>
  );
}

function HeroBanner({
  top,
  total,
  yourRank,
}: {
  top: Contributor | null;
  total: number;
  yourRank: number | null;
}) {
  const name =
    top?.name?.trim() ||
    (top?.githubUsername ? `@${top.githubUsername}` : "A contributor");

  return (
    <div
      className={cn(
        ossCardVariants.banner,
        "relative min-h-[140px] sm:min-h-[150px] md:min-h-[160px] bg-[#0E0F10]"
      )}
    >
      {/* Character GIF on the right — slightly larger, anchored right/bottom */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-y-0 right-0 h-full w-[78%] sm:w-[68%] md:w-[62%] lg:w-[58%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- animated GIF; next/image can freeze loops */}
          <img
            src={HERO_BANNER}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-right object-bottom select-none scale-[1.18] sm:scale-[1.14] md:scale-[1.12] origin-bottom-right"
            style={{ objectPosition: "88% center" }}
            aria-hidden
          />
        </div>
      </div>

      {/*
        Soft left fade into page/card bg (#0E0F10) so the figure “hides”
        into the dark and left/right tones match.
      */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        aria-hidden
        style={{
          background:
            "linear-gradient(90deg, #0E0F10 0%, #0E0F10 28%, rgba(14,15,16,0.92) 42%, rgba(14,15,16,0.55) 58%, rgba(14,15,16,0.18) 74%, transparent 92%)",
        }}
      />
      {/* Extra soft veil over the left half of the image only */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[55%] sm:w-[50%]"
        aria-hidden
        style={{
          background:
            "linear-gradient(90deg, rgba(14,15,16,0.55) 0%, rgba(14,15,16,0.25) 55%, transparent 100%)",
        }}
      />

      <div className="relative z-[2] flex h-full min-h-[140px] sm:min-h-[150px] md:min-h-[160px] flex-col justify-center gap-2 p-4 sm:p-5 w-full max-w-[58%] sm:max-w-[54%] md:max-w-[50%]">
        <p className="text-sm sm:text-base font-medium leading-snug tracking-tight text-white">
          &ldquo;History tells us that powerful people come from powerful places.
          History was wrong! Powerful people (
          <span className="text-yellow-300"> {name} </span>
          ) make places powerful&hellip;&rdquo;
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-neutral-400">
          <span>Showing top contributors</span>
          <span className="text-neutral-600">·</span>
          <span>
            Total users:{" "}
            <span className="text-neutral-300 tabular-nums">
              {total.toLocaleString()}
            </span>
          </span>
          {yourRank !== null ? (
            <>
              <span className="text-neutral-600">·</span>
              <span>
                Your rank:{" "}
                <span className="text-yellow-300/90 font-medium tabular-nums">
                  #{yourRank}
                </span>
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  accent,
  sub,
}: {
  label: string;
  value: ReactNode;
  accent?: string;
  sub?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-neutral-800/70 bg-transparent px-2.5 py-2 min-h-[64px] flex flex-col justify-between",
        accent
      )}
    >
      <span className="text-[10px] uppercase tracking-wider text-neutral-500">
        {label}
      </span>
      <div>
        <div className="text-lg font-bold tabular-nums text-white leading-none">
          {value}
        </div>
        {sub ? (
          <div className="text-[10px] text-neutral-500 mt-0.5">{sub}</div>
        ) : null}
      </div>
    </div>
  );
}

function QuoteCard({ quote }: { quote: string }) {
  return (
    <div className={cn(ossCardVariants.panel, "gap-2 p-3.5")}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
        Daily spark
      </p>
      <p className="text-sm text-neutral-200 leading-snug italic">“{quote}”</p>
    </div>
  );
}

function ProfileSidebar({
  profile,
  yourRank,
  total,
  isLoading,
  isLoggedIn,
}: {
  profile: UserProfileResponse | null | undefined;
  yourRank: number | null;
  total: number;
  isLoading: boolean;
  isLoggedIn: boolean;
}) {
  const quote = useMotivationQuote();

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col gap-2.5">
        <div className={cn(ossCardVariants.panel, "gap-3 p-3.5")}>
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-sm font-bold text-neutral-300">
              ?
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white leading-tight">
                Join the board
              </p>
              <p className="text-xs text-neutral-500 mt-0.5 leading-snug">
                Sign in to track rank & score.
              </p>
            </div>
          </div>
          <Link
            href="/auth"
            className="inline-flex w-full items-center justify-center rounded-md bg-[#09AE5B] px-3 py-2 text-sm font-bold text-black hover:bg-[#08c466] transition-colors"
          >
            Sign in
          </Link>
        </div>
        <QuoteCard quote={quote} />
        <div className={cn(ossCardVariants.panel, "gap-2 p-3.5")}>
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            You vs the board
          </h3>
          <p className="text-sm text-neutral-200 leading-snug font-medium">
            Connect your GitHub account to shine on the leaderboard.
          </p>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Link GitHub, merge PRs, and climb the ranks on ossium.
          </p>
          <Link
            href="/auth"
            className="mt-1 text-xs font-medium text-[#09AE5B] hover:underline underline-offset-2"
          >
            Connect GitHub
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading || !profile) {
    return (
      <div className="flex flex-col gap-2.5">
        <div className={cn(ossCardVariants.skeleton, "min-h-[88px] p-3.5")} />
        <div className={cn(ossCardVariants.skeleton, "min-h-[140px] p-3.5")} />
        <div className={cn(ossCardVariants.skeleton, "min-h-[100px] p-3.5")} />
      </div>
    );
  }

  const user = profile.user;
  const stats = profile.stats;
  const displayName = user.name?.trim() || user.githubUsername || "You";
  const hasGithub = Boolean(
    user.githubConnected || user.githubUsername
  );
  const avatar =
    user.image ||
    (user.githubUsername
      ? `https://github.com/${user.githubUsername}.png?size=128`
      : null);
  const score = stats?.contributionScore ?? 0;
  const hasStats = Boolean(
    stats &&
      (stats.contributionScore > 0 ||
        stats.mergedPRs > 0 ||
        stats.closedIssues > 0 ||
        yourRank !== null)
  );
  const percentile =
    yourRank !== null && total > 0
      ? Math.max(1, Math.min(99, Math.round((1 - (yourRank - 1) / total) * 100)))
      : null;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Profile card with optional banner */}
      <div className={cn(ossCardVariants.panel, "p-0 gap-0 overflow-hidden")}>
        {user.bannerUrl ? (
          <div className="relative h-16 w-full shrink-0 overflow-hidden bg-neutral-900">
            <Image
              src={user.bannerUrl}
              alt=""
              fill
              className="object-cover object-center"
              sizes="320px"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[lab(6.5%_0_0)] via-transparent to-transparent opacity-80"
              aria-hidden
            />
          </div>
        ) : null}
        <div
          className={cn(
            "flex items-center gap-3 min-w-0 p-3",
            user.bannerUrl && "-mt-5 relative z-[2]"
          )}
        >
          <div
            className={cn(
              user.bannerUrl &&
                "rounded-full ring-2 ring-[lab(6.5%_0_0)] shadow-md"
            )}
          >
            <Avatar
              src={avatar}
              name={displayName}
              githubUsername={user.githubUsername}
              size={52}
            />
          </div>
          <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-semibold text-white truncate leading-tight">
                {displayName}
              </h2>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              {yourRank !== null ? (
                <span className="text-[11px] tabular-nums text-yellow-300/90 font-medium">
                  #{yourRank}
                </span>
              ) : (
                <span className="text-[11px] text-neutral-600">Unranked</span>
              )}
              {user.githubUsername ? (
                <Link
                  href={`/u/${user.githubUsername}`}
                  className="text-[11px] text-neutral-500 hover:text-white transition-colors ml-auto shrink-0"
                >
                  Profile
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Summary or motivation when empty */}
      {hasStats ? (
        <div className={cn(ossCardVariants.panel, "flex flex-col gap-2 p-3")}>
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Your summary
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            <StatTile
              label="Rank"
              value={yourRank !== null ? `#${yourRank}` : "—"}
              sub="Board"
              accent="bg-sky-950/20"
            />
            <StatTile
              label="Score"
              value={score.toLocaleString()}
              sub="Points"
              accent="bg-amber-950/25"
            />
            <StatTile
              label="Merged"
              value={(stats?.mergedPRs ?? 0).toLocaleString()}
              sub="PRs"
              accent="bg-emerald-950/20"
            />
            <StatTile
              label="Issues"
              value={(stats?.closedIssues ?? 0).toLocaleString()}
              sub="Closed"
              accent="bg-violet-950/20"
            />
          </div>
        </div>
      ) : (
        <QuoteCard quote={quote} />
      )}

      {/* You vs the board */}
      <div
        className={cn(
          ossCardVariants.panel,
          "relative overflow-hidden flex flex-col gap-1.5 p-3"
        )}
      >
        <div
          className="pointer-events-none absolute -right-4 -bottom-6 size-28 rounded-full opacity-[0.1]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,255,255,0.55) 0%, transparent 70%)",
          }}
          aria-hidden
        />
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          You vs the board
        </h3>
        {!hasGithub ? (
          <>
            <p className="text-sm font-medium text-neutral-100 leading-snug">
              Connect your GitHub account to shine on the leaderboard.
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Link GitHub so merges and issues count toward your rank.
            </p>
            <Link
              href="/home/settings"
              className="mt-1 inline-flex w-fit text-xs font-medium text-[#09AE5B] hover:underline underline-offset-2"
            >
              Connect GitHub
            </Link>
          </>
        ) : percentile !== null ? (
          <>
            <div className="text-3xl font-bold tabular-nums text-white tracking-tight leading-none">
              {percentile}
              <span className="text-xl text-neutral-400">%</span>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Higher score than {percentile}% of ranked contributors on ossium.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-neutral-100 leading-snug">
              Your shine is loading…
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Merge PRs and close issues to unlock your percentile on the board.
            </p>
            <p className="text-xs text-neutral-600 italic mt-0.5">“{quote}”</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function ContributorsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { data: session, isPending: sessionPending } = useCachedSession();
  const isLoggedIn = Boolean(
    (session as { user?: unknown } | null | undefined)?.user
  );

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value.trim());
  }, 300);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["contributors", search] as const,
    queryFn: ({ pageParam = 1 }) =>
      fetchContributors(pageParam as number, search),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    staleTime: 30000,
    gcTime: 5 * 60 * 1000,
  });

  const {
    data: profile,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ["user", "profile", "leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/user/profile");
      if (!res.ok) throw new Error("Failed to load profile");
      return res.json() as Promise<UserProfileResponse>;
    },
    // Wait until session is known so we don't fire 401 while auth is still hydrating
    enabled: isLoggedIn && !sessionPending,
    staleTime: 3 * 60 * 1000,
  });

  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allContributors = useMemo(
    () => data?.pages.flatMap((page) => page.contributors) ?? [],
    [data?.pages]
  );
  const totalCount = data?.pages[0]?.total ?? 0;
  const top = allContributors[0] ?? null;

  const yourRank = useMemo(() => {
    if (!profile?.user) return null;
    const gh = profile.user.githubUsername?.toLowerCase();
    const id = profile.user.id;
    const idx = allContributors.findIndex(
      (c) =>
        (gh && c.githubUsername?.toLowerCase() === gh) || c.userId === id
    );
    return idx >= 0 ? idx + 1 : null;
  }, [allContributors, profile]);

  return (
    <div className="min-h-full bg-[#0E0F10] text-white p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight">
              Leaderboard
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Top open source contributors on ossium
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
                aria-hidden
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  debouncedSearch(e.target.value);
                }}
                placeholder="Search contributors..."
                aria-label="Search contributors"
                className="w-full rounded-lg border border-neutral-800 bg-transparent py-2 pl-9 pr-3 text-sm text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-neutral-600"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-transparent px-2.5 py-1.5 text-[11px] text-neutral-400">
              <CircleDot className="size-3 text-emerald-400" aria-hidden />
              Live rankings
            </span>
          </div>
        </div>

        {/* Main + sidebar */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
          <div className="min-w-0 flex flex-col gap-4">
            {!isLoading && !isError && top ? (
              <HeroBanner
                top={top}
                total={totalCount}
                yourRank={yourRank}
              />
            ) : isLoading ? (
              <div
                className={cn(
                  ossCardVariants["banner-skeleton"],
                  "min-h-[148px] sm:min-h-[168px]"
                )}
              />
            ) : null}

            {/* Table */}
            {isError ? (
              <div className={cn(ossCardVariants.panel, "text-center py-12")}>
                <AlertCircle className="mx-auto mb-3 size-10 text-red-400" />
                <p className="text-red-300 text-sm">
                  Failed to load contributors. Please try again.
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-sm text-neutral-200 hover:bg-neutral-800 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : isLoading ? (
              <div className={cn(ossCardVariants.panel, "p-0 overflow-hidden")}>
                <TableHeader />
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 px-4 py-3 border-b border-neutral-800/50 last:border-0 animate-pulse"
                  >
                    <div className="size-8 rounded-full bg-neutral-800/60" />
                    <div className="size-9 rounded-full bg-neutral-800/60" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-32 rounded bg-neutral-800/60" />
                      <div className="h-3 w-20 rounded bg-neutral-800/40" />
                    </div>
                    <div className="hidden sm:block h-4 w-12 rounded bg-neutral-800/50" />
                  </div>
                ))}
              </div>
            ) : allContributors.length === 0 ? (
              <div className={cn(ossCardVariants.panel, "text-center py-16")}>
                <Trophy className="mx-auto mb-3 size-12 text-neutral-700" />
                <p className="text-neutral-400">No contributors found</p>
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    ossCardVariants.panel,
                    "p-0 overflow-hidden gap-0"
                  )}
                >
                  <TableHeader />
                  <div>
                    {allContributors.map((contributor, index) => (
                      <ContributorRow
                        key={`${contributor.userId}-${index}`}
                        contributor={contributor}
                        index={index}
                      />
                    ))}
                  </div>
                  <div className="px-4 py-3 text-center text-[11px] text-neutral-600 border-t border-neutral-800/60">
                    Showing {allContributors.length.toLocaleString()} of{" "}
                    {totalCount.toLocaleString()} contributors
                  </div>
                </div>

                {hasNextPage ? (
                  <div ref={loadMoreRef} className="text-center py-2">
                    {isFetchingNextPage ? (
                      <div className="inline-flex items-center gap-2 text-sm text-neutral-500">
                        <Loader2 className="size-4 animate-spin" />
                        Loading more…
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fetchNextPage()}
                        className="rounded-lg border border-neutral-800 bg-transparent px-5 py-2 text-sm text-neutral-300 hover:bg-white/[0.04] transition-colors"
                      >
                        Load more
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-center text-xs text-neutral-600 pb-2">
                    You&apos;ve reached the end of the leaderboard
                  </p>
                )}
              </>
            )}
          </div>

          {/* Right profile rail */}
          <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
            <ProfileSidebar
              profile={profile}
              yourRank={yourRank}
              total={totalCount}
              isLoading={sessionPending || (isLoggedIn && profileLoading)}
              isLoggedIn={isLoggedIn}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
