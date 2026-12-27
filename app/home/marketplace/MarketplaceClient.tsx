"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Briefcase,
  ExternalLink,
  Mail,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { datasite } from "@/lib/datasite";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaPrimaryClass,
  ctaSecondaryClass,
  ctaStyle,
} from "@/lib/theme/cta-buttons";
import { useCachedSession } from "@/lib/use-cached-session";

type RepoMetrics = {
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  pushed_at: string | null;
  updated_at: string | null;
  topics?: string[];
  popularity?: string;
  imgUrl?: string | null;
  name?: string | null;
  description?: string | null;
};

type Job = {
  id: string;
  title: string;
  description: string;
  companyName: string;
  employmentType: string;
  location: string | null;
  isRemote: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  skills: string[];
  contactEmail?: string | null;
  contactUrl?: string | null;
  applyUrl?: string | null;
  repoFullName: string;
  status?: string;
  createdAt: string;
  poster?: {
    name: string;
    githubUsername: string | null;
    image?: string | null;
  };
  repoMetrics?: RepoMetrics | null;
};

const formatCount = (n?: number | null) =>
  Number.isFinite(n) ? Number(n).toLocaleString("en-US") : "0";

const formatLastCommit = (iso?: string | null) => {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffMs = Math.max(0, Date.now() - then);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
};

function salaryLabel(j: Job) {
  if (j.salaryMin == null && j.salaryMax == null) return null;
  const cur = j.salaryCurrency || "USD";
  if (j.salaryMin != null && j.salaryMax != null) {
    return `${cur} ${j.salaryMin.toLocaleString()}–${j.salaryMax.toLocaleString()}`;
  }
  if (j.salaryMin != null) return `${cur} ${j.salaryMin.toLocaleString()}+`;
  return `Up to ${cur} ${j.salaryMax!.toLocaleString()}`;
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center gap-2 w-full min-w-0 text-sm leading-normal">
      <span className="shrink-0 text-neutral-400">{label}</span>
      <span
        className="flex-1 min-w-3 border-b border-dotted border-neutral-700/80 translate-y-px"
        aria-hidden
      />
      <span className="shrink-0 tabular-nums text-neutral-200 whitespace-nowrap">
        {value}
      </span>
    </li>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-neutral-500 mb-0.5">
        {label}
      </p>
      <div className="text-sm text-neutral-200 break-words">{value}</div>
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  const [descOpen, setDescOpen] = useState(false);
  const m = job.repoMetrics;
  const logoSrc = m?.imgUrl
    ? `${m.imgUrl}${m.imgUrl.includes("?") ? "&" : "?"}s=128`
    : `https://github.com/${job.repoFullName.split("/")[0]}.png?size=128`;
  const pay = salaryLabel(job);
  const locationLabel = job.isRemote
    ? job.location
      ? `Remote · ${job.location}`
      : "Remote"
    : job.location || "—";
  const typeLabel = job.employmentType.replace(/-/g, " ");
  const postedBy = job.poster
    ? job.poster.githubUsername
      ? `${job.poster.name} (@${job.poster.githubUsername})`
      : job.poster.name
    : "—";
  const desc = job.description?.trim() || "No description.";
  // ~2 lines of copy → show expand when longer than a short blurb
  const descLong = desc.length > 120 || desc.includes("\n");

  return (
    <article
      className={cn(ossCardVariants.panel, "h-full min-h-[280px] gap-3 p-5")}
    >
      {/* Header: company + repo only (role is in details below) */}
      <div className="relative z-[2] flex items-start gap-3 w-full pb-1">
        <Image
          src={logoSrc}
          alt=""
          width={48}
          height={48}
          className="size-12 rounded-lg shrink-0 bg-neutral-900"
          unoptimized
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">
            {job.companyName}
          </p>
          <p className="text-xs text-sky-400/90 mt-1 inline-flex items-center gap-1 min-w-0 max-w-full">
            <BadgeCheck size={14} className="shrink-0" />
            <a
              href={`https://github.com/${job.repoFullName}`}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate hover:underline underline-offset-2"
              onClick={(e) => e.stopPropagation()}
            >
              {job.repoFullName}
            </a>
          </p>
        </div>
      </div>

      {/* Key details — Role once here */}
      <div className="relative z-[2] grid grid-cols-2 gap-x-3 gap-y-2.5 mt-3 pt-3 border-t border-neutral-800/50">
        <DetailRow label="Role" value={job.title} />
        <DetailRow
          label="Type"
          value={<span className="capitalize">{typeLabel}</span>}
        />
        <DetailRow label="Location" value={locationLabel} />
        <DetailRow label="Pay" value={pay || "—"} />
        <DetailRow
          label="Posted by"
          value={
            job.poster?.githubUsername ? (
              <Link
                href={`/u/${job.poster.githubUsername}`}
                className="text-sky-400/90 hover:underline"
              >
                {postedBy}
              </Link>
            ) : (
              postedBy
            )
          }
        />
        {m?.language ? (
          <DetailRow label="Language" value={m.language} />
        ) : null}
      </div>

      {/* Description — 2 lines, expand for full */}
      <div className="relative z-[2] mt-1">
        <p className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1.5">
          Description
        </p>
        <p
          className={cn(
            "text-sm text-neutral-400 leading-relaxed whitespace-pre-wrap",
            !descOpen && "line-clamp-2"
          )}
        >
          {desc}
        </p>
        {descLong ? (
          <button
            type="button"
            onClick={() => setDescOpen((v) => !v)}
            className="mt-1.5 text-xs text-sky-400/90 hover:text-sky-300 hover:underline underline-offset-2 cursor-pointer"
          >
            {descOpen ? "Show less" : "Read more"}
          </button>
        ) : null}
      </div>

      {/* Skills */}
      {job.skills?.length ? (
        <div className="relative z-[2]">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1.5">
            Skills
          </p>
          <div className="flex flex-wrap gap-1.5">
            {job.skills.slice(0, 6).map((s) => (
              <span
                key={s}
                className="text-xs text-neutral-300 px-2 py-0.5 rounded-md border border-neutral-800"
              >
                {s}
              </span>
            ))}
            {job.skills.length > 6 ? (
              <span className="text-[11px] text-neutral-600 self-center">
                +{job.skills.length - 6}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Repo metrics */}
      {m ? (
        <ul className="relative z-[2] flex flex-col gap-y-1 w-full pt-1 border-t border-neutral-800/60">
          <StatRow label="Stars" value={formatCount(m.stargazers_count)} />
          <StatRow label="Forks" value={formatCount(m.forks_count)} />
          <StatRow
            label="Last commit"
            value={formatLastCommit(m.pushed_at ?? m.updated_at)}
          />
        </ul>
      ) : null}

      {/* CTAs — landing green + gray (compact) */}
      <div className="relative z-[2] flex flex-wrap gap-1.5 pt-3 mt-auto border-t border-neutral-800/60">
        {job.applyUrl ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(ctaPrimaryClass, "h-8 px-3 text-xs gap-1.5")}
            style={ctaStyle}
          >
            Apply
            <ExternalLink className="size-3 opacity-80" />
          </a>
        ) : null}
        {job.contactEmail ? (
          <a
            href={`mailto:${job.contactEmail}?subject=${encodeURIComponent(job.title)}`}
            onClick={() => datasite.track("contact_request")}
            className={cn(
              job.applyUrl ? ctaSecondaryClass : ctaPrimaryClass,
              "h-8 px-3 text-xs gap-1.5"
            )}
            style={ctaStyle}
          >
            <Mail className="size-3 opacity-80" />
            Email
          </a>
        ) : null}
        {job.contactUrl ? (
          <a
            href={job.contactUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => datasite.track("contact_request")}
            className={cn(ctaSecondaryClass, "h-8 px-3 text-xs gap-1.5")}
            style={ctaStyle}
          >
            Contact
            <ExternalLink className="size-3 opacity-80" />
          </a>
        ) : null}
        {!job.applyUrl && !job.contactEmail && !job.contactUrl ? (
          <span className="text-xs text-neutral-600 self-center">
            No apply link
          </span>
        ) : null}
      </div>
    </article>
  );
}

export default function MarketplaceClient() {
  const { data: session } = useCachedSession();
  const isLoggedIn = Boolean((session as { user?: unknown } | null)?.user);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [myCount, setMyCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/marketplace");
        const data = await res.json();
        if (!cancelled) setJobs(Array.isArray(data.jobs) ? data.jobs : []);
      } catch {
        if (!cancelled) setJobs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      setMyCount(0);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/marketplace?mine=1");
        const data = await res.json();
        if (!cancelled) {
          setMyCount(Array.isArray(data.jobs) ? data.jobs.length : 0);
        }
      } catch {
        if (!cancelled) setMyCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(s) ||
        j.companyName.toLowerCase().includes(s) ||
        j.repoFullName.toLowerCase().includes(s) ||
        j.description.toLowerCase().includes(s) ||
        j.skills.some((sk) => sk.toLowerCase().includes(s)) ||
        (j.poster?.name || "").toLowerCase().includes(s) ||
        (j.repoMetrics?.language || "").toLowerCase().includes(s)
    );
  }, [jobs, q]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2">
            <Briefcase className="size-7 text-emerald-400" />
            Marketplace
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Jobs from maintainers with verified projects.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isLoggedIn ? (
            <>
              <Link
                href="/home/marketplace/manage"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-neutral-700 px-3 h-8 text-xs font-medium text-neutral-200 hover:bg-white/[0.04] cursor-pointer"
              >
                <Settings2 className="size-3.5" />
                Manage posts{myCount > 0 ? ` (${myCount})` : ""}
              </Link>
              <Link
                href="/home/marketplace/post"
                className={cn(ctaPrimaryClass, "h-8 px-3 text-xs gap-1.5")}
                style={ctaStyle}
              >
                <Plus className="size-3.5" />
                Post a job
              </Link>
            </>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center justify-center rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-200 cursor-pointer"
            >
              Sign in to post
            </Link>
          )}
        </div>
      </div>

      <div className={cn(ossCardVariants.panel, "p-2 mb-4")}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search roles, companies, skills…"
            className="w-full rounded-lg border border-neutral-800 bg-transparent py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-neutral-600"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className={cn(ossCardVariants.skeleton, "min-h-[280px]")}
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className={cn(ossCardVariants.panel, "p-10 text-center gap-2")}>
          <p className="text-sm text-neutral-400">No open roles yet.</p>
          <p className="text-xs text-neutral-600">
            Claim a project, then post a job.
          </p>
          <Link
            href="/home/claim"
            className="mt-2 text-sm text-sky-400 hover:underline"
          >
            Claim a project →
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((job) => (
            <li key={job.id} className="min-w-0">
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
