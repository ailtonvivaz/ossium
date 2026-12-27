"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  adminBtn,
  adminBtnDanger,
  adminInput,
  adminMeta,
  adminMono,
  adminRow,
} from "@/lib/theme/admin-ui";

type ClaimRow = {
  id: string;
  userId: string;
  repoFullName: string;
  githubUsername: string;
  verificationMethod: string;
  status: string;
  claimedAt: string;
  jobCount: number;
  owner: {
    name: string | null;
    email: string | null;
    githubUsername: string | null;
  };
};

export default function AdminClaimsManagement() {
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/claims?limit=200");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to load claims");
      setClaims(Array.isArray(data.claims) ? data.claims : []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load claims");
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (claim: ClaimRow) => {
    const jobsNote =
      claim.jobCount > 0
        ? ` Also deletes ${claim.jobCount} linked job post${claim.jobCount === 1 ? "" : "s"}.`
        : "";
    if (
      !window.confirm(`Remove claim on ${claim.repoFullName}?${jobsNote}`)
    ) {
      return;
    }
    setBusyId(claim.id);
    try {
      const res = await fetch(
        `/api/admin/claims?id=${encodeURIComponent(claim.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success(
        data.jobsRemoved
          ? `Unclaimed (${data.jobsRemoved} job${data.jobsRemoved === 1 ? "" : "s"} removed)`
          : "Unclaimed"
      );
      setClaims((prev) => prev.filter((c) => c.id !== claim.id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const q = query.trim().toLowerCase();
  const filtered = q
    ? claims.filter(
        (c) =>
          c.repoFullName.toLowerCase().includes(q) ||
          c.githubUsername.toLowerCase().includes(q) ||
          (c.owner.email || "").toLowerCase().includes(q) ||
          (c.owner.name || "").toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.userId.toLowerCase().includes(q)
      )
    : claims;

  return (
    <div className={cn(ossCardVariants.panel, "p-0 overflow-hidden")}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800/60">
        <p className={adminMeta}>
          {loading
            ? "Loading…"
            : `${filtered.length}${q ? ` of ${claims.length}` : ""} claim${filtered.length === 1 ? "" : "s"}`}
        </p>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter repo, user, email…"
            className={cn(adminInput, "h-9 py-0 text-xs sm:min-w-[14rem]")}
          />
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className={cn(adminBtn, "h-9 px-2.5 shrink-0")}
            aria-label="Refresh"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="px-4 py-12 text-center text-sm text-neutral-500">
          Loading claims…
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-neutral-500">
          {claims.length === 0
            ? "No claims yet."
            : "Nothing matches that filter."}
        </div>
      ) : (
        <ul>
          {filtered.map((claim) => {
            const busy = busyId === claim.id;
            return (
              <li key={claim.id} className={adminRow}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <a
                    href={`https://github.com/${claim.repoFullName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-white hover:text-neutral-300 transition-colors"
                  >
                    {claim.repoFullName}
                    <ExternalLink className="size-3 text-neutral-600" />
                  </a>
                  <p className="text-xs text-neutral-500 truncate">
                    @{claim.githubUsername}
                    {" · "}
                    {claim.verificationMethod}
                    {claim.jobCount > 0
                      ? ` · ${claim.jobCount} job${claim.jobCount === 1 ? "" : "s"}`
                      : ""}
                    {claim.claimedAt
                      ? ` · ${new Date(claim.claimedAt).toLocaleDateString()}`
                      : ""}
                  </p>
                  <p className={cn(adminMeta, "truncate")}>
                    {claim.owner.name || "Unknown"}
                    {claim.owner.githubUsername
                      ? ` · @${claim.owner.githubUsername}`
                      : ""}
                    {claim.owner.email ? ` · ${claim.owner.email}` : ""}
                  </p>
                  <p className={adminMono}>{claim.id}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(claim)}
                  className={cn(
                    adminBtnDanger,
                    "shrink-0 self-start sm:self-center"
                  )}
                >
                  {busy ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                  Unclaim
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
