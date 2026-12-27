"use client";

import {
  ArrowRight,
  Crown,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaPrimaryClassSm,
  ctaPrimaryWithChipClass,
  ctaPrimaryIconChipClass,
  ctaSecondaryClassSm,
} from "@/lib/theme/cta-buttons";
import type { TimelineDTO } from "@/lib/timelines";
import { getTimelineLimits, TIMELINE_LIMITS } from "@/lib/timelines";

type Limits = {
  maxTimelines: number;
  maxReposPerTimeline: number;
};

interface ExtendedUser {
  id?: string;
  isPremium?: boolean;
}

export default function TimelinesClient() {
  const router = useRouter();
  const { data: session, isPending } = useCachedSession();
  const user = session?.user as ExtendedUser | undefined;
  const isPremium = user?.isPremium ?? false;
  const isLoggedIn = Boolean(session?.user);
  const sessionLimits = getTimelineLimits(isPremium);

  const [loading, setLoading] = useState(true);
  const [timelines, setTimelines] = useState<TimelineDTO[]>([]);
  const [limits, setLimits] = useState<Limits>({
    maxTimelines: TIMELINE_LIMITS.free.maxTimelines,
    maxReposPerTimeline: TIMELINE_LIMITS.free.maxReposPerTimeline,
  });
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/timelines");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setTimelines(data.timelines || []);
      // Prefer server limits when present; fall back to session isPremium
      if (data.limits) {
        setLimits(data.limits);
      } else {
        setLimits(getTimelineLimits(isPremium));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load timelines");
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, isPremium]);

  useEffect(() => {
    if (!isPending) void load();
  }, [isPending, load]);

  // Keep UI limits in sync if session premium changes before reload
  useEffect(() => {
    setLimits((prev) => {
      const next = sessionLimits;
      if (
        prev.maxTimelines === next.maxTimelines &&
        prev.maxReposPerTimeline === next.maxReposPerTimeline
      ) {
        return prev;
      }
      return next;
    });
  }, [sessionLimits]);

  const atLimit = timelines.length >= limits.maxTimelines;

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error("Give your timeline a name");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/timelines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "TIMELINE_LIMIT") {
          toast.error(data.error);
          return;
        }
        throw new Error(data.error || "Failed to create");
      }
      toast.success("Timeline created");
      setShowCreate(false);
      setName("");
      setDescription("");
      router.push(`/home/timelines/${data.timeline.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (id: string, timelineName: string) => {
    toast.warning(`Delete “${timelineName}”?`, {
      description: "Repos and this timeline will be removed permanently.",
      action: {
        label: "Delete",
        onClick: () => executeDelete(id),
      },
    });
  };

  const executeDelete = async (id: string) => {
    setDeletingId(id);
    const prev = timelines;
    setTimelines((t) => t.filter((x) => x.id !== id));
    try {
      const res = await fetch(`/api/timelines/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete");
      }
      toast.success("Timeline deleted");
    } catch (e) {
      setTimelines(prev);
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  if (isPending || loading) {
    return (
      <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-10 w-64 rounded-md bg-neutral-800/55 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={ossCardVariants.skeleton}>
                <div className="h-5 bg-neutral-800/50 rounded w-2/3" />
                <div className="h-3 bg-neutral-800/50 rounded w-full" />
                <div className="h-3 bg-neutral-800/50 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-lg">
          <div className={cn(ossCardVariants.panel, "p-8 text-center space-y-4")}>
            <Layers className="mx-auto size-10 text-violet-400" />
            <h1 className="text-xl font-medium text-white">Custom Timelines</h1>
            <p className="text-sm text-neutral-400">
              Sign in to build personal issue feeds from repositories you care
              about.
            </p>
            <Link href="/auth" className={ctaPrimaryWithChipClass}>
              Sign in
              <span className={ctaPrimaryIconChipClass}>
                <ArrowRight size={14} />
              </span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-medium text-white flex items-center gap-2 sm:gap-2.5">
              <Layers className="size-6 sm:size-7 text-violet-400 shrink-0" />
              <span>Custom Timelines</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1.5 max-w-xl">
              Pick favorite repositories and scroll their open issues in one
              place — your personal issue feed.
            </p>
            <p className="text-[11px] text-neutral-500 mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                {timelines.length}/{limits.maxTimelines} timeline
                {limits.maxTimelines === 1 ? "" : "s"}
              </span>
              <span className="text-neutral-700">·</span>
              <span>Up to {limits.maxReposPerTimeline} repos each</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!atLimit ? (
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                className={ctaPrimaryClassSm}
              >
                <Plus size={14} />
                New timeline
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toast.message(`You are at the max of ${limits.maxTimelines} timelines`)}
                className={cn(ctaSecondaryClassSm, "gap-1.5")}
              >
                Limit reached
              </button>
            )}
          </div>
        </div>

        {/* Create form */}
        {showCreate && !atLimit && (
          <div className={cn(ossCardVariants.panel, "space-y-4")}>
            <h2 className="text-sm font-medium text-white">Create timeline</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 60))}
                  placeholder="e.g. React ecosystem"
                  maxLength={60}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleCreate();
                  }}
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">
                  Description{" "}
                  <span className="text-neutral-600">(optional)</span>
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 200))}
                  placeholder="Issues from repos I want to contribute to"
                  maxLength={200}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={creating || !name.trim()}
                onClick={() => void handleCreate()}
                className={ctaPrimaryClassSm}
              >
                {creating ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setName("");
                  setDescription("");
                }}
                className={ctaSecondaryClassSm}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Empty */}
        {timelines.length === 0 ? (
          <div
            className={cn(
              ossCardVariants.panel,
              "py-14 px-6 text-center space-y-4",
            )}
          >
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
              <Layers className="size-7 text-violet-400" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-medium text-white">
                No timelines yet
              </h2>
              <p className="text-sm text-neutral-400 max-w-md mx-auto">
                Create a timeline, add up to {limits.maxReposPerTimeline}{" "}
                repositories, and scroll their open issues like a personal feed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className={ctaPrimaryWithChipClass}
            >
              Create your first timeline
              <span className={ctaPrimaryIconChipClass}>
                <ArrowRight size={14} />
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {timelines.map((t) => (
              <div
                key={t.id}
                className={cn(ossCardVariants.clickable, "group")}
                role="link"
                tabIndex={0}
                onClick={() => router.push(`/home/timelines/${t.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    router.push(`/home/timelines/${t.id}`);
                  }
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-base font-medium text-white truncate group-hover:text-violet-200 transition-colors">
                      {t.name}
                    </h3>
                    {t.description ? (
                      <p className="text-xs text-neutral-500 mt-1 line-clamp-2">
                        {t.description}
                      </p>
                    ) : (
                      <p className="text-xs text-neutral-600 mt-1 italic">
                        No description
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    title="Delete timeline"
                    disabled={deletingId === t.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(t.id, t.name);
                    }}
                    className="p-1.5 rounded-md text-neutral-600 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                  >
                    {deletingId === t.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-neutral-800/50 text-xs text-neutral-500">
                  <span>
                    {t.repoCount} / {limits.maxReposPerTimeline} repos
                  </span>
                  <span className="inline-flex items-center gap-1 text-violet-400/80 group-hover:text-violet-300">
                    Open feed
                    <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
