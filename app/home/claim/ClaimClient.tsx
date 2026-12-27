"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Settings2,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaPrimaryClass,
  ctaPrimaryStyle,
  ctaSecondaryClass,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";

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

type ClaimRow = {
  id: string;
  repoFullName: string;
  githubUsername: string;
  verificationMethod: string;
  claimedAt: string;
  repoMetrics?: RepoMetrics | null;
};

type CandidateRepo = {
  full_name: string;
  private: boolean;
  description: string | null;
  html_url: string;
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

function ClaimedProjectCard({ claim }: { claim: ClaimRow }) {
  const m = claim.repoMetrics;
  const logoSrc = m?.imgUrl
    ? `${m.imgUrl}${m.imgUrl.includes("?") ? "&" : "?"}s=128`
    : `https://github.com/${claim.repoFullName.split("/")[0]}.png?size=128`;
  const name =
    m?.name || claim.repoFullName.split("/")[1] || claim.repoFullName;

  return (
    <article className={cn(ossCardVariants.panel, "p-4 sm:p-5 gap-3")}>
      <div className="relative z-[2] flex items-start gap-3">
        <Image
          src={logoSrc}
          alt=""
          width={48}
          height={48}
          className="size-12 rounded-lg shrink-0 bg-neutral-900"
          unoptimized
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{name}</h3>
            <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
          </div>
          <a
            href={`https://github.com/${claim.repoFullName}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-sky-400/90 hover:underline underline-offset-2 truncate inline-block max-w-full mt-0.5"
          >
            {claim.repoFullName}
          </a>
          {m?.description ? (
            <p className="text-xs text-neutral-500 mt-1.5 line-clamp-2 leading-relaxed">
              {m.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="relative z-[2] flex flex-wrap gap-1.5">
        {m?.language ? (
          <span className="text-xs px-2 py-0.5 rounded-md border border-neutral-800 text-neutral-300">
            {m.language}
          </span>
        ) : null}
        {m?.popularity ? (
          <span className="text-xs px-2 py-0.5 rounded-md border border-neutral-800 text-neutral-300 capitalize">
            {m.popularity}
          </span>
        ) : null}
        <span className="text-xs px-2 py-0.5 rounded-md border border-emerald-500/25 text-emerald-400/90">
          Verified
        </span>
        {(m?.topics || []).slice(0, 3).map((t) => (
          <span
            key={t}
            className="text-xs px-2 py-0.5 rounded-md border border-neutral-800 text-neutral-500"
          >
            {t}
          </span>
        ))}
      </div>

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

      <p className="relative z-[2] text-[11px] text-neutral-600">
        @{claim.githubUsername}
        {claim.claimedAt
          ? ` · claimed ${new Date(claim.claimedAt).toLocaleDateString()}`
          : ""}
      </p>
    </article>
  );
}

export default function ClaimClient() {
  const { data: session, isPending } = useCachedSession();
  const isLoggedIn = Boolean(
    (session as { user?: unknown } | null)?.user
  );
  const searchParams = useSearchParams();
  const prefillRepo = searchParams.get("repo") || "";

  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [manualRepo, setManualRepo] = useState(prefillRepo);

  // Candidates only loaded when user asks — no auto GitHub list on page open
  const [showBrowse, setShowBrowse] = useState(false);
  const [candidates, setCandidates] = useState<CandidateRepo[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [candidatesLoaded, setCandidatesLoaded] = useState(false);
  const [githubOk, setGithubOk] = useState(true);

  const loadClaims = useCallback(async () => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const mineRes = await fetch("/api/claims?mine=1");
      if (mineRes.ok) {
        const d = await mineRes.json();
        setClaims(Array.isArray(d.claims) ? d.claims : []);
      } else {
        toast.error("Could not load claims");
      }
    } catch {
      toast.error("Could not load claims");
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isPending) loadClaims();
  }, [isPending, loadClaims]);

  useEffect(() => {
    if (prefillRepo) setManualRepo(prefillRepo);
  }, [prefillRepo]);

  const claimedSet = useMemo(
    () => new Set(claims.map((c) => c.repoFullName.toLowerCase())),
    [claims]
  );

  const unclaimedCandidates = useMemo(
    () =>
      candidates.filter((r) => !claimedSet.has(r.full_name.toLowerCase())),
    [candidates, claimedSet]
  );

  /** Only hits GitHub when user opens “Browse my GitHub repos”. */
  const loadCandidates = async () => {
    if (candidatesLoaded || loadingCandidates) {
      setShowBrowse(true);
      return;
    }
    setShowBrowse(true);
    setLoadingCandidates(true);
    try {
      const res = await fetch("/api/claims/repos");
      const d = await res.json().catch(() => ({}));
      if (d.error === "GitHub not connected") {
        setGithubOk(false);
        setCandidates([]);
      } else {
        setGithubOk(true);
        setCandidates(Array.isArray(d.repos) ? d.repos : []);
      }
      setCandidatesLoaded(true);
    } catch {
      toast.error("Could not load GitHub repos");
    } finally {
      setLoadingCandidates(false);
    }
  };

  const claimRepo = async (repo: string) => {
    const full = repo.trim();
    if (!full.includes("/")) {
      toast.error("Use owner/repo");
      return;
    }
    setClaiming(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo: full }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (
          typeof data.error === "string" &&
          data.error.toLowerCase().includes("connect your github")
        ) {
          setGithubOk(false);
        }
        toast.error(data.error || "Claim failed");
        return;
      }
      toast.success(
        data.alreadyClaimed
          ? "Already claimed"
          : data.transferred
            ? "Claim moved to this account"
            : "Claimed"
      );
      setManualRepo("");
      await loadClaims();
      // Refresh browse list if it was open
      if (candidatesLoaded) {
        setCandidatesLoaded(false);
        setCandidates([]);
      }
    } catch {
      toast.error("Claim failed");
    } finally {
      setClaiming(false);
    }
  };

  if (isPending) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className={cn(ossCardVariants.skeleton, "min-h-[200px]")} />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <div className={cn(ossCardVariants.panel, "p-6 text-center gap-3")}>
          <Shield className="mx-auto size-8 text-sky-400" />
          <h1 className="text-xl font-semibold text-white">Claim a project</h1>
          <p className="text-sm text-neutral-400">
            Sign in to claim a catalog project you own or administer.
          </p>
          <Link
            href="/auth"
            className={cn(ctaPrimaryClass, "mt-1")}
            style={ctaPrimaryStyle}
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2">
          <BadgeCheck className="size-7 text-sky-400" />
          Claim project
        </h1>
        <p className="text-sm text-neutral-500 mt-1 max-w-xl">
          Projects you&apos;ve verified. We only call GitHub when you claim.
        </p>
      </div>

      {!githubOk && (
        <div className={cn(ossCardVariants.panel, "p-4 border-yellow-500/25 gap-2")}>
          <p className="text-sm text-yellow-200/90">
            Connect GitHub in Settings before claiming.
          </p>
          <Link
            href="/home/settings?tab=github"
            className="inline-flex w-fit text-sm font-medium text-yellow-400 hover:underline underline-offset-2"
          >
            Open Settings →
          </Link>
        </div>
      )}

      {/* Claimed projects with full metrics */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Your claims
            {claims.length > 0 ? (
              <span className="text-neutral-500 font-normal ml-1.5">
                ({claims.length})
              </span>
            ) : null}
          </h2>
          {claims.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              <Link
                href="/home/marketplace/post"
                className={cn(ctaPrimaryClass, "h-8 px-3 text-xs gap-1.5")}
                style={ctaPrimaryStyle}
              >
                <Briefcase className="size-3.5" />
                Post opportunity
              </Link>
              <Link
                href="/home/marketplace/manage"
                className={cn(ctaSecondaryClass, "h-8 px-3 text-xs gap-1.5")}
                style={ctaSecondaryStyle}
              >
                <Settings2 className="size-3.5" />
                Manage posts
              </Link>
            </div>
          ) : null}
        </div>

        {loading ? (
          <div className="grid gap-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className={cn(ossCardVariants.skeleton, "min-h-[140px]")}
              />
            ))}
          </div>
        ) : claims.length === 0 ? (
          <div className={cn(ossCardVariants.panel, "p-6 text-center")}>
            <p className="text-sm text-neutral-400">No claims yet.</p>
            <p className="text-xs text-neutral-600 mt-1">
              Claim a catalog repo below to verify it and post jobs.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {claims.map((c) => (
              <ClaimedProjectCard key={c.id} claim={c} />
            ))}
          </div>
        )}
      </div>

      {/* Claim form — GitHub checked only on submit */}
      <div className={cn(ossCardVariants.panel, "p-4 sm:p-5 gap-3")}>
        <h2 className="text-sm font-semibold text-white">Claim a repository</h2>
        <p className="text-xs text-neutral-500">
          Enter a catalog project as{" "}
          <span className="text-neutral-400">owner/repo</span>. We verify
          ownership when you claim.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-stretch">
          <input
            value={manualRepo}
            onChange={(e) => setManualRepo(e.target.value)}
            placeholder="owner/repo"
            className="flex-1 rounded-md border border-neutral-800 bg-transparent px-3 h-10 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-neutral-600"
          />
          <button
            type="button"
            disabled={claiming || !manualRepo.trim()}
            onClick={() => claimRepo(manualRepo)}
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto shrink-0 px-5 h-10 rounded-md text-sm font-medium text-[#E5E5E5] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#006239db]"
            style={ctaPrimaryStyle}
          >
            {claiming ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <BadgeCheck className="size-4 opacity-90" />
            )}
            {claiming ? "Claiming…" : "Claim"}
          </button>
        </div>
      </div>

      {/* Optional browse — no auto-fetch */}
      <div className={cn(ossCardVariants.panel, "p-4 sm:p-5 gap-3")}>
        <button
          type="button"
          onClick={() => {
            if (showBrowse) setShowBrowse(false);
            else loadCandidates();
          }}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div>
            <h2 className="text-sm font-semibold text-white">
              Browse my GitHub repos
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Optional. Loads catalog matches from your account when opened.
            </p>
          </div>
          <ChevronDown
            className={cn(
              "size-4 text-neutral-500 shrink-0 transition-transform",
              showBrowse && "rotate-180"
            )}
          />
        </button>

        {showBrowse ? (
          <div className="pt-2 border-t border-neutral-800/60">
            {loadingCandidates ? (
              <div className="flex items-center gap-2 py-6 justify-center text-sm text-neutral-500">
                <Loader2 className="size-4 animate-spin" />
                Loading…
              </div>
            ) : !githubOk ? (
              <p className="text-sm text-neutral-500 py-2">
                Connect GitHub in Settings first.{" "}
                <Link
                  href="/home/settings?tab=github"
                  className="text-yellow-400 hover:underline"
                >
                  Settings →
                </Link>
              </p>
            ) : unclaimedCandidates.length === 0 ? (
              <p className="text-sm text-neutral-500 py-2">
                No unclaimed catalog repos found for this GitHub account.
              </p>
            ) : (
              <ul className="space-y-2">
                {unclaimedCandidates.map((r) => (
                  <li
                    key={r.full_name}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-neutral-800/70 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">
                        {r.full_name}
                      </p>
                      {r.description ? (
                        <p className="text-xs text-neutral-500 line-clamp-1">
                          {r.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => claimRepo(r.full_name)}
                      className="inline-flex items-center justify-center gap-1.5 shrink-0 px-3 h-8 rounded-md text-xs font-medium text-[#E5E5E5] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#006239db]"
                      style={ctaPrimaryStyle}
                    >
                      {claiming ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <BadgeCheck className="size-3.5 opacity-90" />
                      )}
                      Claim
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
