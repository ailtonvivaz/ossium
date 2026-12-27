"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";

type Job = {
  id: string;
  title: string;
  companyName: string;
  repoFullName: string;
  status: string;
  employmentType: string;
  createdAt: string;
};

export default function ManageJobsClient() {
  const { data: session, isPending } = useCachedSession();
  const isLoggedIn = Boolean((session as { user?: unknown } | null)?.user);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/marketplace?mine=1");
      const data = await res.json();
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch {
      setJobs([]);
      toast.error("Could not load listings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && isLoggedIn) load();
    if (!isPending && !isLoggedIn) setLoading(false);
  }, [isPending, isLoggedIn, load]);

  const setStatus = async (id: string, status: "active" | "closed") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/marketplace/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Could not update");
        return;
      }
      toast.success(status === "closed" ? "Closed" : "Reopened");
      await load();
    } catch {
      toast.error("Could not update");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this listing? This can’t be undone.")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/marketplace/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Could not delete");
        return;
      }
      toast.success("Deleted");
      await load();
    } catch {
      toast.error("Could not delete");
    } finally {
      setBusyId(null);
    }
  };

  if (isPending || loading) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className={cn(ossCardVariants.skeleton, "min-h-[200px]")} />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <div className={cn(ossCardVariants.panel, "p-6 text-center gap-3")}>
          <p className="text-sm text-neutral-300">Sign in to manage posts.</p>
          <Link href="/auth" className="text-sm text-yellow-400 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-4">
      <Link
        href="/home/marketplace"
        className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Marketplace
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2">
            <Briefcase className="size-6 text-emerald-400" />
            Manage posts
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Edit, close, or delete your listings.
          </p>
        </div>
        <Link
          href="/home/marketplace/post"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
        >
          <Plus className="size-4" />
          New post
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className={cn(ossCardVariants.panel, "p-8 text-center gap-2")}>
          <p className="text-sm text-neutral-400">No listings yet.</p>
          <Link
            href="/home/marketplace/post"
            className="text-sm text-emerald-400 hover:underline"
          >
            Post a job →
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {jobs.map((job) => {
            const busy = busyId === job.id;
            return (
              <li
                key={job.id}
                className={cn(
                  ossCardVariants.panel,
                  "p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white truncate">
                      {job.title}
                    </p>
                    <span
                      className={cn(
                        "text-[10px] font-medium px-2 py-0.5 rounded-full border capitalize",
                        job.status === "closed"
                          ? "border-amber-500/30 text-amber-400"
                          : "border-emerald-500/30 text-emerald-400"
                      )}
                    >
                      {job.status === "closed" ? "Closed" : "Active"}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5 truncate">
                    {job.companyName} · {job.repoFullName} ·{" "}
                    {job.employmentType.replace("-", " ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    href={`/home/marketplace/${job.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/[0.04] cursor-pointer"
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Link>
                  {job.status === "active" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setStatus(job.id, "closed")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/[0.04] disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Power className="size-3.5" />
                      )}
                      Close
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setStatus(job.id, "active")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Power className="size-3.5" />
                      )}
                      Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(job.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" />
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
