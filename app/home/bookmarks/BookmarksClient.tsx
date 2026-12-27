"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Loader2,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useState,
  type MouseEvent,
} from "react";
import { toast } from "sonner";
import { BookmarksSkeleton } from "@/components/repo/BookmarksSkeleton";
import { startNavigationProgress } from "@/components/ui/NavigationProgress";
import {
  loadLocalBookmarks,
  localBookmarkRows,
  saveLocalBookmarks,
  type BookmarkRow,
} from "@/lib/bookmarks";
import { parseRepoFullName } from "@/lib/github/repo-name";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { languageBadgeClass } from "@/lib/theme/language-colors";
import {
  ctaPrimaryWithChipClass,
  ctaPrimaryIconChipClass,
  ctaPrimaryStyle,
  ctaSecondaryClassSm,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";

function formatCountLocale(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US");
}

/** Same dotted stat row as Top OSS home cards */
function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center gap-2 w-full min-w-0 text-sm leading-normal">
      <span className="shrink-0 text-neutral-400">{label}</span>
      <span
        className="flex-1 min-w-3 border-b border-dotted border-neutral-700/80 translate-y-px"
        aria-hidden="true"
      />
      <span className="shrink-0 tabular-nums text-neutral-200 whitespace-nowrap">
        {value}
      </span>
    </li>
  );
}

export default function BookmarksClient() {
  const router = useRouter();
  const { data: session, isPending } = useCachedSession();
  const isLoggedIn = Boolean(session?.user);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<BookmarkRow[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isLoggedIn) {
        setItems(localBookmarkRows(loadLocalBookmarks()));
        return;
      }
      const res = await fetch("/api/bookmarks");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setItems(data.bookmarks || []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load bookmarks");
      if (!isLoggedIn) {
        setItems(localBookmarkRows(loadLocalBookmarks()));
      }
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isPending) void load();
  }, [isPending, load]);

  const remove = async (e: MouseEvent, repoFullName: string) => {
    e.stopPropagation();
    const key = parseRepoFullName(repoFullName);
    if (!key) return;
    setRemoving(key);
    try {
      if (!isLoggedIn) {
        const local = loadLocalBookmarks();
        local.delete(key);
        saveLocalBookmarks(local);
        setItems((prev) => prev.filter((b) => b.repoFullName !== key));
        toast.message("Bookmark removed");
        return;
      }

      const res = await fetch(
        `/api/bookmarks?repo=${encodeURIComponent(key)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to remove");
      }
      setItems((prev) => prev.filter((b) => b.repoFullName !== key));
      toast.message("Bookmark removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove");
    } finally {
      setRemoving(null);
    }
  };

  const openRepo = (b: BookmarkRow) => {
    startNavigationProgress();
    router.push(`/home/repos/${b.repoOwner}/${b.repoName}`);
  };

  if (isPending || loading) {
    return <BookmarksSkeleton />;
  }

  return (
    <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300 transition-colors mb-2 sm:mb-3"
            >
              <ArrowLeft size={14} />
              Top OSS
            </Link>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-medium text-white flex items-center gap-2 sm:gap-2.5 min-w-0">
              <Bookmark className="size-6 sm:size-7 text-sky-400 shrink-0" />
              <span className="truncate">Bookmarked repos</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 sm:mt-1.5">
              {items.length === 0
                ? "No saved projects yet. Bookmark from Top OSS or a repo page."
                : `${items.length} saved project${items.length === 1 ? "" : "s"}`}
              {!isLoggedIn ? (
                <span className="block text-[11px] sm:text-xs text-neutral-500 mt-1">
                  Guest bookmarks stay on this browser.{" "}
                  <Link href="/auth" className="text-sky-400 hover:underline">
                    Sign in
                  </Link>{" "}
                  to sync across devices.
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            {!isLoggedIn ? (
              <Link
                href="/auth"
                className={cn(
                  ctaPrimaryWithChipClass,
                  "flex-1 sm:flex-none justify-center",
                )}
                style={ctaPrimaryStyle}
              >
                <span className="pl-0.5">Sign in to sync</span>
                <span aria-hidden className={ctaPrimaryIconChipClass}>
                  <ArrowUpRight
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                    strokeWidth={2.25}
                  />
                </span>
              </Link>
            ) : null}
            <Link
              href="/home"
              className={cn(
                ctaSecondaryClassSm,
                "shrink-0 flex-1 sm:flex-none justify-center",
              )}
              style={ctaSecondaryStyle}
            >
              Browse Top OSS
            </Link>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-8 text-center">
            <p className="text-sm text-neutral-400 mb-4">
              Tap the bookmark icon on any repository to save it here.
            </p>
            <Link
              href="/home"
              className={cn(ctaPrimaryWithChipClass, "inline-flex")}
              style={ctaPrimaryStyle}
            >
              <span className="pl-0.5">Explore Top OSS</span>
              <span aria-hidden className={ctaPrimaryIconChipClass}>
                <ArrowUpRight
                  className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                  strokeWidth={2.25}
                />
              </span>
            </Link>
          </div>
        ) : (
          /* Same grid + card chrome as Top OSS home */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {items.map((b) => {
              const logo =
                b.logoUrl || `https://github.com/${b.repoOwner}.png`;
              const title = b.repoName || b.repoFullName;

              return (
                <article
                  key={b.id}
                  onClick={() => openRepo(b)}
                  className="outline outline-1 outline-transparent transition duration-100 ease-out group relative flex flex-col items-start gap-4 w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] p-5 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu cursor-pointer hover:bg-[#1A1A1A] min-h-[200px] sm:min-h-[220px]"
                >
                  {/* Remove bookmark — top right, same spot as home actions */}
                  <button
                    type="button"
                    title="Remove bookmark"
                    aria-label="Remove bookmark"
                    onClick={(e) => remove(e, b.repoFullName)}
                    disabled={removing === b.repoFullName}
                    className="absolute top-3 right-3 z-[5] inline-flex size-8 items-center justify-center rounded-md bg-transparent text-neutral-500 hover:text-rose-300 transition-colors"
                  >
                    {removing === b.repoFullName ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>

                  {/* Logo + name + desc — fixed square logo */}
                  <div className="relative z-[2] flex items-center gap-3 w-full pr-10">
                    <div className="relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
                      <Image
                        src={logo}
                        alt={`${title} avatar`}
                        fill
                        className="object-cover"
                        unoptimized
                        sizes="56px"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
                      <h3 className="font-medium text-white text-sm sm:text-base truncate leading-snug">
                        {title}
                      </h3>
                      <p className="text-[11px] text-neutral-600 truncate">
                        {b.repoFullName}
                      </p>
                      {b.description ? (
                        <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                          {b.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Badges row — same style as home language pills */}
                  <div className="relative z-[2] flex flex-wrap items-center gap-2">
                    {b.language ? (
                      <span
                        className={cn(
                          "capitalize whitespace-nowrap font-semibold text-xs px-2.5 py-1 rounded-md border",
                          languageBadgeClass(b.language),
                        )}
                      >
                        {b.language}
                      </span>
                    ) : null}
                  </div>

                  {/* Stats — same dotted rows as home */}
                  <ul className="relative z-[2] flex flex-col gap-y-1.5 w-full mt-auto">
                    <StatRow
                      label="Stars"
                      value={formatCountLocale(b.stargazersCount)}
                    />
                    <StatRow
                      label="Repo"
                      value={b.repoFullName}
                    />
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
