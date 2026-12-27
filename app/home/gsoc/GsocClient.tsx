'use client';

import { ossCardClickable, ossCardSkeleton } from '@/lib/theme/card-styles';
import { Award, BadgeCheck, Briefcase, Calendar, ChevronLeft, ChevronRight, ExternalLink, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

const ITEMS_PER_PAGE = 30;


interface GSoCOrg {
  id: string;
  slug: string;
  name: string;
  description: string;
  website?: string;
  logoUrl?: string;
  technologies: string[];
  participationYears: number[];
  totalProjects: number;
}

export default function GSoCPage() {
  const [allOrgs, setAllOrgs] = useState<GSoCOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const [techDropdownOpen, setTechDropdownOpen] = useState(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);
  const techDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        const response = await fetch('/api/gsoc');
        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }
        const data = await response.json();
        setAllOrgs(data);
      } catch (error) {
        console.error('Failed to fetch GSoC organizations', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrgs();
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        yearDropdownRef.current &&
        !yearDropdownRef.current.contains(event.target as Node)
      ) {
        setYearDropdownOpen(false);
      }
      if (
        techDropdownRef.current &&
        !techDropdownRef.current.contains(event.target as Node)
      ) {
        setTechDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<number[]>([]);
  const [techFilter, setTechFilter] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  const years = Array.from({ length: 10 }, (_, i) => 2026 - i);

  const technologies = [
    'Python', 'JavaScript', 'Java', 'C++', 'Go', 'Rust',
    'TypeScript', 'C', 'PHP', 'Ruby', 'Swift', 'Kotlin',
    'Machine Learning', 'Web Development', 'Mobile', 'Cloud',
    'DevOps', 'Security', 'AI', 'Data Science'
  ];

  const LANGUAGE_COLORS: Record<string, string> = {
    // Languages
    typescript: 'bg-blue-500/10 text-blue-400 border-blue-400/20',
    javascript: 'bg-yellow-500/10 text-yellow-400 border-yellow-400/20',
    python: 'bg-emerald-500/10 text-emerald-400 border-emerald-400/20',
    go: 'bg-cyan-500/10 text-cyan-400 border-cyan-400/20',
    rust: 'bg-orange-500/10 text-orange-400 border-orange-400/20',
    java: 'bg-red-500/10 text-red-400 border-red-400/20',
    'c++': 'bg-purple-500/10 text-purple-400 border-purple-400/20',
    'c#': 'bg-indigo-500/10 text-indigo-400 border-indigo-400/20',
    php: 'bg-violet-500/10 text-violet-400 border-violet-400/20',
    ruby: 'bg-pink-500/10 text-pink-400 border-pink-400/20',
    swift: 'bg-rose-500/10 text-rose-400 border-rose-400/20',
    kotlin: 'bg-purple-600/10 text-purple-300 border-purple-300/20',
    dart: 'bg-teal-500/10 text-teal-400 border-teal-400/20',
    shell: 'bg-gray-500/10 text-gray-400 border-gray-400/20',
    scala: 'bg-red-600/10 text-red-300 border-red-300/20',
    html: 'bg-orange-600/10 text-orange-300 border-orange-300/20',
    css: 'bg-blue-600/10 text-blue-300 border-blue-300/20',
    c: 'bg-gray-600/10 text-gray-300 border-gray-300/20',
    'objective-c': 'bg-sky-600/10 text-sky-300 border-sky-300/20',
    r: 'bg-blue-700/10 text-blue-300 border-blue-300/20',

    // Domains / Topics
    'machine learning': 'bg-amber-500/10 text-amber-400 border-amber-400/20',
    ai: 'bg-amber-500/10 text-amber-400 border-amber-400/20',
    'data science': 'bg-indigo-500/10 text-indigo-400 border-indigo-400/20',
    'web development': 'bg-sky-500/10 text-sky-400 border-sky-400/20',
    web: 'bg-sky-500/10 text-sky-400 border-sky-400/20',
    mobile: 'bg-lime-500/10 text-lime-400 border-lime-400/20',
    android: 'bg-green-500/10 text-green-400 border-green-400/20',
    ios: 'bg-slate-500/10 text-slate-400 border-slate-400/20',
    cloud: 'bg-cyan-600/10 text-cyan-300 border-cyan-300/20',
    devops: 'bg-neutral-600/10 text-neutral-300 border-neutral-300/20',
    security: 'bg-red-600/10 text-red-300 border-red-300/20',
    blockchain: 'bg-yellow-600/10 text-yellow-300 border-yellow-300/20',
    robotics: 'bg-zinc-500/10 text-zinc-400 border-zinc-400/20',

    default: 'bg-neutral-500/10 text-neutral-400 border-neutral-400/20',
  };

  // Filtered orgs
  const filteredOrgs = useMemo(() => {
    const normalize = (s: string) => s.toLowerCase().trim().replace(/[-_]/g, ' ');
    return allOrgs.filter(org => {
      const matchesSearch =
        org.name.toLowerCase().includes(search.toLowerCase()) ||
        org.description.toLowerCase().includes(search.toLowerCase())
      const matchesYear = yearFilter.length === 0 ||
        yearFilter.every(year => org.participationYears.includes(year));
      const matchesTech = techFilter.length === 0 ||
        techFilter.every(tf =>
          org.technologies.some(t => normalize(tf) === normalize(t))
        );

      return matchesSearch && matchesYear && matchesTech;
    });
  }, [allOrgs, search, yearFilter, techFilter]);

  const handleYearToggle = (year: number) => {
    setYearFilter(prev =>
      prev.includes(year) ? prev.filter(y => y !== year) : [...prev, year]
    );
    setCurrentPage(1);
  };

  const handleTechToggle = (tech: string) => {
    setTechFilter(prev =>
      prev.includes(tech) ? prev.filter(t => t !== tech) : [...prev, tech]
    );
    setCurrentPage(1);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(filteredOrgs.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrgs = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredOrgs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredOrgs, safePage]);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 p-4 sm:p-6 lg:p-8">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div
            key={idx}
            className={ossCardSkeleton}
          >
            {/* Header skeleton */}
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 bg-neutral-800/50 rounded-lg shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                <div className="h-3 bg-neutral-800/50 rounded w-1/2" />
              </div>
            </div>

            {/* Stats skeleton */}
            <div className="flex items-center gap-3">
              <div className="h-4 bg-neutral-800/50 rounded w-20" />
              <div className="h-4 bg-neutral-800/50 rounded w-24" />
            </div>

            {/* Technologies skeleton */}
            <div className="flex flex-wrap gap-1">
              <div className="h-5 bg-neutral-800/50 rounded-sm w-16" />
              <div className="h-5 bg-neutral-800/50 rounded-sm w-20" />
              <div className="h-5 bg-neutral-800/50 rounded-sm w-14" />
            </div>

            {/* Years skeleton */}
            <div className="flex flex-wrap gap-1">
              <div className="h-5 bg-neutral-800/50 rounded-sm w-10" />
              <div className="h-5 bg-neutral-800/50 rounded-sm w-10" />
              <div className="h-5 bg-neutral-800/50 rounded-sm w-10" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full z-10 mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex flex-col gap-5 w-full">
            <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
              <Award className="w-8 h-8 text-yellow-400" />
              <span>GSoC Organizations</span>
            </div>
            <div className="relative w-full max-w-88">
              <svg className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 font-medium text-neutral-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search organizations, technologies..."
                aria-label="Search organizations"
                className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-0 transition"
                style={{
                  borderImage:
                    "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
                }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Year Filter (click to open) */}
            <div className="relative" ref={yearDropdownRef}>
              <button
                className="bg-neutral-800/50 border border-neutral-700/50 px-4 py-2 text-neutral-300 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-500/50 focus:ring-offset-0 transition flex items-center gap-2 min-w-35 justify-between"
                onClick={() => setYearDropdownOpen((open) => !open)}
                type="button"
              >
                <span>
                  {yearFilter.length === 0 ? 'All Years' : `${yearFilter.length} Year${yearFilter.length > 1 ? 's' : ''}`}
                </span>
                <svg className={`w-4 h-4 transition-transform ${yearDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {yearDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 bg-[#181819] border border-neutral-700/50 rounded-lg shadow-xl z-50 min-w-50 max-h-75 overflow-y-auto">
                  <div className="p-2">
                    {years.map(year => (
                      <label key={year} className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-800/50 cursor-pointer transition text-sm">
                        <input
                          type="checkbox"
                          checked={yearFilter.includes(year)}
                          onChange={() => handleYearToggle(year)}
                          className="w-4 h-4 accent-yellow-400"
                        />
                        <span className="text-neutral-300">{year}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tech Filter (click to open) */}
            <div className="relative" ref={techDropdownRef}>
              <button
                className="bg-neutral-800/50 border border-neutral-700/50 px-4 py-2 text-neutral-300 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-500/50 focus:ring-offset-0 transition flex items-center gap-2 min-w-35 justify-between"
                onClick={() => setTechDropdownOpen((open) => !open)}
                type="button"
              >
                <span>
                  {techFilter.length === 0 ? 'Technologies' : `${techFilter.length} Tech${techFilter.length > 1 ? 's' : ''}`}
                </span>
                <svg className={`w-4 h-4 transition-transform ${techDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {techDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 bg-[#181819] border border-neutral-700/50 rounded-lg shadow-xl z-50 min-w-50 max-h-75 overflow-y-auto">
                  <div className="p-2">
                    {technologies.map(tech => (
                      <label key={tech} className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-800/50 cursor-pointer transition text-sm">
                        <input
                          type="checkbox"
                          checked={techFilter.includes(tech)}
                          onChange={() => handleTechToggle(tech)}
                          className="w-4 h-4 accent-yellow-400"
                        />
                        <span className="text-neutral-300">{tech}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid with Infinite Scroll: Only render empty-state or organizations grid */}
      {filteredOrgs.length === 0 ? (
        <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-neutral-800/50 rounded-lg">
          <Award className="w-12 h-12 mx-auto mb-4 text-neutral-600" />
          <p className="text-neutral-400 font-medium text-base mb-2">No organizations found</p>
          <p className="text-sm text-neutral-500">Try adjusting your search or filters</p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {paginatedOrgs.map((org) => {
            const displayTechs = org.technologies.slice(0, 3);

            return (
              <Link
                key={org.id}
                href={`/home/gsoc/${org.slug}`}
                className={`${ossCardClickable} no-underline`}
              >
                <div className="flex items-start gap-3">
                  {org.logoUrl ? (
                    <div className="shrink-0 w-14 h-14 relative border border-neutral-800/50 rounded-lg overflow-hidden flex items-center justify-center">
                      <Image
                        src={org.logoUrl}
                        alt={org.name}
                        fill
                        sizes="56px"
                        className="object-contain p-2"
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 shrink-0 bg-neutral-800/50 rounded-lg flex items-center justify-center text-white/40 font-bold text-lg">
                      {org.name[0]}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-white text-sm md:text-base truncate transition flex items-center gap-1.5">
                      {org.name.substring(0, 30)}
                      {org.participationYears.length > 1 && <BadgeCheck size={14} className="text-green-500 shrink-0" />}
                    </h3>
                    {org.description && (
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                        {org.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-neutral-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {org.participationYears.length} years
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-3 h-3" />
                    {org.totalProjects} projects
                  </span>
                </div>

                {displayTechs.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {displayTechs.map(tech => (
                      <span
                        key={tech}
                        className={`text-xs px-2 py-1 rounded-sm border font-medium transition-colors ${LANGUAGE_COLORS[
                          tech in LANGUAGE_COLORS
                            ? tech
                            : tech.charAt(0).toUpperCase() + tech.slice(1).toLowerCase()
                        ] ||
                          LANGUAGE_COLORS[tech.toLowerCase()] ||
                          LANGUAGE_COLORS.default
                          }`}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {org.participationYears.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {org.participationYears.slice(0, 5).map(year => (
                      <span
                        key={year}
                        className="bg-neutral-800/50 text-xs text-neutral-300 px-2 py-1 rounded-sm border border-neutral-700/30 font-medium hover:bg-neutral-700/50 transition-colors"
                      >
                        {year}
                      </span>
                    ))}
                    {org.participationYears.length > 5 && (
                      <span className="bg-neutral-800/50 text-xs text-neutral-300 px-2 py-1 rounded-sm border border-neutral-700/30 font-medium">
                        +{org.participationYears.length - 5}
                      </span>
                    )}
                  </div>
                )}

                {/* Action row - optimized, no extra re-renders */}
                <div className="mt-auto pt-3 border-t border-neutral-800/50 flex items-center justify-between gap-2 text-xs">
                  <span className="text-yellow-300/90 flex items-center gap-1 group-hover:gap-1.5 transition-all">
                    View details & ideas <ArrowRight size={12} />
                  </span>
                  {org.website && (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1 text-neutral-400 hover:text-white transition"
                      title="Visit website"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </Link>
            );
          })}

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
      )}
    </div>
  );
}