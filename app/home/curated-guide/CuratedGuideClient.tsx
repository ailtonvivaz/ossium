"use client";

import {
  ArrowUpRight,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  countCategoryRepos,
  curatedGuide,
  type CuratedCategory,
  type CuratedRepo,
} from "@/lib/data/curated-guide";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaSecondaryClassSm,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";

const CATEGORY_ACCENTS = [
  "text-sky-400 border-sky-400/25 bg-sky-500/10",
  "text-violet-400 border-violet-400/25 bg-violet-500/10",
  "text-emerald-400 border-emerald-400/25 bg-emerald-500/10",
  "text-amber-400 border-amber-400/25 bg-amber-500/10",
  "text-rose-400 border-rose-400/25 bg-rose-500/10",
  "text-cyan-400 border-cyan-400/25 bg-cyan-500/10",
  "text-fuchsia-400 border-fuchsia-400/25 bg-fuchsia-500/10",
  "text-orange-400 border-orange-400/25 bg-orange-500/10",
  "text-lime-400 border-lime-400/25 bg-lime-500/10",
  "text-indigo-400 border-indigo-400/25 bg-indigo-500/10",
];

function accentFor(index: number) {
  return CATEGORY_ACCENTS[index % CATEGORY_ACCENTS.length];
}

function matchesQuery(repo: CuratedRepo, q: string) {
  if (!q) return true;
  return (
    repo.name.toLowerCase().includes(q) ||
    repo.fullName.toLowerCase().includes(q) ||
    repo.description.toLowerCase().includes(q) ||
    repo.owner.toLowerCase().includes(q)
  );
}

export default function CuratedGuideClient() {
  const [query, setQuery] = useState("");
  /** Empty set = show all categories. Multi-select filter (toggle on/off). */
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    () => new Set(),
  );

  const debouncedQ = useDebounced(query, 200);
  const q = debouncedQ.toLowerCase().trim();
  const hasCategoryFilter = selectedCategories.size > 0;

  const filteredCategories = useMemo(() => {
    return curatedGuide.categories
      .filter((cat) => !hasCategoryFilter || selectedCategories.has(cat.id))
      .map((cat) => filterCategory(cat, q))
      .filter((cat) => countCategoryRepos(cat) > 0);
  }, [q, selectedCategories, hasCategoryFilter]);

  const clearCategories = useCallback(() => {
    setSelectedCategories(new Set());
  }, []);

  const toggleCategory = useCallback((id: string) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full z-10 mb-6">
        <div className="flex flex-col gap-3 w-full max-w-3xl">
          <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl font-medium leading-[110%]">
            <BookOpen className="w-7 h-7 sm:w-8 sm:h-8 text-neutral-400 shrink-0" />
            <span className="text-white/90">
              The Developer&apos;s Curated Guide
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
          <div className="relative w-full max-w-88">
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
              placeholder="Search repos, owners, topics..."
              aria-label="Search curated repositories"
              className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
              style={{
                borderImage:
                  "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
              }}
            />
          </div>
        </div>

        {/* Category multi-select filters (no scroll) */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={clearCategories}
            aria-pressed={!hasCategoryFilter}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 h-8 text-xs font-medium transition-colors",
              !hasCategoryFilter
                ? "bg-[#E5E5E5] text-black border-transparent"
                : "bg-[#242424] text-neutral-300 border-neutral-800 hover:bg-[#2e2e2e]",
            )}
          >
            <LayoutGrid size={12} />
            All
          </button>
          {curatedGuide.categories.map((cat) => {
            const count = countCategoryRepos(cat);
            const selected = selectedCategories.has(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                aria-pressed={selected}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 h-8 text-xs font-medium transition-colors max-w-[16rem]",
                  selected
                    ? "bg-[#E5E5E5] text-black border-transparent"
                    : "border border-neutral-800 bg-[#242424] text-neutral-300 hover:bg-[#2e2e2e]",
                )}
                title={
                  selected
                    ? `Remove filter: ${cat.title}`
                    : `Filter by ${cat.title}`
                }
              >
                <span className="truncate">{cat.title}</span>
                <span
                  className={cn(
                    "tabular-nums rounded-full px-1.5 py-0.5 text-[10px]",
                    selected
                      ? "bg-black/10 text-black/70"
                      : "bg-white/10 text-neutral-500",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-neutral-600" />
          <p className="text-neutral-400 font-medium text-base mb-2">
            No repositories found
          </p>
          <p className="text-sm text-neutral-500">
            Try another search or pick a different category
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredCategories.map((cat, catIndex) => (
            <CategorySection
              key={cat.id}
              category={cat}
              accentIndex={
                curatedGuide.categories.findIndex((c) => c.id === cat.id) >= 0
                  ? curatedGuide.categories.findIndex((c) => c.id === cat.id)
                  : catIndex
              }
            />
          ))}
        </div>
      )}

    </div>
  );
}

function filterCategory(cat: CuratedCategory, q: string): CuratedCategory {
  if (!q) return cat;
  return {
    ...cat,
    repos: cat.repos.filter((r) => matchesQuery(r, q)),
    subs: cat.subs
      .map((s) => ({
        ...s,
        repos: s.repos.filter((r) => matchesQuery(r, q)),
      }))
      .filter((s) => s.repos.length > 0),
  };
}

function CategorySection({
  category,
  accentIndex,
}: {
  category: CuratedCategory;
  accentIndex: number;
}) {
  const total = countCategoryRepos(category);
  const accent = accentFor(accentIndex);

  return (
    <section
      id={`cat-${category.id}`}
      className="scroll-mt-24 space-y-4"
      aria-labelledby={`heading-${category.id}`}
    >
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2
            id={`heading-${category.id}`}
            className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2"
          >
            <span
              className={cn(
                "inline-flex size-2 rounded-full shrink-0",
                accent.includes("sky")
                  ? "bg-sky-400"
                  : accent.includes("violet")
                    ? "bg-violet-400"
                    : accent.includes("emerald")
                      ? "bg-emerald-400"
                      : accent.includes("amber")
                        ? "bg-amber-400"
                        : accent.includes("rose")
                          ? "bg-rose-400"
                          : accent.includes("cyan")
                            ? "bg-cyan-400"
                            : accent.includes("fuchsia")
                              ? "bg-fuchsia-400"
                              : accent.includes("orange")
                                ? "bg-orange-400"
                                : accent.includes("lime")
                                  ? "bg-lime-400"
                                  : "bg-indigo-400",
              )}
              aria-hidden
            />
            {category.title}
          </h2>
          {category.description ? (
            <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
              {category.description}
            </p>
          ) : null}
        </div>
        <span className="text-xs text-neutral-500 tabular-nums shrink-0">
          {total} repo{total !== 1 ? "s" : ""}
        </span>
      </div>

      {category.repos.length > 0 ? (
        <RepoGrid repos={category.repos} keyPrefix={`${category.id}:root`} />
      ) : null}

      {category.subs.map((sub) => (
        <div key={`${category.id}:${sub.id}`} className="space-y-3 pt-1">
          <h3 className="text-sm font-medium text-neutral-300 flex items-center gap-2">
            <span className="text-neutral-600">/</span>
            {sub.title}
            <span className="text-[11px] text-neutral-600 tabular-nums font-normal">
              {sub.repos.length}
            </span>
          </h3>
          <RepoGrid
            repos={sub.repos}
            keyPrefix={`${category.id}:${sub.id}`}
          />
        </div>
      ))}
    </section>
  );
}

function RepoGrid({
  repos,
  keyPrefix,
}: {
  repos: CuratedRepo[];
  keyPrefix: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {repos.map((repo, index) => (
        <RepoCard
          key={`${keyPrefix}:${repo.fullName.toLowerCase()}:${index}`}
          repo={repo}
        />
      ))}
    </div>
  );
}

function RepoCard({ repo }: { repo: CuratedRepo }) {
  const logoSrc = `${repo.logo}${repo.logo.includes("?") ? "&" : "?"}s=128`;
  const detailHref = `/home/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}`;

  return (
    <article
      className={cn(
        ossCardVariants.clickable,
        "min-h-[140px] p-4 gap-3",
      )}
    >
      <div className="relative z-[2] flex items-start gap-3 w-full">
        <div className="relative size-11 sm:size-12 shrink-0 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
          <Image
            src={logoSrc}
            alt=""
            fill
            className="object-cover"
            sizes="48px"
            unoptimized
          />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-medium text-white text-sm truncate leading-snug">
            {repo.name}
          </h4>
          <p className="text-[11px] text-neutral-600 truncate mt-0.5">
            {repo.fullName}
          </p>
        </div>
      </div>

      {repo.description ? (
        <p className="relative z-[2] text-xs text-neutral-400 line-clamp-2 leading-relaxed">
          {repo.description}
        </p>
      ) : (
        <p className="relative z-[2] text-xs text-neutral-600">
          Open-source repository on GitHub
        </p>
      )}

      <div className="relative z-[2] flex flex-wrap items-center gap-2 mt-auto pt-1">
        <Link
          href={detailHref}
          className={cn(ctaSecondaryClassSm, "text-[11px] h-7 px-2.5")}
          style={ctaSecondaryStyle}
          onClick={(e) => e.stopPropagation()}
        >
          View on ossium
        </Link>
        <a
          href={repo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-300 transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          GitHub
          <ArrowUpRight size={12} />
        </a>
      </div>
    </article>
  );
}

function useDebounced(value: string, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
