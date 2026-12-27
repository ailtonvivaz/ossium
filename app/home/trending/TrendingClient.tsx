"use client";

import Select from "@/components/ui/Select";
import { BadgeCheck } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

interface Repo {
  name: string;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  issues_count: number;
  prs_count: number;
  imgUrl?: string;
  popularity?: "legendary" | "famous" | "popular" | "rising";
  githubUrl?: string;
  owner?: { avatar_url: string };
  html_url?: string;
  description?: string | null;
  pushed_at?: string | null;
  updated_at?: string | null;
}

type ColumnKey = keyof Pick<
  Repo,
  "language" | "topics" | "popularity"
>;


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
  n >= 1e6
    ? `${(n / 1e6).toFixed(1)}M`
    : n >= 1e3
      ? `${(n / 1e3).toFixed(1)}k`
      : n.toString();

const formatCount = (n?: number) =>
  typeof n === "number" ? n.toLocaleString("en-US") : "0";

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

const renderCell = (record: Repo, key: ColumnKey) => {
  const value = record[key];

  switch (key) {
    case "language": {
      if (!value) return null;
      const colorClass =
        LANGUAGE_COLORS[value as keyof typeof LANGUAGE_COLORS] ||
        LANGUAGE_COLORS.default;
      return (
        <span
          className={`capitalize whitespace-nowrap font-semibold text-xs w-fit px-2.5 py-1 rounded-md border transition-all duration-200 hover:scale-105 hover:shadow-sm ${colorClass}`}
        >
          {value}
        </span>
      );
    }

    case "popularity":
      return (
        <span
          className={`capitalize font-semibold w-fit text-xs px-2 py-1 rounded-md ${
            value === "legendary"
              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-400/20"
              : value === "famous"
                ? "bg-purple-500/10 text-purple-400 border border-purple-400/20"
                : value === "popular"
                  ? "bg-sky-500/10 text-sky-400 border border-sky-400/20"
                  : "bg-green-500/10 text-green-400 border border-green-400/20"
          }`}
        >
          {value ?? "-"}
        </span>
      );

    case "topics":
      if (Array.isArray(value) && value.length > 0) {
        return (
          <>
            {value.slice(0, 3).map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="bg-neutral-800/50 text-xs text-neutral-300 px-2 py-1 rounded-sm border border-neutral-700/30 font-medium hover:bg-neutral-700/50 transition-colors"
              >
                {tag}
              </span>
            ))}
          </>
        );
      }
      return null;

    default:
      return null;
  }
};

export default function Page() {
  const [isLoading, setIsLoading] = useState(true);
  const [fetchedData, setFetchedData] = useState<Repo[]>([]);
  const [query, setQuery] = useState<string>("");
  const [language, setLanguage] = useState("");
  const [popularity, setPopularity] = useState("");

  const handleRepoRedirect = (repoLink?: string) => {
    if (repoLink) {
      window.open(repoLink, "_blank", "noopener,noreferrer");
    }
  };

  useEffect(() => {
    let ignore = false;
    const fetchTrendingGithubData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch("/api/githubTrending");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        const items = data?.items || [];

        const processed = items.map(
          (repo: Repo & {
            description?: string | null;
            pushed_at?: string;
            updated_at?: string;
            issues_count?: number;
            prs_count?: number;
          }) => {
            const stars = repo.stargazers_count || 0;
            const popularity =
              stars >= 50000
                ? "legendary"
                : stars >= 10000
                  ? "famous"
                  : stars >= 1000
                    ? "popular"
                    : "rising";

            return {
              name: repo.name,
              language: repo.language,
              topics: repo.topics,
              stargazers_count: stars,
              forks_count: repo.forks_count,
              issues_count: Number(repo.issues_count) || 0,
              prs_count: Number(repo.prs_count) || 0,
              imgUrl: repo.owner?.avatar_url,
              popularity,
              githubUrl: repo.html_url,
              description: repo.description ?? null,
              pushed_at: repo.pushed_at ?? null,
              updated_at: repo.updated_at ?? null,
            } satisfies Repo;
          }
        );

        if (!ignore) {
          setFetchedData(processed);
        }
      } catch (err) {
        if (!ignore) console.error("Fetch failed:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };
    fetchTrendingGithubData();
    return () => {
      ignore = true;
    };
  }, []);

  const filteredData = useMemo(() => {
    if (!fetchedData.length) return [];
    const q = query.toLowerCase().trim();
    return fetchedData.filter((r) => {
      const matchesQuery =
        r.name.toLowerCase().includes(q) ||
        r.language?.toLowerCase().includes(q) ||
        r.popularity?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.topics?.some((t) => t.toLowerCase().includes(q)) ||
        formatNumber(r.stargazers_count).toLowerCase().includes(q) ||
        formatNumber(r.issues_count).toLowerCase().includes(q) ||
        formatNumber(r.prs_count).toLowerCase().includes(q);
      const matchesLang =
        language === "" || r.language?.toLowerCase() === language;
      const matchesPop = popularity === "" || r.popularity === popularity;
      return matchesQuery && matchesLang && matchesPop;
    });
  }, [query, language, popularity, fetchedData]);

  return (
    <main className="relative w-full min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full z-10 mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex flex-col w-full gap-5">
            <div className="text-2xl sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
              <span className="bg-gradient-to-r space-x-2 text-white/90">
                <span>Trending</span>
                <span>50</span>
              </span>
            </div>
            <div className="relative w-full max-w-68">
              <svg
                className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 font-medium text-neutral-500 pointer-events-none"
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
                placeholder="Trending GitHub projects this month"
                aria-label="Search repositories"
                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
                style={{
                  borderImage:
                    "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
                }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              options={Array.from(
                new Set(fetchedData.map((r) => r.language).filter(Boolean))
              ).map((lang) => ({ value: lang!.toLowerCase(), label: lang! }))}
              placeholder="All Languages"
            />

            <Select
              value={popularity}
              onChange={(e) => setPopularity(e.target.value)}
              options={[
                { value: "legendary", label: "Legendary" },
                { value: "famous", label: "Famous" },
                { value: "popular", label: "Popular" },
                { value: "rising", label: "Rising" },
              ]}
              placeholder="All Popularity"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: 9 }).map((_, idx) => (
            <RepoCardSkeleton key={idx} />
          ))}
        </div>
      ) : filteredData.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filteredData.map((record, idx) => {
            const logoSrc = record.imgUrl
              ? `${record.imgUrl}${record.imgUrl.includes("?") ? "&" : "?"}s=128`
              : "";

            return (
              <article
                key={record.githubUrl || `${record.name}-${idx}`}
                onClick={() => handleRepoRedirect(record.githubUrl)}
                className="outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu cursor-pointer hover:bg-[#1A1A1A] min-h-[220px]"
              >
                <div className="relative z-[2] flex items-start gap-3 w-full">
                  {logoSrc ? (
                    <Image
                      src={logoSrc}
                      alt={`${record.name || "repo"} avatar`}
                      width={56}
                      height={56}
                      className="size-14 rounded-lg shrink-0"
                      unoptimized
                    />
                  ) : null}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-white text-base truncate flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{record.name || "Unknown"}</span>
                      <BadgeCheck
                        size={16}
                        className="text-green-500 shrink-0"
                        aria-hidden="true"
                      />
                    </h3>
                    {record.description ? (
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                        {record.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="relative z-[2] flex flex-wrap items-center gap-2">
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
      ) : (
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <p className="text-neutral-400 font-medium text-base mb-2">
            No trending repositories found
          </p>
          <p className="text-sm text-neutral-500">
            Try adjusting your filters or check back later
          </p>
        </div>
      )}
    </main>
  );
}
