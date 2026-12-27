"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronRight as Arrow,
  LayoutGrid,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import alternatives from "@/data/oss-alternatives.json";

interface OSSAlternativesEntry {
  proprietaryName: string;
  proprietaryUrl: string;
  category: string;
  alternatives: { name: string; description: string; iconPath: string }[];
}

const data = alternatives as OSSAlternativesEntry[];

const ITEMS_PER_PAGE = 18;

const CAT_CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-3 h-8 text-xs font-medium transition-colors max-w-[16rem]";
const CAT_CHIP_ON = "bg-[#E5E5E5] text-black border-transparent";
const CAT_CHIP_OFF =
  "border border-neutral-800 bg-[#242424] text-neutral-300 hover:bg-[#2e2e2e]";

const categories = Array.from(new Set(data.map((d) => d.category)));

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function OSSAlternativesClient() {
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
      const q = debouncedQuery.trim().toLowerCase();
      result = result.filter(
        (d) =>
          d.proprietaryName.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.alternatives.some((a) => a.name.toLowerCase().includes(q))
      );
    }
    return result;
  }, [debouncedQuery, activeCategory]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, safePage]);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full mb-6">
        <div className="flex flex-col gap-5 w-full">
          <div className="text-2xl sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
            <span>OSS Alternatives</span>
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
              placeholder="Search proprietary software..."
              aria-label="Search proprietary software"
              className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
              style={{
                borderImage:
                  "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
              }}
            />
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
                onClick={() => {
                  setActiveCategory(selected ? null : cat);
                  setCurrentPage(1);
                }}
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

        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-500">
            {filtered.length} proprietary product
            {filtered.length === 1 ? "" : "s"}
          </span>
          {activeCategory ? (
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
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <p className="text-neutral-400 font-medium text-base mb-2">
            No results found
          </p>
          <p className="text-sm text-neutral-500 mb-4">
            Try adjusting your search or filters
          </p>
          {(activeCategory || query.trim()) && (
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
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {paginated.map((entry) => {
              const slug = slugify(entry.proprietaryName);
              const altCount = entry.alternatives.length;
              const topAlts = entry.alternatives.slice(0, 4);

              return (
                <Link
                  key={slug}
                  href={`/home/oss-alternatives/${slug}`}
                  className="outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu hover:bg-[#1A1A1A] min-h-[220px]"
                >
                  <div className="relative z-[2] flex items-start gap-2 w-full">
                    <h3 className="font-medium text-white text-base sm:text-lg flex-1 min-w-0">
                      {entry.proprietaryName}
                    </h3>
                    <Arrow
                      size={14}
                      className="shrink-0 text-neutral-600 group-hover:text-neutral-300 transition mt-0.5"
                    />
                  </div>

                  <div className="relative z-[2]">
                    <span className="capitalize font-semibold text-[11px] w-fit px-2.5 py-1 rounded-md border bg-neutral-500/10 text-neutral-400 border-neutral-400/20">
                      {entry.category}
                    </span>
                  </div>

                  {topAlts[0]?.description && (
                    <p
                      className="relative z-[2] text-sm text-neutral-400 line-clamp-2 leading-7"

                    >
                      {topAlts[0].description}
                    </p>
                  )}

                  <div className="relative z-[2] flex items-center gap-2 mt-auto">
                    <div className="flex items-center -space-x-2">
                      {topAlts.map((alt) => (
                        <div
                          key={alt.name}
                          className="relative size-8 shrink-0 overflow-hidden rounded-full bg-neutral-900 border-2 border-[lab(6.49385%_0_0)] group-hover:border-[#1A1A1A] transition"
                          title={alt.name}
                        >
                          {alt.iconPath ? (
                            <Image
                              src={alt.iconPath}
                              alt={alt.name}
                              fill
                              className="object-cover"
                              sizes="32px"
                            />
                          ) : (
                            <div className="flex items-center justify-center size-full text-[10px] text-neutral-500 font-medium">
                              {alt.name.slice(0, 2)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <span className="text-[11px] text-neutral-500 group-hover:text-neutral-300 transition">
                      view all {altCount}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4 py-8">
            <button
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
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
              onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage >= totalPages}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
