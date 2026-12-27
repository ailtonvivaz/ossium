"use client";

import Container from "@/components/ui/Container";
import DashedFrame, { DashedEdge } from "@/components/landing/DashedFrame";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import {
  OSS_PERK_CATEGORIES,
  OSS_PERKS_TOTAL,
  type OssPerk,
  type OssPerkCategory,
} from "@/lib/data/oss-perks";
import { cn } from "@/lib/utils";
import {
  ExternalLink,
  Gift,
  Search,
  Sparkles,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function faviconUrl(url: string): string {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
  } catch {
    return "/ossium_logo.webp";
  }
}

export default function OssPerksClient() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return OSS_PERK_CATEGORIES.map((cat) => {
      if (activeCategory !== "all" && cat.id !== activeCategory) {
        return { ...cat, perks: [] as OssPerk[] };
      }
      if (!q) return cat;
      const perks = cat.perks.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          domainFromUrl(p.url).toLowerCase().includes(q),
      );
      return { ...cat, perks };
    }).filter((cat) => cat.perks.length > 0);
  }, [query, activeCategory]);

  const visibleCount = useMemo(
    () => filtered.reduce((sum, c) => sum + c.perks.length, 0),
    [filtered],
  );

  return (
    <div className="min-h-screen bg-[#0E0F10] text-[#E5E5E5] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full pt-20 sm:pt-24 pb-16">
        <Container>
          {/* Hero */}
          <header className="max-w-3xl mb-8 sm:mb-10">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#09AE5B] mb-4">
              <Gift className="h-3.5 w-3.5" />
              OSS Perks
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-white">
              Free tools &amp; credits for open source
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl">
              Free tools, services, and credits offered to open-source projects
              and their maintainers.{" "}
              <span className="text-neutral-300">
                {OSS_PERKS_TOTAL} perks
              </span>{" "}
              across {OSS_PERK_CATEGORIES.length} categories.
            </p>
          </header>

          {/* Search + category chips */}
          <div className="mb-8 sm:mb-10 space-y-4">
            <div className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-neutral-500"
                aria-hidden
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search perks, companies, keywords…"
                autoComplete="off"
                spellCheck={false}
                aria-label="Search OSS perks"
                className={cn(
                  "w-full h-10 pl-10 pr-9 text-sm tracking-tight",
                  "bg-transparent text-neutral-200 placeholder:text-neutral-600",
                  "border border-neutral-800",
                  "outline-none transition-colors",
                  "focus:border-neutral-600 focus:ring-1 focus:ring-neutral-700",
                )}
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-500 hover:text-neutral-300 transition-colors"
                  aria-label="Clear search"
                >
                  <span className="block text-base leading-none">×</span>
                </button>
              ) : null}
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Perk categories"
            >
              <CategoryChip
                label="All"
                count={OSS_PERKS_TOTAL}
                active={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
              />
              {OSS_PERK_CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.title}
                  count={cat.perks.length}
                  active={activeCategory === cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                />
              ))}
            </div>

            <p className="text-xs text-neutral-500">
              Showing{" "}
              <span className="text-neutral-300 font-medium">
                {visibleCount}
              </span>{" "}
              of {OSS_PERKS_TOTAL}
              {query.trim() ? ` matching “${query.trim()}”` : ""}
            </p>
          </div>

          {/* Category sections */}
          {filtered.length === 0 ? (
            <DashedFrame>
              <div className="px-8 py-12 text-center text-sm text-neutral-500">
                No perks match your search. Try another keyword or category.
              </div>
            </DashedFrame>
          ) : (
            <div className="flex flex-col gap-10 sm:gap-12">
              {filtered.map((cat) => (
                <CategorySection key={cat.id} category={cat} />
              ))}
            </div>
          )}

          {/* Attribution */}
          <div className="mt-12 sm:mt-16">
            <DashedFrame>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-6 sm:px-8 py-6">
                <div className="flex items-start gap-3">
                  <Sparkles className="h-5 w-5 text-[#09AE5B] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Know a perk we missed?
                    </p>
                    <p className="mt-1 text-sm text-neutral-500 font-normal">
                      Upstream list lives on GitHub — contributions keep this
                      catalog fresh for maintainers.
                    </p>
                  </div>
                </div>
                <a
                  href="https://github.com/Aniket-508/awesome-oss-perks"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 shrink-0 rounded-lg bg-[#E5E5E5] text-[#0E0F10] px-4 py-2 text-sm font-medium hover:bg-[#d4d4d4] transition-colors"
                >
                  Contribute upstream
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </DashedFrame>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}

function CategoryChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
        "border border-white/10",
        active
          ? "bg-white text-[#0E0F10] border-transparent"
          : "bg-transparent text-neutral-400 hover:text-[#E5E5E5] hover:border-white/20",
      )}
    >
      {label}
      <span
        className={cn(
          "tabular-nums",
          active ? "text-neutral-600" : "text-neutral-600",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function CategorySection({ category }: { category: OssPerkCategory }) {
  return (
    <section
      id={category.id}
      aria-labelledby={`perk-cat-${category.id}`}
      className="scroll-mt-28"
    >
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h2
          id={`perk-cat-${category.id}`}
          className="text-lg sm:text-xl font-semibold tracking-tight text-white"
        >
          {category.title}
        </h2>
        <span className="text-xs text-neutral-500 tabular-nums shrink-0">
          {category.perks.length} perk
          {category.perks.length === 1 ? "" : "s"}
        </span>
      </div>

      <DashedFrame>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {category.perks.map((perk, i) => (
            <PerkCard key={`${perk.name}-${perk.url}`} perk={perk} index={i} />
          ))}
          {/*
            Fill only incomplete last-row slots per breakpoint so left/top
            dashed edges still draw when the right (or middle) cell is empty.
            Hidden at other breakpoints so we never get a full empty row.
          */}
          <LastRowFillers count={category.perks.length} />
        </div>
      </DashedFrame>
    </section>
  );
}

/**
 * Empty grid cells for incomplete last rows:
 * - sm (2-col): pad if count is odd
 * - xl (3-col): pad if count % 3 !== 0
 * Each filler only shows at its breakpoint and draws left/top edges as needed.
 */
function LastRowFillers({ count }: { count: number }) {
  const fillers: ReactNode[] = [];

  // --- sm: 2 columns ---
  if (count % 2 === 1) {
    const i = count; // next index = odd → right column of last row
    fillers.push(
      <div
        key={`fill-sm-${i}`}
        className="relative hidden sm:block xl:hidden min-h-[7.5rem] px-5 sm:px-6 py-5 sm:py-6"
        aria-hidden
      >
        <DashedEdge side="left" />
        {/* top only if this is not the first row (count >= 2 means row index >= 1) */}
        {i >= 2 ? <DashedEdge side="top" /> : null}
      </div>,
    );
  }

  // --- xl: 3 columns ---
  const rem3 = count % 3;
  if (rem3 !== 0) {
    const need = 3 - rem3;
    for (let k = 0; k < need; k++) {
      const i = count + k;
      fillers.push(
        <div
          key={`fill-xl-${i}`}
          className="relative hidden xl:block min-h-[7.5rem] px-5 sm:px-6 py-5 sm:py-6"
          aria-hidden
        >
          {i % 3 !== 0 ? <DashedEdge side="left" /> : null}
          {i >= 3 ? <DashedEdge side="top" /> : null}
        </div>,
      );
    }
  }

  return <>{fillers}</>;
}

function PerkCard({ perk, index }: { perk: OssPerk; index: number }) {
  return (
    <a
      href={perk.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group relative flex flex-col gap-3 text-left",
        "px-5 sm:px-6 py-5 sm:py-6",
        "bg-transparent transition-colors hover:bg-white/[0.02]",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-inset",
      )}
    >
      {/* Internal grid edges (real cards only) */}
      {index % 2 === 1 ? (
        <DashedEdge side="left" className="hidden sm:block xl:hidden" />
      ) : null}
      {index % 3 !== 0 ? (
        <DashedEdge side="left" className="hidden xl:block" />
      ) : null}
      {index >= 2 ? (
        <DashedEdge side="top" className="hidden sm:block xl:hidden" />
      ) : null}
      {index >= 3 ? (
        <DashedEdge side="top" className="hidden xl:block" />
      ) : null}
      {index > 0 ? <DashedEdge side="top" className="sm:hidden" /> : null}

      <div className="flex w-full items-center gap-3">
        <span className="flex size-9 sm:size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/[0.04]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={faviconUrl(perk.url)}
            alt=""
            width={24}
            height={24}
            className="size-5 object-contain"
            loading="lazy"
          />
        </span>
        <div className="min-w-0 flex flex-col justify-center gap-0.5 flex-1">
          <span className="inline-flex items-center gap-1.5 text-base sm:text-[17px] font-semibold leading-snug text-white group-hover:text-white truncate">
            <span className="truncate">{perk.name}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          </span>
          <span className="text-[12px] sm:text-[13px] font-normal text-neutral-500 truncate">
            {domainFromUrl(perk.url)}
          </span>
        </div>
      </div>

      <p className="text-sm font-normal leading-relaxed text-neutral-400 line-clamp-4">
        {perk.description}
      </p>
    </a>
  );
}
