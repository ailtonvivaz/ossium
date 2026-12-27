"use client";

import { Github } from "@/components/brand-icons";
import { ArrowUpRight, ChevronDown, LayoutGrid, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import projects from "@/data/selfhost-projects.json";

function refUrl(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "ossium.in");
    u.searchParams.set("utm_medium", "referral");
    return u.href;
  } catch {
    return url;
  }
}

interface SelfhostProject {
  name: string;
  slug: string;
  description: string;
  category: string;
  websiteUrl: string;
  sourceCodeUrl: string | null;
  demoUrl: string | null;
  iconPath: string;
  license: string;
}

const data = projects as SelfhostProject[];

const ITEMS_PER_PAGE = 18;

const CAT_CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-3 h-8 text-xs font-medium transition-colors max-w-[16rem]";
const CAT_CHIP_ON = "bg-[#E5E5E5] text-black border-transparent";
const CAT_CHIP_OFF =
  "border border-neutral-800 bg-[#242424] text-neutral-300 hover:bg-[#2e2e2e]";

const categories = Array.from(new Set(data.map((d) => d.category))).sort();

function IconImg({
  src,
  alt,
  fallback,
  className,
}: {
  src: string;
  alt: string;
  fallback: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);
  if (errored || !src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-neutral-800 border border-neutral-700/50 text-xs text-neutral-500 font-medium",
          className
        )}
      >
        {fallback}
      </div>
    );
  }
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes="48px"
        onError={() => setErrored(true)}
      />
    </div>
  );
}

export default function SelfhostProjectsClient() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllCats, setShowAllCats] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSearchRef = useRef(debouncedQuery);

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

  const filtered = useMemo(() => {
    let result = data;
    if (activeCategory) {
      result = result.filter((d) => d.category === activeCategory);
    }
    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase();
      result = result.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          (d.license && d.license.toLowerCase().includes(q))
      );
    }
    return result;
  }, [debouncedQuery, activeCategory]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, safePage]);

  const goToPage = useCallback(
    (page: number) => setCurrentPage(Math.max(1, Math.min(page, totalPages))),
    [totalPages]
  );

  const toggleCategory = useCallback((cat: string) => {
    setActiveCategory((prev) => (prev === cat ? null : cat));
    setCurrentPage(1);
  }, []);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex flex-col gap-5 w-full">
            <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
              <span>Selfhost</span>
              <span>Projects</span>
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
                placeholder="Search selfhost projects..."
                aria-label="Search selfhost projects"
                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
                style={{
                  borderImage:
                    "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
                }}
              />
            </div>
          </div>
          <div className="text-xs text-neutral-500 shrink-0 pt-1">
            {filtered.length} project{filtered.length === 1 ? "" : "s"}
          </div>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => {
              setActiveCategory(null);
              setCurrentPage(1);
            }}
            aria-pressed={activeCategory === null}
            className={cn(
              CAT_CHIP_BASE,
              activeCategory === null ? CAT_CHIP_ON : CAT_CHIP_OFF
            )}
          >
            <LayoutGrid size={12} />
            All
          </button>
          {categories.slice(0, showAllCats ? undefined : 10).map((cat) => {
            const selected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                title={selected ? `Remove filter: ${cat}` : `Filter by ${cat}`}
                onClick={() => toggleCategory(cat)}
                aria-pressed={selected}
                className={cn(
                  CAT_CHIP_BASE,
                  selected ? CAT_CHIP_ON : CAT_CHIP_OFF
                )}
              >
                <span className="truncate">{cat}</span>
              </button>
            );
          })}
          {!showAllCats && categories.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAllCats(true)}
              className={cn(CAT_CHIP_BASE, CAT_CHIP_OFF)}
            >
              <span className="truncate">+{categories.length - 10} more</span>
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

        {(activeCategory || debouncedQuery.trim()) && (
          <div className="flex flex-wrap items-center gap-2">
            {activeCategory && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(null);
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-sm bg-neutral-800/60 border border-neutral-700/40 px-2 py-0.5 text-xs text-neutral-300 hover:border-neutral-600 transition"
              >
                {activeCategory}
                <X size={11} className="text-neutral-500" />
              </button>
            )}
            {debouncedQuery.trim() && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setDebouncedQuery("");
                  lastSearchRef.current = "";
                  setCurrentPage(1);
                }}
                className="text-xs text-neutral-500 hover:text-neutral-300 underline underline-offset-2 transition"
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </div>

      {pageItems.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {pageItems.map((project) => (
              <article
                key={project.slug}
                className="outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu hover:bg-[#1A1A1A] min-h-[220px]"
              >
                <div className="relative z-[2] flex items-center gap-3 w-full pr-10">
                  <IconImg
                    src={project.iconPath}
                    alt={`${project.name} icon`}
                    fallback={project.name.slice(0, 2).toUpperCase()}
                    className="size-12 sm:size-14 shrink-0 rounded-lg"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
                    <h3 className="font-medium text-white text-base sm:text-lg truncate flex items-center gap-1.5 min-w-0 leading-snug">
                      <span className="truncate">{project.name}</span>
                    </h3>
                    {project.license && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded border bg-neutral-500/10 text-neutral-400 border-neutral-400/20 w-fit">
                        {project.license}
                      </span>
                    )}
                  </div>
                </div>

                <p
                  className="relative z-[2] text-sm text-neutral-400 line-clamp-2 leading-7"

                >
                  {project.description}
                </p>

                <div className="relative z-[2] flex flex-wrap items-center gap-2">
                  <span className="capitalize font-semibold text-xs w-fit px-2.5 py-1 rounded-md border bg-neutral-500/10 text-neutral-400 border-neutral-400/20">
                    {project.category}
                  </span>
                </div>

                <ul className="relative z-[2] flex flex-col gap-y-1.5 w-full">
                  {project.websiteUrl && (
                    <li className="flex items-center gap-2 text-xs text-neutral-400">
                      <ArrowUpRight size={12} className="shrink-0 text-neutral-500" />
                      <a
                        href={refUrl(project.websiteUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-neutral-200 transition truncate"
                      >
                        {project.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                      </a>
                    </li>
                  )}
                  {project.sourceCodeUrl && (
                    <li className="flex items-center gap-2 text-xs text-neutral-400">
                      <Github size={12} className="shrink-0 text-neutral-500" />
                      <a
                        href={refUrl(project.sourceCodeUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-neutral-200 transition truncate"
                      >
                        {project.sourceCodeUrl.replace("https://github.com/", "")}
                      </a>
                    </li>
                  )}
                </ul>

                <div className="relative z-[2] flex items-center gap-2 mt-auto pt-3 border-t border-neutral-800/40 w-full">
                  {project.websiteUrl && (
                    <a
                      href={refUrl(project.websiteUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-[#242424] px-4 text-[12px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                    >
                      <ArrowUpRight size={12} className="mr-1.5" />
                      Website
                    </a>
                  )}
                  {project.sourceCodeUrl && (
                    <a
                      href={refUrl(project.sourceCodeUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-[#242424] px-4 text-[12px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                    >
                      <Github size={12} className="mr-1.5" />
                      Source
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-center gap-4 py-8">
            <button
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage <= 1}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Previous
            </button>
            <span className="text-sm text-neutral-400 tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage >= totalPages}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </>
      ) : (
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <p className="text-neutral-400 font-medium text-base mb-2">
            No projects found
          </p>
          <p className="text-sm text-neutral-500 mb-4">
            Try adjusting your search or filters
          </p>
          {(activeCategory || debouncedQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                lastSearchRef.current = "";
                setActiveCategory(null);
                setCurrentPage(1);
              }}
              className="text-xs text-neutral-300 underline underline-offset-2 hover:text-white transition"
            >
              Reset search &amp; filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
