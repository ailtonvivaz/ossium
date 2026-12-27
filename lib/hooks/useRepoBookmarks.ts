"use client";

import { useCallback, useEffect, useState } from "react";
import {
  clearLocalBookmarks,
  loadLocalBookmarks,
  saveLocalBookmarks,
  type BookmarkPayload,
} from "@/lib/bookmarks";
import { parseRepoFullName } from "@/lib/github/repo-name";
import { useCachedSession } from "@/lib/use-cached-session";

/**
 * OSS repo bookmarks: persisted to the server when signed in,
 * localStorage when guest. Migrates local keys once after login.
 */
export function useRepoBookmarks() {
  const { data: session, isPending } = useCachedSession();
  const userId = session?.user?.id ?? null;
  const [ready, setReady] = useState(false);
  const [bookmarked, setBookmarked] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setBookmarked(loadLocalBookmarks());
      setReady(true);
      return;
    }

    try {
      // One-time migrate of guest localStorage bookmarks — only clear on success
      const local = loadLocalBookmarks();
      if (local.size > 0) {
        try {
          const mig = await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repos: [...local] }),
          });
          if (mig.ok) {
            clearLocalBookmarks();
          }
          // On failure leave localStorage intact for a later retry
        } catch {
          /* keep local; continue to load server set */
        }
      }

      const res = await fetch("/api/bookmarks");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      const keys = new Set<string>(
        (data.bookmarks || []).map((b: { repoFullName: string }) =>
          (b.repoFullName || "").toLowerCase(),
        ),
      );
      // If migrate failed, merge remaining local keys so UI stays complete
      for (const k of loadLocalBookmarks()) keys.add(k);
      setBookmarked(keys);
    } catch {
      // Fall back to whatever we have locally
      setBookmarked(loadLocalBookmarks());
    } finally {
      setReady(true);
    }
  }, [userId]);

  useEffect(() => {
    if (isPending) return;
    setReady(false);
    void refresh();
  }, [isPending, refresh]);

  const isBookmarked = useCallback(
    (repo: string) => {
      const key = parseRepoFullName(repo);
      return key ? bookmarked.has(key) : false;
    },
    [bookmarked],
  );

  const toggle = useCallback(
    async (
      repo: string,
      meta?: Omit<BookmarkPayload, "repoFullName">,
    ): Promise<{ bookmarked: boolean; error?: string }> => {
      const key = parseRepoFullName(repo);
      if (!key) return { bookmarked: false, error: "Invalid repository" };
      if (busy === key) return { bookmarked: bookmarked.has(key) };

      const next = !bookmarked.has(key);
      setBusy(key);
      // Optimistic
      setBookmarked((prev) => {
        const s = new Set(prev);
        if (next) s.add(key);
        else s.delete(key);
        return s;
      });

      try {
        if (!userId) {
          const local = loadLocalBookmarks();
          if (next) local.add(key);
          else local.delete(key);
          saveLocalBookmarks(local);
          return { bookmarked: next };
        }

        if (next) {
          const res = await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              repoFullName: key,
              description: meta?.description ?? null,
              language: meta?.language ?? null,
              stargazersCount: meta?.stargazersCount ?? null,
              logoUrl: meta?.logoUrl ?? null,
              htmlUrl: meta?.htmlUrl ?? `https://github.com/${key}`,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            // Revert
            setBookmarked((prev) => {
              const s = new Set(prev);
              s.delete(key);
              return s;
            });
            return {
              bookmarked: false,
              error: data.error || "Failed to bookmark",
            };
          }
          return { bookmarked: true };
        }

        const res = await fetch(
          `/api/bookmarks?repo=${encodeURIComponent(key)}`,
          { method: "DELETE" },
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setBookmarked((prev) => {
            const s = new Set(prev);
            s.add(key);
            return s;
          });
          return {
            bookmarked: true,
            error: data.error || "Failed to remove bookmark",
          };
        }
        return { bookmarked: false };
      } catch {
        setBookmarked((prev) => {
          const s = new Set(prev);
          if (next) s.delete(key);
          else s.add(key);
          return s;
        });
        return {
          bookmarked: !next,
          error: "Network error",
        };
      } finally {
        setBusy(null);
      }
    },
    [bookmarked, busy, userId],
  );

  return {
    ready,
    bookmarked,
    isBookmarked,
    toggle,
    refresh,
    isLoggedIn: Boolean(userId),
    count: bookmarked.size,
  };
}
