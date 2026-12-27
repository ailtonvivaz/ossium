"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  adminBtn,
  adminBtnDanger,
  adminChip,
  adminChipActive,
  adminChipIdle,
  adminMeta,
  adminMono,
  adminRow,
} from "@/lib/theme/admin-ui";

type JobRow = {
  id: string;
  title: string;
  companyName: string;
  employmentType: string;
  location: string | null;
  isRemote: boolean;
  status: string;
  postedByUserId: string;
  createdAt: string;
  repoFullName: string;
  poster: {
    name: string | null;
    email: string | null;
    githubUsername: string | null;
  };
};

export default function AdminJobsManagement() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "closed">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/marketplace-jobs?status=${encodeURIComponent(filter)}&limit=200`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to load jobs");
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load jobs");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: "active" | "closed") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/marketplace-jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast.success(status === "closed" ? "Closed" : "Reopened");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete “${title}”? This can’t be undone.`)) return;
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/marketplace-jobs?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Deleted");
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={cn(ossCardVariants.panel, "p-0 overflow-hidden")}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800/60">
        <p className={adminMeta}>
          {loading
            ? "Loading…"
            : `${jobs.length} listing${jobs.length === 1 ? "" : "s"}`}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "active", "closed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                adminChip,
                filter === f ? adminChipActive : adminChipIdle,
                "capitalize"
              )}
            >
              {f}
            </button>
          ))}
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className={cn(adminBtn, "h-8 px-2.5")}
            aria-label="Refresh"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="px-4 py-12 text-center text-sm text-neutral-500">
          Loading listings…
        </div>
      ) : jobs.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-neutral-500">
          No job posts.
        </div>
      ) : (
        <ul>
          {jobs.map((job) => {
            const busy = busyId === job.id;
            const isActive = job.status === "active";
            return (
              <li key={job.id} className={adminRow}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm font-medium text-white truncate">
                      {job.title}
                    </span>
                    <span
                      className={cn(
                        "text-[11px] capitalize",
                        isActive ? "text-neutral-400" : "text-neutral-500"
                      )}
                    >
                      {job.status}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 truncate">
                    {job.companyName}
                    {" · "}
                    <a
                      href={`https://github.com/${job.repoFullName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-neutral-400 hover:text-white transition-colors inline-flex items-center gap-0.5"
                    >
                      {job.repoFullName}
                      <ExternalLink className="size-2.5 opacity-60" />
                    </a>
                    {" · "}
                    {job.employmentType.replace(/-/g, " ")}
                    {job.isRemote
                      ? " · remote"
                      : job.location
                        ? ` · ${job.location}`
                        : ""}
                  </p>
                  <p className={cn(adminMeta, "truncate")}>
                    {job.poster.name || "Unknown"}
                    {job.poster.githubUsername
                      ? ` · @${job.poster.githubUsername}`
                      : ""}
                    {job.poster.email ? ` · ${job.poster.email}` : ""}
                    {job.createdAt
                      ? ` · ${new Date(job.createdAt).toLocaleDateString()}`
                      : ""}
                  </p>
                  <p className={adminMono}>{job.id}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setStatus(job.id, isActive ? "closed" : "active")
                    }
                    className={adminBtn}
                  >
                    {busy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : null}
                    {isActive ? "Close" : "Reopen"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(job.id, job.title)}
                    className={adminBtnDanger}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
