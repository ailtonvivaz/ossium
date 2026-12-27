"use client";

import { ossCardPanel } from "@/lib/theme/card-styles";
import { ArrowLeft, BadgeCheck, Building2, Calendar, Clock, Globe, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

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

const isValidYCCompany = (item: unknown): item is YCCompany => {
    if (typeof item !== "object" || item === null) return false;
    const obj = item as Record<string, unknown>;
    return typeof obj.id === "number" && typeof obj.name === "string" && typeof obj.slug === "string";
};

const formatNumber = (n: number) =>
    n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` :
        n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` :
            n.toString();

export default function YCCompanyDetailClient({ slug }: { slug: string }) {
    const [company, setCompany] = useState<YCCompany | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let ignore = false;
        const fetchCompany = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch("https://yc-oss.github.io/api/tags/open-source.json");
                if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
                const data = await res.json();
                if (!Array.isArray(data)) throw new Error("Invalid response");
                const found = data.find((c: unknown) => isValidYCCompany(c) && c.slug === slug);
                if (!found) throw new Error("Company not found");
                if (!ignore) setCompany(found as YCCompany);
            } catch (err) {
                if (!ignore) setError(err instanceof Error ? err.message : "Failed to load company");
            } finally {
                if (!ignore) setLoading(false);
            }
        };
        fetchCompany();
        return () => { ignore = true; };
    }, [slug]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
                <div className="max-w-4xl mx-auto animate-pulse space-y-6">
                    <div className="h-6 bg-neutral-800/50 rounded w-24" />
                    <div className="flex items-start gap-4">
                        <div className="w-20 h-20 bg-neutral-800/50 rounded" />
                        <div className="flex-1 space-y-3">
                            <div className="h-6 bg-neutral-800/50 rounded w-1/3" />
                            <div className="h-4 bg-neutral-800/50 rounded w-2/3" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="h-4 bg-neutral-800/50 rounded w-full" />
                        <div className="h-4 bg-neutral-800/50 rounded w-full" />
                        <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !company) {
        return (
            <div className="min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
                <div className="max-w-4xl mx-auto text-center py-16">
                    <p className="text-red-400 mb-4">{error || "Company not found"}</p>
                    <Link href="/home/yc-oss" className="text-sm text-sky-400 hover:text-sky-300 hover:underline">
                        ← Back to YC Open Source
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0E0F10] text-white">
            <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
                <Link
                    href="/home/yc-oss"
                    className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white transition-colors mb-6"
                >
                    <ArrowLeft size={16} />
                    Back to YC Open Source
                </Link>

                <div className="flex flex-col sm:flex-row items-start gap-4 mb-8">
                    {company.small_logo_thumb_url && (
                        <div className="shrink-0">
                            <Image
                                src={company.small_logo_thumb_url}
                                alt={`${company.name} logo`}
                                width={80}
                                height={80}
                                className="rounded bg-white p-1.5"
                                unoptimized
                            />
                        </div>
                    )}
                    <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                                {company.name}
                                <BadgeCheck size={20} className="text-orange-500" />
                            </h1>
                            {company.isHiring && (
                                <span className="bg-green-500/10 text-green-400 border border-green-400/20 text-xs px-2.5 py-1 rounded font-semibold">
                                    Hiring
                                </span>
                            )}
                        </div>
                        {company.former_names && company.former_names.length > 0 && (
                            <p className="text-xs text-neutral-500 mt-1">
                                formerly {company.former_names.join(", ")}
                            </p>
                        )}
                        {company.one_liner && (
                            <p className="text-sm text-neutral-300 mt-2">{company.one_liner}</p>
                        )}
                        {company.long_description && (
                            <p className="text-sm text-neutral-400 mt-3 leading-relaxed">
                                {company.long_description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Batch</div>
                        <div className="text-sm font-medium flex items-center gap-1.5">
                            <Calendar size={14} className="text-orange-400" />
                            {company.batch}
                        </div>
                    </div>

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Stage</div>
                        <div className="text-sm font-medium flex items-center gap-1.5">
                            <Globe size={14} className="text-blue-400" />
                            {company.stage || "N/A"}
                        </div>
                    </div>

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Status</div>
                        <div className={`text-sm font-medium ${company.status === "Active" ? "text-green-400" : "text-neutral-300"}`}>
                            {company.status || "N/A"}
                        </div>
                    </div>

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Team Size</div>
                        <div className="text-sm font-medium flex items-center gap-1.5">
                            <Users size={14} className="text-neutral-400" />
                            {company.team_size ? formatNumber(company.team_size) : "N/A"}
                        </div>
                    </div>

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Industry</div>
                        <div className="text-sm font-medium">{company.industry || "N/A"}</div>
                        {company.subindustry && (
                            <div className="text-[10px] text-neutral-500 mt-0.5">{company.subindustry}</div>
                        )}
                    </div>

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Location</div>
                        <div className="text-sm font-medium flex items-center gap-1.5">
                            <MapPin size={14} className="text-neutral-400 shrink-0" />
                            <span className="truncate">{company.all_locations || "N/A"}</span>
                        </div>
                    </div>

                    {company.launched_at && (
                        <div className={ossCardPanel}>
                            <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Launched</div>
                            <div className="text-sm font-medium flex items-center gap-1.5">
                                <Clock size={14} className="text-neutral-400" />
                                {new Date(company.launched_at * 1000).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                            </div>
                        </div>
                    )}

                    <div className={ossCardPanel}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Nonprofit</div>
                        <div className={`text-sm font-medium ${company.nonprofit ? "text-green-400" : "text-neutral-500"}`}>
                            {company.nonprofit ? "Yes" : "No"}
                        </div>
                    </div>
                </div>

                {/* Industries & Regions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                    {company.industries && company.industries.length > 0 && (
                        <div className={ossCardPanel}>
                            <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-2">Industries</div>
                            <div className="flex flex-wrap gap-1.5">
                                {company.industries.map((ind, i) => (
                                    <span key={i} className="bg-blue-500/10 text-blue-400 border border-blue-400/20 text-xs px-2.5 py-1 rounded">
                                        {ind}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                    {company.regions && company.regions.length > 0 && (
                        <div className={ossCardPanel}>
                            <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-2">Regions</div>
                            <div className="flex flex-wrap gap-1.5">
                                {company.regions.map((r, i) => (
                                    <span key={i} className="bg-purple-500/10 text-purple-400 border border-purple-400/20 text-xs px-2.5 py-1 rounded">
                                        {r}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Tags */}
                {company.tags && company.tags.length > 0 && (
                    <div className={`${ossCardPanel} mb-8`}>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-2">Tags</div>
                        <div className="flex flex-wrap gap-1.5">
                            {company.tags.map((tag, i) => (
                                <span key={i} className="bg-neutral-800/50 text-neutral-300 border border-neutral-700/30 text-xs px-2.5 py-1 rounded">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Links */}
                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href={company.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-orange-500/10 text-orange-400 border border-orange-400/20 rounded hover:bg-orange-500/20 transition-colors"
                    >
                        <BadgeCheck size={14} />
                        Y Combinator Profile
                    </Link>
                    {company.website && (
                        <Link
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-sky-500/10 text-sky-400 border border-sky-400/20 rounded hover:bg-sky-500/20 transition-colors"
                        >
                            <Building2 size={14} />
                            Visit Website
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
