'use client';

import { GitPullRequest, ExternalLink, Calendar, FileCode, Check, X } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

interface PR {
    id: string;
    title: string;
    url: string;
    repoOwner: string;
    repoName: string;
    prNumber: number;
    state: string;
    isValidForLeaderboard: boolean;
    invalidReason: string | null;
    additions: number | null;
    deletions: number | null;
    changedFiles: number | null;
    createdAt: Date | string;
}

interface AdminPRValidationProps {
    targetUserId?: string | null;
    githubConnected: boolean;
}

export default function AdminPRValidation({ targetUserId, githubConnected }: AdminPRValidationProps) {
    const [prsFilter, setPrsFilter] = useState<'all' | 'valid' | 'invalid'>('all');
    const [prs, setPrs] = useState<PR[]>([]);
    const [loadingPRs, setLoadingPRs] = useState(false);
    const [prsStats, setPrsStats] = useState({ total: 0, valid: 0, invalid: 0 });

    const fetchPRs = useCallback(async () => {
        if (!githubConnected && !targetUserId) return;

        setLoadingPRs(true);
        try {
            const params = new URLSearchParams({ filter: prsFilter });
            if (targetUserId) {
                params.append('userId', targetUserId);
            }
            const res = await fetch(`/api/user/prs-validation?${params}`);
            if (!res.ok) throw new Error('Failed to fetch PRs');
            const data = await res.json();
            setPrs(data.prs || []);
            setPrsStats({
                total: data.total || 0,
                valid: data.valid || 0,
                invalid: data.invalid || 0,
            });
        } catch (error) {
            console.error('Error fetching PRs:', error);
        } finally {
            setLoadingPRs(false);
        }
    }, [prsFilter, githubConnected, targetUserId]);

    useEffect(() => {
        fetchPRs();
    }, [fetchPRs]);

    async function togglePRValidation(prId: string, currentStatus: boolean) {
        try {
            const res = await fetch('/api/user/prs-validation', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prId, isValid: !currentStatus }),
            });

            if (!res.ok) throw new Error('Failed to update validation');

            toast.success('PR validation status updated');
            fetchPRs();
        } catch (error) {
            console.error('Error updating PR validation:', error);
            toast.error('Failed to update PR validation');
        }
    }

    return (
        <div className="bg-transparent hover:bg-[#0E0F10] backdrop-blur-sm border border-neutral-800/50 rounded p-6">
            <div className="flex items-center gap-3 mb-6">
                <GitPullRequest className="w-6 h-6 text-yellow-400" />
                <h2 className="text-2xl font-semibold">Pull Request Validation</h2>
                <span className="text-sm text-white/60">
                    (Admin can override validation status)
                </span>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-neutral-800/30 border border-neutral-700/50 rounded text-center">
                    <p className="text-2xl font-bold text-white">{prsStats.total}</p>
                    <p className="text-sm text-white/60">Total PRs</p>
                </div>
                <div className="p-4 bg-green-500/10 border border-green-500/20 rounded text-center">
                    <p className="text-2xl font-bold text-green-400">{prsStats.valid}</p>
                    <p className="text-sm text-white/60">Valid</p>
                </div>
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded text-center">
                    <p className="text-2xl font-bold text-red-400">{prsStats.invalid}</p>
                    <p className="text-sm text-white/60">Invalid</p>
                </div>
            </div>

            <div className="flex gap-2 mb-6">
                <button
                    onClick={() => setPrsFilter('all')}
                    className={`px-4 py-2 rounded font-medium transition-colors ${prsFilter === 'all'
                            ? 'bg-yellow-500 text-black'
                            : 'bg-neutral-800/30 text-white/60 hover:bg-neutral-800/50'
                        }`}
                >
                    All ({prsStats.total})
                </button>
                <button
                    onClick={() => setPrsFilter('valid')}
                    className={`px-4 py-2 rounded font-medium transition-colors ${prsFilter === 'valid'
                            ? 'bg-green-500 text-black'
                            : 'bg-neutral-800/30 text-white/60 hover:bg-neutral-800/50'
                        }`}
                >
                    Valid ({prsStats.valid})
                </button>
                <button
                    onClick={() => setPrsFilter('invalid')}
                    className={`px-4 py-2 rounded font-medium transition-colors ${prsFilter === 'invalid'
                            ? 'bg-red-500 text-black'
                            : 'bg-neutral-800/30 text-white/60 hover:bg-neutral-800/50'
                        }`}
                >
                    Invalid ({prsStats.invalid})
                </button>
            </div>

            {loadingPRs ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="p-4 bg-neutral-800/30 border border-neutral-700/50 rounded animate-pulse">
                            <div className="h-4 bg-neutral-700/50 rounded w-3/4 mb-2" />
                            <div className="h-3 bg-neutral-700/50 rounded w-1/2" />
                        </div>
                    ))}
                </div>
            ) : prs.length === 0 ? (
                <div className="text-center py-8 text-white/60">
                    <GitPullRequest className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No pull requests found</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {prs.map((pr) => (
                        <div
                            key={pr.id}
                            className={`p-4 border rounded transition-colors ${pr.isValidForLeaderboard
                                    ? 'bg-green-500/5 border-green-500/20'
                                    : 'bg-red-500/5 border-red-500/20'
                                }`}
                        >
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-white font-medium mb-1 truncate">{pr.title}</h3>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
                                        <span>
                                            {pr.repoOwner}/{pr.repoName} #{pr.prNumber}
                                        </span>
                                        <span>•</span>
                                        <span className="capitalize">{pr.state}</span>
                                    </div>
                                </div>
                                <a
                                    href={pr.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 p-2 hover:bg-white/10 rounded transition-colors"
                                >
                                    <ExternalLink className="w-4 h-4 text-white/60" />
                                </a>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-xs text-white/60 mb-3">
                                {pr.additions !== null && (
                                    <div className="flex items-center gap-1">
                                        <span className="text-green-400">+{pr.additions}</span>
                                    </div>
                                )}
                                {pr.deletions !== null && (
                                    <div className="flex items-center gap-1">
                                        <span className="text-red-400">-{pr.deletions}</span>
                                    </div>
                                )}
                                {pr.changedFiles !== null && (
                                    <div className="flex items-center gap-1">
                                        <FileCode className="w-3 h-3" />
                                        <span>{pr.changedFiles} files</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>{new Date(pr.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>

                            {/* Validation Status & Admin Controls */}
                            <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
                                <div className="flex-1">
                                    {pr.isValidForLeaderboard ? (
                                        <div className="flex items-center gap-2 text-green-400">
                                            <Check className="w-4 h-4" />
                                            <span className="text-sm font-medium">Valid for Leaderboard</span>
                                        </div>
                                    ) : (
                                        <div>
                                            <div className="flex items-center gap-2 text-red-400 mb-1">
                                                <X className="w-4 h-4" />
                                                <span className="text-sm font-medium">Invalid for Leaderboard</span>
                                            </div>
                                            {pr.invalidReason && (
                                                <p className="text-xs text-white/60">{pr.invalidReason}</p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => togglePRValidation(pr.id, pr.isValidForLeaderboard)}
                                    className={`px-4 py-2 rounded font-medium text-sm transition-colors ${pr.isValidForLeaderboard
                                            ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/40'
                                            : 'bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/40'
                                        }`}
                                >
                                    {pr.isValidForLeaderboard ? 'Mark Invalid' : 'Mark Valid'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <p className="text-xs text-white/40 mt-4 text-center">
                As an admin, you can manually override PR validation status
            </p>
        </div>
    );
}
