'use client';

import { AlertCircle, ArrowLeft, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function CreateBountyPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        issueUrl: '',
        bountyAmount: '',
        currency: 'USD',
        description: '',
        difficulty: '',
        estimatedHours: '',
        organizationWebsite: '',
        tags: '',
        expiresAt: '',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Parse tags as JSON array if provided
            const tags = formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : null;

            const payload = {
                issueUrl: formData.issueUrl,
                bountyAmount: parseFloat(formData.bountyAmount),
                currency: formData.currency,
                description: formData.description || null,
                difficulty: formData.difficulty || null,
                estimatedHours: formData.estimatedHours ? parseInt(formData.estimatedHours) : null,
                organizationWebsite: formData.organizationWebsite || null,
                tags,
                expiresAt: formData.expiresAt || null,
            };

            const res = await fetch('/api/bounties', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create bounty');
            }

            router.push('/home/bounties');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create bounty');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <Link
                        href="/home/bounties"
                        className="inline-flex items-center gap-2 text-white/60 hover:text-white transition-colors mb-4 text-sm"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Bounties
                    </Link>
                    <div className="flex items-center gap-3 mb-2">
                        <DollarSign className="w-8 h-8 text-yellow-400" />
                        <h1 className="text-4xl font-bold">Create Bounty</h1>
                    </div>
                    <p className="text-white/60">Post a new bounty for an open source issue</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Issue URL */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            GitHub Issue URL <span className="text-red-400">*</span>
                        </label>
                        <input
                            type="url"
                            required
                            value={formData.issueUrl}
                            onChange={(e) => setFormData({ ...formData, issueUrl: e.target.value })}
                            placeholder="https://github.com/owner/repo/issues/123"
                            className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                        />
                        <p className="mt-2 text-xs text-white/60">
                            The issue details will be fetched automatically from GitHub
                        </p>
                    </div>

                    {/* Bounty Amount & Currency */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-white/80 mb-2">
                                    Bounty Amount <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    step="0.01"
                                    value={formData.bountyAmount}
                                    onChange={(e) => setFormData({ ...formData, bountyAmount: e.target.value })}
                                    placeholder="100"
                                    className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-white/80 mb-2">
                                    Currency
                                </label>
                                <select
                                    value={formData.currency}
                                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                    className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                                >
                                    <option value="USD">USD</option>
                                    <option value="EUR">EUR</option>
                                    <option value="GBP">GBP</option>
                                    <option value="INR">INR</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            Additional Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Add any additional context, requirements, or notes..."
                            rows={4}
                            className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors resize-none"
                        />
                    </div>

                    {/* Difficulty & Estimated Hours */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-white/80 mb-2">
                                    Difficulty Level
                                </label>
                                <select
                                    value={formData.difficulty}
                                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                                    className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                                >
                                    <option value="">Select difficulty</option>
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                    <option value="expert">Expert</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-white/80 mb-2">
                                    Estimated Hours
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.estimatedHours}
                                    onChange={(e) => setFormData({ ...formData, estimatedHours: e.target.value })}
                                    placeholder="8"
                                    className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Tags */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            Tags
                        </label>
                        <input
                            type="text"
                            value={formData.tags}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            placeholder="frontend, react, typescript"
                            className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                        />
                        <p className="mt-2 text-xs text-white/60">
                            Comma-separated tags to help categorize the bounty
                        </p>
                    </div>

                    {/* Organization Website */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            Organization Website
                        </label>
                        <input
                            type="url"
                            value={formData.organizationWebsite}
                            onChange={(e) => setFormData({ ...formData, organizationWebsite: e.target.value })}
                            placeholder="https://example.org"
                            className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                        />
                        <p className="mt-2 text-xs text-white/60">
                            Website of the organization sponsoring this bounty
                        </p>
                    </div>

                    {/* Expiration Date */}
                    <div className="bg-[#181819] backdrop-blur-sm border border-neutral-800/50 p-6">
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            Expiration Date
                        </label>
                        <input
                            type="date"
                            value={formData.expiresAt}
                            onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                            className="w-full px-4 py-3 bg-neutral-800/30 border border-neutral-700/50 rounded-lg text-white focus:outline-none focus:border-yellow-300 focus:bg-neutral-800/50 transition-colors"
                        />
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex gap-4">
                        <button
                            type="button"
                            onClick={() => router.push('/home/bounties')}
                            className="flex-1 px-6 py-3 bg-neutral-800/30 hover:bg-neutral-700/50 border border-neutral-700/30 rounded-lg text-white font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-6 py-3 bg-yellow-500 hover:bg-yellow-400 text-black rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Creating...' : 'Create Bounty'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
