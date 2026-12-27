'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { DollarSign, ExternalLink, Clock, Award, Tag, MessageCircle, Calendar } from 'lucide-react';
import Image from 'next/image';
import Select from '@/components/ui/Select';
import { ossCardClickable, ossCardSkeleton } from '@/lib/theme/card-styles';

interface Bounty {
    id: string;
    title: string;
    description: string | null;
    repoOwner: string;
    repoName: string;
    issueNumber: number;
    issueUrl: string;
    bountyAmount: string;
    currency: string;
    status: string;
    difficulty: string | null;
    estimatedHours: number | null;
    tags: string[];
    organizationWebsite: string | null;
    createdAt: string;
    updatedAt: string;
    language: string | null;
    expiresAt: string | null;
    comments: number;
    user: {
        login: string;
        avatar_url: string;
    };
}

const LANGUAGE_COLORS: { [key: string]: string } = {
    typescript: 'bg-blue-500/10 text-blue-400 border border-blue-400/20',
    javascript: 'bg-yellow-500/10 text-yellow-400 border border-yellow-400/20',
    react: 'bg-yellow-500/10 text-yellow-400 border border-yellow-400/20',
    python: 'bg-emerald-500/10 text-emerald-400 border border-emerald-400/20',
    go: 'bg-cyan-500/10 text-cyan-400 border border-cyan-400/20',
    rust: 'bg-orange-500/10 text-orange-400 border border-orange-400/20',
    java: 'bg-red-500/10 text-red-400 border border-red-400/20',
    'c++': 'bg-purple-500/10 text-purple-400 border border-purple-400/20',
    'c#': 'bg-indigo-500/10 text-indigo-400 border border-indigo-400/20',
    php: 'bg-violet-500/10 text-violet-400 border border-violet-400/20',
    ruby: 'bg-pink-500/10 text-pink-400 border border-pink-400/20',
    swift: 'bg-rose-500/10 text-rose-400 border border-rose-400/20',
    kotlin: 'bg-purple-600/10 text-purple-300 border border-purple-300/20',
    dart: 'bg-teal-500/10 text-teal-400 border border-teal-400/20',
    shell: 'bg-gray-500/10 text-gray-400 border border-gray-400/20',
    scala: 'bg-red-600/10 text-red-300 border border-red-300/20',
    html: 'bg-orange-600/10 text-orange-300 border border-orange-300/20',
    css: 'bg-blue-600/10 text-blue-300 border border-blue-300/20',
    c: 'bg-gray-600/10 text-gray-300 border border-gray-300/20',
    'objective-c': 'bg-sky-600/10 text-sky-300 border border-sky-300/20',
    r: 'bg-blue-700/10 text-blue-300 border border-blue-300/20',
    default: 'bg-neutral-500/10 text-neutral-400 border border-neutral-400/20',
};

const LANGUAGES = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'go', label: 'Go' },
    { value: 'rust', label: 'Rust' },
    { value: 'cpp', label: 'C++' },
    { value: 'csharp', label: 'C#' },
    { value: 'php', label: 'PHP' },
    { value: 'ruby', label: 'Ruby' },
    { value: 'swift', label: 'Swift' },
    { value: 'kotlin', label: 'Kotlin' },
    { value: 'dart', label: 'Dart' },
    { value: 'html', label: 'HTML' },
    { value: 'css', label: 'CSS' },
];

const SORT_OPTIONS = [
    { value: 'best-desc', label: 'Best match' },
    { value: 'comments-desc', label: 'Most commented' },
    { value: 'comments-asc', label: 'Least commented' },
    { value: 'created-desc', label: 'Newest' },
    { value: 'created-asc', label: 'Oldest' },
    { value: 'updated-desc', label: 'Recently updated' },
    { value: 'updated-asc', label: 'Least recently updated' },
];

const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
};

export default function BountiesPage() {
    const [bounties, setBounties] = useState<Bounty[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [sortBy, setSortBy] = useState('updated-desc');
    const [language, setLanguage] = useState('');
    const isFirstRender = useRef(true);


    const fetchSeq = useRef(0);
    const searchAbortRef = useRef<AbortController | null>(null);

    const fetchBounties = useCallback(async (resetPage = false, signal?: AbortSignal) => {
        const seq = ++fetchSeq.current;
        if (resetPage) setBounties([]);
        setLoading(true);
        try {
            const currentPage = resetPage ? 1 : page;
            const [sortField, sortOrder] = sortBy.split('-');
            const params = new URLSearchParams({
                status: 'open',
                page: currentPage.toString(),
                per_page: '32', // 4 columns * 8 rows
                sort: sortField === 'best' ? '' : sortField,
                order: sortOrder,
                q: search,
                language,
            });

            const res = await fetch(`/api/bounties?${params}`, { signal });
            const data = await res.json();
            if (seq !== fetchSeq.current) return;

            const processedIssues = (data.issues || []).map((issue: Bounty) => {
                let parsedTags: string[] = [];
                try {
                    if (issue.tags) {
                        const parsed = typeof issue.tags === 'string' ? JSON.parse(issue.tags) : issue.tags;
                        parsedTags = Array.isArray(parsed) ? parsed : [];
                    }
                } catch (e) {
                    console.error('Error parsing tags for issue:', issue.id, e);
                    parsedTags = [];
                }
                return { ...issue, tags: parsedTags };
            });

            if (resetPage) {
                setBounties(processedIssues);
                setPage(1);
            } else {
                setBounties(prev => {
                    const existingIds = new Set(prev.map((b: Bounty) => b.id));
                    const newUniqueIssues = processedIssues.filter((b: Bounty) => !existingIds.has(b.id));
                    return [...prev, ...newUniqueIssues];
                });
            }

            setHasMore(data.has_more || false);
        } catch (error) {
            if ((error as Error)?.name === 'AbortError') return;
            console.error('Error fetching bounties:', error);
        } finally {
            if (seq === fetchSeq.current) setLoading(false);
        }
    }, [sortBy, language, search, page]);

    const debouncedSearch = useDebouncedCallback(() => {
        searchAbortRef.current?.abort();
        const ac = new AbortController();
        searchAbortRef.current = ac;
        setPage(1);
        fetchBounties(true, ac.signal);
    }, 400);

    const loadMore = useCallback(() => {
        if (loading || !hasMore) return;
        setPage(prev => prev + 1);
    }, [loading, hasMore]);

    // Initial load and filter changes
    useEffect(() => {
        setPage(1);
        searchAbortRef.current?.abort();
        const ac = new AbortController();
        searchAbortRef.current = ac;
        fetchBounties(true, ac.signal);
        return () => ac.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sortBy, language]);

    // Handle pagination increments
    useEffect(() => {
        if (page > 1) {
            const ac = new AbortController();
            fetchBounties(false, ac.signal);
            return () => ac.abort();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page]);

    // Handle search input changes independently with debounce + abort
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        debouncedSearch();
        return () => {
            // Cancel pending debounced call and any in-flight search request
            debouncedSearch.cancel();
            searchAbortRef.current?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    loadMore();
                }
            },
            { threshold: 0.1 }
        );

        const target = document.querySelector('#scroll-trigger');
        if (target) observer.observe(target);

        return () => observer.disconnect();
    }, [loadMore, hasMore, loading]);

    const getStatusColor = (st: string) => {
        switch (st) {
            case 'open': return 'text-green-400 bg-green-400/10';
            case 'claimed': return 'text-blue-400 bg-blue-400/10';
            case 'completed': return 'text-purple-400 bg-purple-400/10';
            case 'paid': return 'text-yellow-400 bg-yellow-400/10';
            case 'paused': return 'text-orange-400 bg-orange-400/10';
            case 'cancelled': return 'text-red-400 bg-red-400/10';
            default: return 'text-white/40 bg-white/5';
        }
    };


    return (
        <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
            <div className="flex flex-col gap-5 w-full z-10 mb-8">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex flex-col gap-5 w-full">
                        <div className="flex items-center justify-between">
                            <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
                                <DollarSign className="w-8 h-8 text-green-400" />
                                <span>Bounty Issues</span>
                            </div>
                        </div>
                        <div className="relative w-full max-w-88">
                            <svg className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 font-medium text-neutral-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                            </svg>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && fetchBounties(true)} placeholder="Search bounties, tags..."
                                aria-label="Search bounties"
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
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            options={SORT_OPTIONS}
                            placeholder="Sort By"
                        />
                        <Select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            options={LANGUAGES}
                            placeholder="All Languages"
                        />
                    </div>
                </div>
            </div>

            {/* Bounties Grid */}
            {loading && bounties.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                    {Array.from({ length: 9 }).map((_, idx) => (
                        <div
                            key={idx}
                            className={ossCardSkeleton}
                        >
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 bg-neutral-800/50 rounded-full shrink-0" />
                                <div className="flex-1 min-w-0 space-y-2">
                                    <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                                    <div className="h-3 bg-neutral-800/50 rounded w-full" />
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-1">
                                <div className="h-5 bg-neutral-800/50 rounded-sm w-20" />
                                <div className="h-5 bg-neutral-800/50 rounded-sm w-16" />
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-neutral-800/50 mt-auto">
                                <div className="h-4 bg-neutral-800/50 rounded w-16" />
                                <div className="h-4 bg-neutral-800/50 rounded w-12" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : bounties.length === 0 ? (
                <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-neutral-800/50 rounded-lg">
                    <Award className="w-12 h-12 mx-auto mb-4 text-neutral-600" />
                    <p className="text-neutral-400 font-medium text-base mb-2">No bounties found</p>
                    <p className="text-sm text-neutral-500">Try adjusting your search or filters</p>
                </div>
            ) : (
                <div className="flex flex-col gap-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                        {bounties.map((bounty) => (
                            <div
                                key={bounty.id}
                                onClick={() => window.open(bounty.issueUrl, '_blank', 'noopener,noreferrer')}
                                className={ossCardClickable}
                            >
                                {/* Top Layout: Avatar + Title/Repo */}
                                <div className="flex items-start gap-3">
                                    <div className="shrink-0 relative">
                                        <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/5 transition-all bg-neutral-900">
                                            <Image
                                                src={`https://github.com/${bounty.repoOwner}.png`}
                                                alt={bounty.repoOwner}
                                                width={40} height={40}
                                                className="object-cover"
                                                unoptimized
                                            />
                                        </div>
                                        {/* Small User Avatar overlay */}
                                        {bounty.user?.avatar_url && (
                                            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-neutral-900 border border-white/10 flex items-center justify-center overflow-hidden shadow-lg">
                                                <Image
                                                    src={bounty.user.avatar_url}
                                                    alt={bounty.user.login}
                                                    width={18} height={18}
                                                    className="rounded-full"
                                                    unoptimized
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="block group-hover:text-green-400 transition mb-1">
                                            <h3 className="font-medium text-white text-sm md:text-base line-clamp-2 leading-snug">
                                                {bounty.title}
                                            </h3>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-neutral-400">
                                            <span className="truncate">{bounty.repoOwner}/{bounty.repoName}</span>
                                            <span>•</span>
                                            <span>#{bounty.issueNumber}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bounties Data Row: Amount & Status */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="flex items-center gap-1.5 bg-green-500/10 px-2.5 py-1 rounded-md border border-green-500/20">
                                        <DollarSign className="w-3 h-3 text-green-400" />
                                        <span className="text-xs font-bold text-green-400">${bounty.bountyAmount}</span>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${getStatusColor(bounty.status)} border border-current/10`}>
                                        {bounty.status}
                                    </span>
                                    {bounty.language && (
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${LANGUAGE_COLORS[bounty.language.toLowerCase()] || LANGUAGE_COLORS.default} border border-current/10`}>
                                            {bounty.language}
                                        </span>
                                    )}
                                </div>

                                {/* Tags */}
                                {bounty.tags && bounty.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {bounty.tags.slice(0, 3).map((tag: string, idx: number) => (
                                            <span key={idx} className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-medium border border-neutral-700/30 bg-neutral-800/50 text-neutral-400">
                                                <Tag size={10} />
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Footer: Metadata & View Link */}
                                <div className="flex items-center justify-between pt-3 border-t border-neutral-800/50 mt-auto">
                                    <div className="flex items-center gap-4 text-[11px] text-neutral-500">
                                        <div className="flex items-center gap-1">
                                            <Calendar size={14} />
                                            <span>{formatDate(bounty.updatedAt || bounty.createdAt)}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <MessageCircle size={14} className="text-yellow-500/70" />
                                            <span>{bounty.comments || 0}</span>
                                        </div>
                                        {bounty.estimatedHours && (
                                            <div className="flex items-center gap-1">
                                                <Clock size={14} />
                                                <span>{bounty.estimatedHours}h</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-green-500 hover:text-green-400 font-bold transition">
                                        <span>Apply</span>
                                        <ExternalLink size={12} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Scroll Trigger / Infinite Loader */}
                    <div id="scroll-trigger" className="w-full py-12 flex flex-col items-center gap-4">
                        {hasMore && (
                            <div className="flex items-center justify-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse [animation-delay:0.2s]" />
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse [animation-delay:0.4s]" />
                            </div>
                        )}
                        {!hasMore && bounties.length > 0 && (
                            <div className="text-sm text-neutral-500">
                                No more bounties found
                            </div>
                        )}
                    </div>
                </div>



            )}
        </div>
    );
}
