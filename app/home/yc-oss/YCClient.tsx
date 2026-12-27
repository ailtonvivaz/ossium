'use client';

import Select from "@/components/ui/Select";
import { BadgeCheck, Building2, ChevronLeft, ChevronRight, ExternalLink, MapPin, Users } from 'lucide-react';
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const ITEMS_PER_PAGE = 30;

/** Same card chrome as home / trending (inlined so Tailwind scans classes). */
const YC_CARD =
  "outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu hover:bg-[#1A1A1A] min-h-[260px] h-[260px] overflow-hidden";

const YC_CARD_SKELETON =
  "outline outline-1 outline-transparent relative flex flex-col gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] animate-pulse min-h-[260px]";

interface YCCompany {
    id: number;
    name: string;
    slug: string;
    former_names?: string[];
    small_logo_thumb_url: string;
    website: string;
    all_locations: string;
    long_description?: string;
    one_liner: string;
    team_size: number;
    industry?: string;
    subindustry?: string;
    tags: string[];
    tags_highlighted?: string[];
    batch: string;
    url: string;
    isHiring: boolean;
    nonprofit?: boolean;
    top_company?: boolean;
    stage?: string;
    industries?: string[];
    regions?: string[];
    status?: string;
    launched_at?: number;
    app_video_public?: boolean;
    demo_day_video_public?: boolean;
    app_answers?: unknown;
    question_answers?: boolean;
    api?: string;
}

// Type guard to validate YCCompany structure
const isValidYCCompany = (item: unknown): item is YCCompany => {
    if (typeof item !== 'object' || item === null) {
        return false;
    }

    const obj = item as Record<string, unknown>;

    return (
        typeof obj.id === 'number' &&
        typeof obj.name === 'string' &&
        typeof obj.slug === 'string' &&
        typeof obj.url === 'string' &&
        typeof obj.batch === 'string'
    );
};

const formatNumber = (n: number) =>
    n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` :
        n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` :
            n.toString();

export default function YCClient() {
    const [companies, setCompanies] = useState<YCCompany[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [batchFilter, setBatchFilter] = useState<string[]>([]);
    const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);
    const [stage, setStage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const batchDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let ignore = false;
        const fetchYCData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const res = await fetch('https://yc-oss.github.io/api/tags/open-source.json');
                if (!res.ok) {
                    throw new Error(`Failed to fetch: ${res.status} ${res.statusText}`);
                }
                const data = await res.json();

                // Validate response is an array
                if (!Array.isArray(data)) {
                    throw new Error('Invalid response format: expected an array');
                }

                // Filter and validate company data
                const validCompanies = data.filter(isValidYCCompany);

                if (validCompanies.length === 0 && data.length > 0) {
                    throw new Error('No valid companies found in response');
                }

                if (!ignore) {
                    setCompanies(validCompanies);
                }
            } catch (err) {
                if (!ignore) {
                    const errorMessage = err instanceof Error ? err.message : 'Failed to load Y Combinator companies';
                    setError(errorMessage);
                    console.error('Fetch failed:', err);
                }
            } finally {
                if (!ignore) setIsLoading(false);
            }
        };
        fetchYCData();
        return () => {
            ignore = true;
        };
    }, []);

   const allBatches = useMemo(() => {
  const batches = new Set<string>();
  companies.forEach(c => c.batch && batches.add(c.batch));

  const SEASON_ORDER: Record<string, number> = {
    Spring: 1, Summer: 2, Fall: 3, Winter: 4,
  };

  return Array.from(batches).sort((a, b) => {
    // Parse "Summer 2025" → { season: "Summer", year: 2025 }
    const [aSeason, aYear] = a.split(' ');
    const [bSeason, bYear] = b.split(' ');

    const yearDiff = parseInt(bYear, 10) - parseInt(aYear, 10);
    if (yearDiff !== 0) return yearDiff; // newer year first

    return (SEASON_ORDER[bSeason] ?? 0) - (SEASON_ORDER[aSeason] ?? 0); // later season first
  });
}, [companies]);

    const allStages = useMemo(() => {
        const stages = new Set<string>();
        companies.forEach(c => c.stage && stages.add(c.stage));
        return Array.from(stages).sort();
    }, [companies]);

    const filteredCompanies = useMemo(() => {
        const q = query.toLowerCase().trim();
        return companies.filter((company) => {
            const matchesQuery =
                company.name.toLowerCase().includes(q) ||
                company.one_liner?.toLowerCase().includes(q) ||
                company.tags?.some((t) => t.toLowerCase().includes(q)) ||
                company.all_locations?.toLowerCase().includes(q);
            const matchesBatch =
                batchFilter.length === 0 || batchFilter.includes(company.batch);
            const matchesStage = stage === "" || company.stage === stage;
            return matchesQuery && matchesBatch && matchesStage;
        });
    }, [query, batchFilter, stage, companies]);

    const handleBatchToggle = (value: string) => {
        setBatchFilter((prev) =>
            prev.includes(value) ? prev.filter((b) => b !== value) : [...prev, value]
        );
        setCurrentPage(1);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                batchDropdownRef.current &&
                !batchDropdownRef.current.contains(event.target as Node)
            ) {
                setBatchDropdownOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setBatchDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedCompanies = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredCompanies.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredCompanies, safePage]);

    const goToPage = (page: number) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    };

    return (
        <main className="relative w-full min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
            <div className="flex flex-col gap-5 w-full z-10 mb-8">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex flex-col w-full gap-5">
                        <div className="text-2xl sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
                            <span className="bg-gradient-to-r space-x-2 text-white/90">
                                <span>  <span className="text-white bg-orange-500 text-xl sm:text-2xl md:text-3xl px-1.5 sm:px-3">Y</span> Combinator</span>
                                <span>Open Source</span>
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
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Search YC open source companies..."
                                aria-label="Search companies"
                                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
                                style={{
                                    borderImage:
                                        "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
                                }}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative" ref={batchDropdownRef}>
                            <button
                                className="bg-neutral-800/50 border border-neutral-700/50 px-4 py-2 text-neutral-300 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-500/50 focus:ring-offset-0 transition flex items-center gap-2 min-w-35 justify-between w-full sm:w-auto"
                                onClick={() => setBatchDropdownOpen((open) => !open)}
                                type="button"
                                title="Filter by YC batch"
                                aria-expanded={batchDropdownOpen}
                                aria-controls="yc-batch-options"
                            >
                                <span>
                                    {batchFilter.length === 0
                                        ? 'All Batches'
                                        : `${batchFilter.length} Batch${batchFilter.length > 1 ? 'es' : ''}`}
                                </span>
                                <svg
                                    className={`w-4 h-4 transition-transform ${batchDropdownOpen ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 9l-7 7-7-7"
                                    />
                                </svg>
                            </button>
                            {batchDropdownOpen && (
                                <div
                                    id="yc-batch-options"
                                    role="group"
                                    aria-label="YC batches"
                                    className="absolute top-full left-0 mt-1 bg-[#181819] border border-neutral-700/50 rounded-lg shadow-xl z-50 min-w-50 max-h-75 overflow-y-auto"
                                >
                                    <div className="p-2">
                                        {allBatches.map((b) => (
                                            <label
                                                key={b}
                                                className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-800/50 cursor-pointer transition text-sm"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={batchFilter.includes(b)}
                                                    onChange={() => handleBatchToggle(b)}
                                                    className="w-4 h-4 accent-orange-500"
                                                />
                                                <span className="text-neutral-300">{b}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <Select
                            value={stage}
                            onChange={(e) => {
                                setStage(e.target.value);
                                setCurrentPage(1);
                            }}
                            options={allStages.map((s) => ({ value: s, label: s }))}
                            placeholder="All Stages"
                        />
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                    {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className={YC_CARD_SKELETON}>
                            <div className="relative z-[2] flex items-start gap-3">
                                <div className="w-14 h-14 bg-neutral-800/50 rounded-lg shrink-0" />
                                <div className="flex-1 min-w-0 space-y-2">
                                    <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                                    <div className="h-3 bg-neutral-800/50 rounded w-full" />
                                </div>
                            </div>

                            <div className="relative z-[2] flex flex-wrap items-center gap-2">
                                <div className="h-6 bg-neutral-800/50 rounded w-20" />
                                <div className="h-6 bg-neutral-800/50 rounded w-16" />
                            </div>

                            <div className="relative z-[2] flex flex-wrap gap-1">
                                <div className="h-5 bg-neutral-800/50 rounded w-16" />
                                <div className="h-5 bg-neutral-800/50 rounded w-20" />
                            </div>

                            <div className="relative z-[2] mt-auto flex items-center justify-between pt-2 border-t border-neutral-800/50">
                                <div className="h-4 bg-neutral-800/50 rounded w-20" />
                                <div className="h-4 bg-neutral-800/50 rounded w-16" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-red-800/50 rounded">
                    <svg
                        className="w-12 h-12 mx-auto mb-4 text-red-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                    </svg>
                    <p className="text-red-400 mb-4 font-medium">
                        {error}
                    </p>
                    <button
                        onClick={() => window.location.reload()}
                        className="text-sm text-sky-400 hover:text-sky-300 hover:underline"
                    >
                        Try reloading the page
                    </button>
                </div>
            ) : filteredCompanies.length > 0 ? (
                <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                    {paginatedCompanies.map((company) => (
                        <div key={company.id} className={YC_CARD}>
                            {/* Default view */}
                            <div className="relative z-[2] flex flex-col gap-4 h-full transition-opacity duration-300 ease-out group-hover:opacity-0 group-hover:pointer-events-none">
                                <div className="flex items-start gap-3">
                                    {company.small_logo_thumb_url ? (
                                        <Image
                                            src={company.small_logo_thumb_url}
                                            alt={`${company.name} logo`}
                                            width={56}
                                            height={56}
                                            className="size-14 rounded-lg bg-white p-1 shrink-0"
                                            unoptimized
                                        />
                                    ) : null}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <Link
                                                href={`/home/yc-oss/${company.slug}`}
                                                className="no-underline min-w-0"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <h3 className="font-medium text-white text-base truncate flex items-center gap-1.5 min-w-0 hover:text-orange-400 transition-colors">
                                                    <span className="truncate">{company.name}</span>
                                                    <BadgeCheck
                                                        size={16}
                                                        className="text-orange-500 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                </h3>
                                            </Link>
                                            <Link
                                                href={company.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Open on YC"
                                                aria-label={`Open ${company.name} on YC`}
                                                className="shrink-0 text-neutral-400 hover:text-orange-400 transition-colors [@media(hover:none)]:inline-flex [@media(hover:hover)]:hidden"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <ExternalLink
                                                    size={15}
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </div>
                                        {company.one_liner ? (
                                            <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                                                {company.one_liner}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {company.batch ? (
                                        <span className="bg-orange-500/10 text-orange-400 border border-orange-400/20 font-semibold text-xs px-2.5 py-1 rounded-md">
                                            {company.batch}
                                        </span>
                                    ) : null}
                                    {company.stage ? (
                                        <span className="bg-blue-500/10 text-blue-400 border border-blue-400/20 font-semibold text-xs px-2.5 py-1 rounded-md">
                                            {company.stage}
                                        </span>
                                    ) : null}
                                    {company.isHiring ? (
                                        <span className="bg-green-500/10 text-green-400 border border-green-400/20 font-semibold text-xs px-2.5 py-1 rounded-md">
                                            Hiring
                                        </span>
                                    ) : null}
                                    {company.tags?.slice(0, 3).map((tag, i) => (
                                        <span
                                            key={`${tag}-${i}`}
                                            className="bg-neutral-800/50 text-xs text-neutral-300 px-2 py-1 rounded-sm border border-neutral-700/30 font-medium"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>

                                <div className="flex mt-auto items-center justify-between pt-2 border-t border-neutral-800/50 text-xs text-neutral-400">
                                    <div className="flex items-center gap-1.5">
                                        <Users size={14} className="text-neutral-400" aria-hidden="true" />
                                        <span className="font-mono font-medium text-neutral-200">
                                            {company.team_size ? formatNumber(company.team_size) : "N/A"}
                                        </span>
                                    </div>
                                    {company.all_locations ? (
                                        <div className="flex items-center gap-1.5 max-w-[60%]">
                                            <MapPin size={14} className="text-neutral-400 shrink-0" aria-hidden="true" />
                                            <span className="font-medium truncate text-xs">
                                                {company.all_locations.split(";")[0]}
                                            </span>
                                        </div>
                                    ) : company.website ? (
                                        <Link
                                            href={company.website}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-1"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Building2 size={12} aria-hidden="true" />
                                            Website
                                        </Link>
                                    ) : null}
                                </div>
                            </div>

                            {/* Hover overlay — desc + tags + actions (no logo/name/team/industry) */}
                            <div className="absolute inset-0 z-[3] flex flex-col gap-3 p-5 overflow-hidden bg-[#1A1A1A] opacity-0 pointer-events-none transition-opacity duration-300 ease-out group-hover:opacity-100 group-hover:pointer-events-auto">
                                {(company.long_description || company.one_liner) ? (
                                    <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                                        <p className="text-sm text-neutral-300 leading-relaxed line-clamp-4 overflow-hidden text-ellipsis">
                                            {company.long_description || company.one_liner}
                                        </p>
                                        <Link
                                            href={`/home/yc-oss/${company.slug}`}
                                            className="text-xs font-medium text-orange-400 hover:text-orange-300 hover:underline mt-1"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            Read more...
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="flex-1 min-h-0 flex items-center">
                                        <p className="text-sm text-neutral-500 italic">
                                            No description available.
                                        </p>
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-1.5 shrink-0">
                                    {company.industries?.map((ind, i) => (
                                        <span
                                            key={i}
                                            className="bg-blue-500/10 text-blue-400 border border-blue-400/20 text-xs px-2 py-1 rounded-md"
                                        >
                                            {ind}
                                        </span>
                                    ))}
                                    {company.regions?.slice(0, 2).map((r, i) => (
                                        <span
                                            key={i}
                                            className="bg-purple-500/10 text-purple-400 border border-purple-400/20 text-xs px-2 py-1 rounded-md"
                                        >
                                            {r}
                                        </span>
                                    ))}
                                    {company.status ? (
                                        <span
                                            className={`${
                                                company.status === "Active"
                                                    ? "bg-green-500/10 text-green-400 border-green-400/20"
                                                    : "bg-neutral-500/10 text-neutral-400 border-neutral-400/20"
                                            } border text-xs px-2 py-1 rounded-md`}
                                        >
                                            {company.status}
                                        </span>
                                    ) : null}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <Link
                                        href={company.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-orange-500/10 text-orange-400 border border-orange-400/20 rounded-md hover:bg-orange-500/20 transition-colors"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        YC Profile
                                    </Link>
                                    {company.website ? (
                                        <Link
                                            href={company.website}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-400/20 rounded-md hover:bg-sky-500/20 transition-colors"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            Website
                                        </Link>
                                    ) : null}
                                    <Link
                                        href={`/home/yc-oss/${company.slug}`}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-neutral-800/50 text-neutral-300 border border-neutral-700/30 rounded-md hover:bg-neutral-700/50 transition-colors ml-auto"
                                    >
                                        Full Details
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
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
                <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-neutral-800/50">
                    <svg
                        className="w-12 h-12 mx-auto mb-4 text-neutral-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                    <p className="text-neutral-400 mb-4">
                        No companies found
                    </p>
                    <p className="text-xs text-neutral-500">
                        Try adjusting your filters or check back later
                    </p>
                </div>
            )}
        </main>
    );
}
