'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Select from '@/components/ui/Select';
import { ossCard, ossCardSkeleton } from '@/lib/theme/card-styles';
import { AlertCircle, MessageCircle, Calendar, ExternalLink, Tag } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{
    name: string;
    color: string;
  }>;
  user: {
    login: string;
    avatar_url: string;
  };
  repo_owner?: string;
  repo_name?: string;
  body?: string;

  // From server-side quality filter (isolated - does not affect other features)
  quality?: {
    legitScore: number;
    label: string;
    confidence: number;
    signals?: string[];
  };

  // Exposed repo metadata from the OSS verification layer (safe to display)
  repo_stars?: number;
  repo_license?: string | null;
  repo_has_readme?: boolean;
}

interface IssuesResponse {
  total_count: number;
  issues: GitHubIssue[];
  page: number;
  per_page: number;
  has_more: boolean;
}

const COMMON_LABELS = [
  { value: 'good first issue', label: 'Good First Issue' },
  { value: 'help wanted', label: 'Help Wanted' },
  { value: 'bug', label: 'Bug' },
  { value: 'enhancement', label: 'Enhancement' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'question', label: 'Question' },
  { value: 'feature', label: 'Feature' },
  { value: 'beginner-friendly', label: 'Beginner Friendly' },
  { value: 'hacktoberfest', label: 'Hacktoberfest' },
];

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

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    // Invalid date, return a safe fallback
    return 'unknown date';
  }
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
};

const formatStars = (count: number): string => {
  if (count >= 1000000) return (count / 1000000).toFixed(1) + 'm';
  if (count >= 10000) return Math.floor(count / 1000) + 'k';
  if (count >= 1000) return (count / 1000).toFixed(1) + 'k';
  return count.toString();
};

export default function IssuesPage() {
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const fetchSeq = useRef(0);

  const fetchIssues = useCallback(async (resetPage = false, signal?: AbortSignal) => {
    const seq = ++fetchSeq.current;
    setLoading(true);
    setError(null);
    if (resetPage) {
      setIssues([]);
    }
    try {
      const currentPage = resetPage ? 1 : page;
      const params = new URLSearchParams({
        q: query,
        ...(selectedLabel && { label: selectedLabel }),
        ...(selectedLanguage && { language: selectedLanguage }),
        page: currentPage.toString(),
        per_page: '30',
      });

      const res = await fetch(`/api/oss-issues?${params}`, { signal });
      if (!res.ok) {
        let message = 'Failed to fetch issues';
        try {
          const body = await res.json();
          if (body?.message || body?.error) {
            message = body.message || body.error;
          }
        } catch {
          // ignore JSON parse errors
        }
        throw new Error(message);
      }

      const data: IssuesResponse = await res.json();
      // Ignore stale responses (race when filters change quickly)
      if (seq !== fetchSeq.current) return;

      if (resetPage) {
        setIssues(data.issues);
        setPage(1);
      } else {
        setIssues(prev => [...prev, ...data.issues]);
      }

      setTotalCount(data.total_count);
      setHasMore(data.has_more);
      setError(null);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      console.error('Error fetching issues:', err);
      if (seq === fetchSeq.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load issues. Please try again.'
        );
        if (resetPage) {
          setIssues([]);
          setTotalCount(0);
          setHasMore(false);
        }
      }
    } finally {
      if (seq === fetchSeq.current) setLoading(false);
    }
  }, [query, selectedLabel, selectedLanguage, page]);

  // Debounced fetch when filters change (abort in-flight on change/unmount)
  useEffect(() => {
    const ac = new AbortController();
    const timer = setTimeout(() => {
      fetchIssues(true, ac.signal);
    }, 200);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, selectedLabel, selectedLanguage]);

  const loadMore = useCallback(async () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: query,
          ...(selectedLabel && { label: selectedLabel }),
          ...(selectedLanguage && { language: selectedLanguage }),
          page: nextPage.toString(),
          per_page: '30',
        });

        const res = await fetch(`/api/oss-issues?${params}`);
        if (!res.ok) {
          throw new Error('Failed to fetch issues');
        }

        const data: IssuesResponse = await res.json();
        setIssues(prev => [...prev, ...data.issues]);
        setHasMore(data.has_more);
      } catch (error) {
        console.error('Error loading more issues:', error);
      } finally {
        setLoading(false);
      }
    }
  }, [loading, hasMore, page, query, selectedLabel, selectedLanguage]);

  // Infinite scroll observer
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [hasMore, loading, loadMore]);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full z-10 mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex flex-col gap-5 w-full">
            <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
              <AlertCircle className="w-8 h-8 text-yellow-400" />
              <span>Find Issues</span>
            </div>
            <div className="relative w-full max-w-88">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search open issues on GitHub..."
                aria-label="Search issues"
                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-0 transition"
                style={{
                  borderImage:
                    'conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1',
                }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={selectedLabel}
              onChange={(e) => setSelectedLabel(e.target.value)}
              options={COMMON_LABELS}
              placeholder="All Labels"
            />
            <Select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              options={LANGUAGES}
              placeholder="All Languages"
            />
          </div>
        </div>

        {totalCount > 0 && (
          <div className="text-sm text-neutral-400">
            Found {totalCount.toLocaleString()} open {totalCount === 1 ? 'issue' : 'issues'}
          </div>
        )}
      </div>

      {loading && issues.length === 0 ? (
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
              <div className="flex items-center justify-between pt-2 border-t border-neutral-800/50">
                <div className="h-4 bg-neutral-800/50 rounded w-16" />
                <div className="h-4 bg-neutral-800/50 rounded w-12" />
              </div>
            </div>
          ))}
        </div>
      ) : issues.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {issues.map((issue) => {
              const repoName = issue.repo_owner && issue.repo_name
                ? `${issue.repo_owner}/${issue.repo_name}`
                : issue.html_url.split('/').slice(3, 5).join('/');

              const quality = issue.quality;

              // Small tilted quality badge (top-right corner)
              // This is purely visual and driven by the server-side filter.
              const QualityBadge = () => {
                if (!quality) return null;

                const score = quality.legitScore;
                let bg = 'bg-neutral-800/90 text-neutral-300 border-neutral-700/60';
                let displayText = quality.label;

                if (score >= 80) {
                  bg = 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30';
                  displayText = 'Legit';
                } else if (score >= 65) {
                  bg = 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30';
                  displayText = `${score}% Legit`;
                } else if (score >= 45) {
                  bg = 'bg-yellow-500/15 text-yellow-400 border-yellow-400/30';
                  displayText = `${score}% Legit`;
                } else if (score >= 25) {
                  bg = 'bg-orange-500/15 text-orange-400 border-orange-400/30';
                  displayText = 'Suspicious';
                } else {
                  bg = 'bg-red-500/15 text-red-400 border-red-400/30';
                  displayText = 'Likely Spam';
                }

                return (
                  <div
                    className={`absolute -top-1.5 -right-1.5 z-10 px-1.5 py-px text-[9px] font-semibold tracking-tight rounded border ${bg} rotate-[11deg] shadow-sm select-none`}
                    title={`Issue Quality: ${score}% legit • ${quality.confidence}% model confidence\nSignals: ${quality.signals?.join(', ') || 'N/A'}`}
                  >
                    {displayText}
                  </div>
                );
              };

              return (
                <div
                  key={`${issue.html_url}-${issue.number}`}
                  className={ossCard}
                >
                  <QualityBadge />

                  <div className="flex items-start gap-3">
                    {issue.user?.avatar_url && (
                      <div className="shrink-0">
                        <Image
                          src={issue.user.avatar_url}
                          alt={`${issue.user.login}'s avatar`}
                          width={40}
                          height={40}
                          className="rounded-full"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <Link
                        href={issue.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block group-hover:text-yellow-300 transition"
                      >
                        <h3 className="font-medium text-white text-sm md:text-base line-clamp-2 mb-1">
                          {issue.title}
                        </h3>
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-neutral-400 flex-wrap">
                        <span className="truncate">{repoName}</span>
                        <span>•</span>
                        <span>#{issue.number}</span>

                        {/* Exposed repo metadata */}
                        {issue.repo_stars != null && (
                          <span className="inline-flex items-center gap-0.5 text-yellow-400/80 font-medium" title={`${issue.repo_stars.toLocaleString()} stars`}>
                            ★ {formatStars(issue.repo_stars)}
                          </span>
                        )}
                        {issue.repo_license && (
                          <span 
                            className="px-1.5 py-px rounded bg-neutral-800/70 text-[10px] font-medium text-neutral-300 border border-neutral-700/40"
                            title="Repository License"
                          >
                            {issue.repo_license.length > 18 ? issue.repo_license.split(' ')[0] : issue.repo_license}
                          </span>
                        )}
                        {issue.repo_has_readme && (
                          <span className="text-emerald-400/70 text-[10px]" title="Has README">📄</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Labels */}
                  {issue.labels && issue.labels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {issue.labels.slice(0, 5).map((label, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium border border-neutral-700/30"
                          style={{
                            backgroundColor: `#${label.color}20`,
                            color: `#${label.color}`,
                            borderColor: `#${label.color}40`,
                          }}
                        >
                          <Tag size={10} />
                          {label.name}
                        </span>
                      ))}
                      {issue.labels.length > 5 && (
                        <span className="text-xs text-neutral-400 px-2 py-0.5">
                          +{issue.labels.length - 5}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-800/50 mt-auto">
                    <div className="flex items-center gap-4 text-xs text-neutral-400">
                      <div className="flex items-center gap-1">
                        <MessageCircle size={14} />
                        <span>{issue.comments}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar size={14} />
                        <span>{formatDate(issue.updated_at)}</span>
                      </div>
                    </div>
                    <Link
                      href={issue.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-yellow-400 hover:text-yellow-300 transition"
                    >
                      <span>View</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Infinite scroll trigger */}
          {hasMore && (
            <div ref={loadMoreRef} className="mt-8 text-center py-4">
              <div className="flex items-center justify-center gap-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          )}

          {!hasMore && issues.length > 0 && (
            <div className="mt-8 text-center">
              <p className="text-sm text-neutral-500">All issues loaded</p>
            </div>
          )}
        </>
      ) : error ? (
        <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-red-900/40 rounded-lg">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-400/80" />
          <p className="text-neutral-300 font-medium text-base mb-2">Could not load issues</p>
          <p className="text-sm text-neutral-500 max-w-md mx-auto mb-4">{error}</p>
          <button
            type="button"
            onClick={() => fetchIssues(true)}
            className="text-sm px-4 py-2 rounded-md border border-neutral-700 text-neutral-200 hover:bg-neutral-800 transition-colors"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-neutral-800/50 rounded-lg">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-neutral-600" />
          <p className="text-neutral-400 font-medium text-base mb-2">No issues found</p>
          <p className="text-sm text-neutral-500">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
}