'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Award, ExternalLink, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCachedSession } from '@/lib/use-cached-session';
import { toast } from 'sonner';
import { ossCardPanel, ossCardSkeleton } from '@/lib/theme/card-styles';

interface Project {
  title: string;
  short_description?: string;
  description?: string;
  student_name?: string;
  student_github?: string;
  project_url?: string;
  year?: number;
}

interface OrgDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  website?: string;
  logoUrl?: string;
  technologies: string[];
  participationYears: number[];
  totalProjects: number;
  ideasUrl?: string;
  guideUrl?: string;
  contactEmail?: string;
  projectsByYear: Record<number, Project[]>;
  allProjects: Project[];
}

export default function GsocOrgDetailClient({ slug }: { slug: string }) {
  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const { data: session } = useCachedSession();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/gsoc/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('Org not found or load failed');
        const data = await res.json();
        if (!cancelled) setOrg(data);
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [slug]);

  const years = org?.participationYears || [];
  const projectsToShow = useMemo(() => {
    if (!org) return [];
    if (selectedYear === 'all') return org.allProjects;
    return org.projectsByYear[selectedYear] || [];
  }, [org, selectedYear]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 bg-neutral-800/50 rounded" />

          {/* Top two cards (overview + signals) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`lg:col-span-2 h-40 ${ossCardSkeleton}`} />
            <div className={`h-40 ${ossCardSkeleton}`} />
          </div>

          {/* Projects section header + cards */}
          <div>
            <div className="h-5 w-48 bg-neutral-800/50 rounded mb-3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`h-24 ${ossCardSkeleton}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-400 mb-4">{error || 'Organization not found'}</p>
        <Link href="/home/gsoc" className="text-yellow-300 hover:underline">← Back to GSoC list</Link>
      </div>
    );
  }

  const isAuthed = !!session?.user;

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/home/gsoc" className="p-2 -ml-2 hover:bg-neutral-800/50 rounded transition">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-3">
            {org.logoUrl ? (
              <div className="w-12 h-12 relative rounded-lg overflow-hidden border border-neutral-800/50">
                <Image src={org.logoUrl} alt={org.name} fill className="object-contain p-1" />
              </div>
            ) : (
              <div className="w-12 h-12 bg-neutral-800 rounded-lg flex items-center justify-center font-bold">{org.name[0]}</div>
            )}
            <div>
              <h1 className="text-2xl sm:text-3xl font-medium">{org.name}</h1>
              <p className="text-sm text-neutral-400">{org.participationYears.length} years • {org.totalProjects} projects</p>
            </div>
          </div>
        </div>

        {/* Overview + Signals (fast render) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className={`lg:col-span-2 ${ossCardPanel}`}>
            <p className="text-neutral-300 leading-relaxed">{org.description || 'No description available.'}</p>
            <div className="flex flex-wrap gap-2 mt-4">
              {org.technologies.slice(0, 8).map(t => (
                <span key={t} className="text-xs px-2.5 py-0.5 rounded bg-neutral-800/60 border border-neutral-700/50">{t}</span>
              ))}
            </div>
          </div>

          <div className={`${ossCardPanel} flex flex-col gap-3 text-sm`}>
            <div className="flex items-center gap-2 text-yellow-400">
              <Award size={16} /> GSoC Signals
            </div>
            <div>Participation: <span className="font-mono">{org.participationYears.join(', ')}</span></div>
            <div>Total accepted projects: <span className="font-semibold">{org.totalProjects}</span></div>
            {org.ideasUrl && (
              <a href={org.ideasUrl} target="_blank" rel="noopener" className="flex items-center gap-1 text-blue-400 hover:underline">
                Ideas page <ExternalLink size={14} />
              </a>
            )}
            {org.guideUrl && (
              <a href={org.guideUrl} target="_blank" rel="noopener" className="flex items-center gap-1 text-blue-400 hover:underline">
                Contributor guide <ExternalLink size={14} />
              </a>
            )}
            {org.website && (
              <a href={org.website} target="_blank" rel="noopener" className="flex items-center gap-1 text-neutral-400 hover:text-white">
                Official site <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        {/* Past Projects Explorer (optimized, client filter) */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-medium flex items-center gap-2"><Users size={18} /> Past Accepted Projects</h2>
            {years.length > 1 && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="bg-neutral-900 border border-neutral-700 text-sm px-3 py-1 rounded"
              >
                <option value="all">All years</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            )}
          </div>

          {projectsToShow.length === 0 ? (
            <div className={`text-neutral-400 text-sm ${ossCardPanel}`}>No project details available for selected filter. Check the ideas page for current year projects.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {projectsToShow.slice(0, 12).map((p, idx) => (
                <div key={idx} className={`${ossCardPanel} text-sm`}>
                  <div className="font-medium text-white mb-1 line-clamp-2">{p.title}</div>
                  {p.student_name && <div className="text-xs text-emerald-400 mb-2">by {p.student_name}</div>}
                  {p.short_description && <p className="text-neutral-400 text-xs line-clamp-3">{p.short_description}</p>}
                  {p.project_url && (
                    <a href={p.project_url} target="_blank" rel="noopener" className="mt-2 inline text-[11px] text-blue-400 hover:underline">View project →</a>
                  )}
                </div>
              ))}
            </div>
          )}
          {projectsToShow.length > 12 && <p className="text-xs text-neutral-500 mt-2">Showing first 12. Full history on Google Summer of Code site.</p>}
        </div>

        {/* Community Tips (feature #5 integrated - approved only, fast) */}
        <TipsSection orgSlug={org.slug} orgName={org.name} isAuthed={isAuthed} />
      </div>
    </div>
  );
}

/* Embedded optimized tips subcomponent (no extra bundle) */
function TipsSection({ orgSlug, orgName, isAuthed }: { orgSlug: string; orgName: string; isAuthed: boolean }) {
  const [tips, setTips] = useState<any[]>([]); // tips from api, any ok for speed
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    setJustSubmitted(false);
    fetch(`/api/gsoc/tips?org=${encodeURIComponent(orgSlug)}`)
      .then(r => r.json())
      .then(d => setTips(d.tips || []))
      .finally(() => setLoading(false));
  }, [orgSlug]);

  async function submitTip() {
    if (!q.trim() || !a.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/gsoc/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gsocOrgSlug: orgSlug, question: q, answer: a })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to submit');
      }
      const data = await res.json();
      setQ(''); setA('');
      setJustSubmitted(true);
      toast.success(data.message || 'Submitted for review');
      // Note: submitted tips are pending admin approval and will not appear here until approved.
    } catch (e: any) {
      toast.error(e.message || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = tips.filter((t: any) => t.question.toLowerCase().includes(q.toLowerCase()) || t.answer.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className={`mt-8 ${ossCardPanel}`}>
      <div className="font-medium mb-2 flex items-center gap-2">Community Tips for {orgName} <span className="text-[10px] text-neutral-500">(approved alumni &amp; contributors)</span></div>

      {loading ? (
        <div className="space-y-3 text-sm mb-4 max-h-64 overflow-auto">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={`${ossCardPanel} text-sm animate-pulse`}>
              <div className="h-3 w-20 bg-neutral-700/50 rounded mb-2" />
              <div className="h-4 w-full bg-neutral-700/50 rounded mb-1.5" />
              <div className="h-3 w-4/5 bg-neutral-700/50 rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-xs text-neutral-400">No approved tips yet for this org. Be the first!</div>
      ) : (
        <div className="space-y-3 text-sm mb-4 max-h-64 overflow-auto">
          {filtered.map((t) => (
            <div key={t.id} className={`${ossCardPanel} text-sm`}>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="font-mono text-neutral-500">ID: {t.id}</span>
                {t.createdAt && (
                  <span className="text-neutral-500">Created: {new Date(t.createdAt).toLocaleDateString()}</span>
                )}
              </div>
              <div className="font-medium text-white/90">Q: {t.question}</div>
              <div className="text-neutral-300 mt-0.5">A: {t.answer}</div>
              {t.year && <div className="text-[10px] text-neutral-500 mt-1">{t.year}</div>}
            </div>
          ))}
        </div>
      )}

      {isAuthed ? (
        <div className="pt-3 border-t border-neutral-800/50">
          {justSubmitted && (
            <div className="text-xs text-emerald-400 mb-2">Thanks! Your tip was submitted for admin review and will appear publicly once approved.</div>
          )}
          <div className="text-xs text-neutral-400 mb-1">Share your experience (will be reviewed before public)</div>
          <input 
            value={q} 
            onChange={e => { setQ(e.target.value); setJustSubmitted(false); }} 
            placeholder="What question did you have?" 
            className="w-full text-sm bg-[#0A0A0A] border border-neutral-700 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400/30 px-3 py-2 rounded mb-1 transition placeholder:text-neutral-500" 
          />
          <textarea 
            value={a} 
            onChange={e => { setA(e.target.value); setJustSubmitted(false); }} 
            rows={2} 
            placeholder="Your answer / tip..." 
            className="w-full text-sm bg-[#0A0A0A] border border-neutral-700 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400/30 px-3 py-2 rounded resize-y min-h-[60px] transition placeholder:text-neutral-500" 
          />
          <button 
            onClick={submitTip} 
            disabled={submitting || !q || !a} 
            className="mt-2 text-xs px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 hover:border-yellow-400 rounded text-yellow-300 disabled:opacity-50 transition"
          >
            Submit Tip
          </button>
        </div>
      ) : (
        <div className="text-xs text-neutral-500">Login to submit tips.</div>
      )}
    </div>
  );
}

