"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, useRef, useCallback } from "react";
import {
  MessageCircle,
  Send,
  Heart,
  Repeat2,
  Share2,
  ThumbsDown,
  Image as ImageIcon,
  X,
  MoreHorizontal,
  ArrowLeft,
} from "lucide-react";
import Image from "next/image";
import { useCachedSession } from "@/lib/use-cached-session";
import Link from "next/link";
import { toast } from "sonner";
import { datasite } from "@/lib/datasite";

interface Post {
  id: string;
  title: string;
  body: string;
  orgSlug: string | null;
  imageUrl?: string | null;
  createdAt: string;
  authorName?: string | null;
  authorImage?: string | null;
  authorId?: string;
  authorGithubUsername?: string | null;
  authorIsPremium?: boolean;
  authorPremiumExpiresAt?: string | null;
  likeCount?: number;
  repostCount?: number;
  dislikeCount?: number;
  hasLiked?: boolean;
  hasReposted?: boolean;
  hasDisliked?: boolean;
}

interface OrgSummary {
  slug: string;
  name: string;
}

export default function ForumClient() {
  const { data: session } = useCachedSession();
  const isAuthed = !!session?.user;

  // Premium check (same pattern as AlertsClient etc.)
  const typedSession = session as any;
  const premiumExpiresAt = typedSession?.user?.premiumExpiresAt;
  const isPremiumExpired =
    premiumExpiresAt && new Date(premiumExpiresAt) <= new Date();
  const isPremium = !!typedSession?.user?.isPremium && !isPremiumExpired;

  // Expanded posts for full text (click to read more in feed)
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailPostId, setDetailPostId] = useState<string | null>(null);

  // Infinite scroll / pagination optimization: load 25 at a time
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [currentOffset, setCurrentOffset] = useState(0);

  const [posts, setPosts] = useState<Post[]>([]);
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  // @mention support
  const [mentionSuggestions, setMentionSuggestions] = useState<OrgSummary[]>(
    [],
  );
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // delayed persist for social actions (UI updates immediately)
  const actionTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const pendingToggleCounts = useRef<
    Record<string, { like: number; repost: number; dislike: number }>
  >({});

  // Optimized load: only 25 posts initially, append more on scroll to end (infinite scroll)
  // Uses backend pagination + ranking (25 per page)
  const loadPosts = useCallback(
    async (append = false) => {
      if (append && (loadingMore || !hasMore)) return;
      if (append) setLoadingMore(true);
      else setLoading(true);

      const offset = append ? currentOffset : 0;

      try {
        const res = await fetch(`/api/forum/posts?offset=${offset}&limit=25`);
        const data = await res.json();
        const newPosts = data.posts || [];

        if (append) {
          setPosts((prev) => [...prev, ...newPosts]);
          setCurrentOffset(offset + newPosts.length);
        } else {
          setPosts(newPosts);
          setCurrentOffset(newPosts.length);
        }

        setHasMore(newPosts.length === 25);
      } catch {
        if (append) setHasMore(false);
      } finally {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [currentOffset, hasMore, loadingMore],
  );

  useEffect(() => {
    // initial load 25 posts (optimized)
    loadPosts(false);

    // load orgs for @ mentions (independent)
    fetch("/api/gsoc")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) {
          const list = d
            .map((o: any) => ({
              slug:
                o.slug ||
                (o.name || "")
                  .toLowerCase()
                  .replace(/\s+/g, "-")
                  .replace(/[^a-z0-9-]/g, ""),
              name: o.name || o.slug,
            }))
            .filter((o: OrgSummary) => o.slug && o.name);
          setOrgs(list);
        }
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll observer: when the sentinel reaches end, load next 25
  useEffect(() => {
    if (!hasMore || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadPosts(true);
        }
      },
      { threshold: 0.1, rootMargin: "100px" },
    );

    const current = loadMoreRef.current;
    if (current) observer.observe(current);

    return () => {
      if (current) observer.unobserve(current);
    };
  }, [hasMore, loadingMore, loadPosts]);

  // Auto-load more pages if we have a detailPostId (from hash/link) that isn't in current loaded set yet.
  // This ensures deep-linked old posts can be shown without loading everything upfront.
  useEffect(() => {
    if (
      detailPostId &&
      posts.length > 0 &&
      !posts.some((p) => p.id === detailPostId) &&
      hasMore &&
      !loadingMore
    ) {
      loadPosts(true);
    }
  }, [detailPostId, posts, hasMore, loadingMore, loadPosts]);

  // Simple textarea onChange: updates body + live @mention suggestions
  function handleBodyChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const value = e.target.value;
    setBody(value);

    // @mention detection (at end of text, after typing @something)
    const lastAtMatch = value.match(/@([a-zA-Z0-9_-]*)$/);
    if (lastAtMatch) {
      const query = lastAtMatch[1].toLowerCase();
      const filtered = orgs
        .filter(
          (o) =>
            o.name.toLowerCase().includes(query) ||
            o.slug.toLowerCase().includes(query),
        )
        .slice(0, 6);
      setMentionSuggestions(filtered);
      setShowMentionSuggestions(filtered.length > 0);
    } else {
      setShowMentionSuggestions(false);
    }
  }

  // Insert @org mention into the plain textarea body (simple string replace for trailing @query)
  function insertOrgMention(org: OrgSummary) {
    const textToInsert = `@${org.slug} `;

    setBody((current) => {
      // Try to replace a trailing @something (or just @)
      const match = current.match(/@[a-zA-Z0-9_-]*$/);
      if (match) {
        return current.slice(0, match.index) + textToInsert;
      } else {
        // append if no partial @ found
        return current + (current.endsWith(" ") || current.length === 0 ? "" : " ") + textToInsert;
      }
    });
    setShowMentionSuggestions(false);

    // focus textarea after insert
    setTimeout(() => {
      bodyTextareaRef.current?.focus();
      const ta = bodyTextareaRef.current;
      if (ta) {
        ta.selectionStart = ta.selectionEnd = ta.value.length;
      }
    }, 0);
  }

  function parseMentionsForText(
    text: string,
    keyPrefix: string,
  ): React.ReactNode[] {
    const mentionRe = /@([a-zA-Z0-9_-]+)/g;
    const out: React.ReactNode[] = [];
    let last = 0;
    let m;
    while ((m = mentionRe.exec(text)) !== null) {
      if (m.index > last)
        out.push(
          <span key={`${keyPrefix}-t-${out.length}`}>
            {text.slice(last, m.index)}
          </span>,
        );
      const slug = m[1];
      out.push(
        <Link
          key={`${keyPrefix}-m-${out.length}`}
          href={`/home/gsoc/${slug}`}
          className="text-blue-400 hover:text-blue-300 hover:underline font-medium"
        >
          @{slug}
        </Link>,
      );
      last = mentionRe.lastIndex;
    }
    if (last < text.length)
      out.push(<span key={`${keyPrefix}-e`}>{text.slice(last)}</span>);
    return out;
  }

  // Render body as plain text + clickable @org mentions. No custom formatting syntax anymore.
  function renderPostContent(text: string) {
    const nodes = parseMentionsForText(text, "body");
    return nodes.map((n, i) =>
      typeof n === "string" ? (
        <span key={i} className="whitespace-pre-wrap">
          {n}
        </span>
      ) : (
        <>{n}</>
      ),
    );
  }

  // Delayed persist helpers (UI updates immediately)
  function scheduleDelayed(
    postId: string,
    action: "like" | "repost" | "dislike",
  ) {
    const key = `${postId}:${action}`;
    if (actionTimers.current[key]) {
      clearTimeout(actionTimers.current[key]);
    }
    actionTimers.current[key] = setTimeout(() => {
      void performDelayedToggle(postId, action);
      delete actionTimers.current[key];
    }, 2000);
  }

  async function performDelayedToggle(
    postId: string,
    action: "like" | "repost" | "dislike",
  ) {
    const pKey = postId;
    if (!pendingToggleCounts.current[pKey]) {
      pendingToggleCounts.current[pKey] = { like: 0, repost: 0, dislike: 0 };
    }
    const counts = pendingToggleCounts.current[pKey];
    const net =
      action === "like"
        ? counts.like
        : action === "repost"
          ? counts.repost
          : counts.dislike;

    // reset net for this action
    if (action === "like") counts.like = 0;
    else if (action === "repost") counts.repost = 0;
    else counts.dislike = 0;

    if (net % 2 === 0) return; // even number of toggles since last server -> no-op needed

    const url =
      action === "like"
        ? `/api/forum/posts/${postId}/like`
        : action === "repost"
          ? `/api/forum/posts/${postId}/repost`
          : `/api/forum/posts/${postId}/dislike`;

    try {
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("toggle failed");
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          if (action === "like") return { ...p, hasLiked: !!data.liked };
          if (action === "repost")
            return { ...p, hasReposted: !!data.reposted };
          return { ...p, hasDisliked: !!data.disliked };
        }),
      );
    } catch {
      // keep the UI as user set it (show what they did); next full load will reconcile if needed
    }
  }

  function handleLike(postId: string) {
    if (!isAuthed) {
      toast.error("Login to like posts");
      return;
    }
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const newLiked = !p.hasLiked;
        const delta = newLiked ? 1 : -1;
        return {
          ...p,
          hasLiked: newLiked,
          likeCount: Math.max(0, (p.likeCount || 0) + delta),
        };
      }),
    );
    if (!pendingToggleCounts.current[postId]) {
      pendingToggleCounts.current[postId] = { like: 0, repost: 0, dislike: 0 };
    }
    pendingToggleCounts.current[postId].like++;
    scheduleDelayed(postId, "like");
  }

  function handleRepost(postId: string) {
    if (!isAuthed) {
      toast.error("Login to repost");
      return;
    }
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const newReposted = !p.hasReposted;
        const delta = newReposted ? 1 : -1;
        return {
          ...p,
          hasReposted: newReposted,
          repostCount: Math.max(0, (p.repostCount || 0) + delta),
        };
      }),
    );
    if (!pendingToggleCounts.current[postId]) {
      pendingToggleCounts.current[postId] = { like: 0, repost: 0, dislike: 0 };
    }
    pendingToggleCounts.current[postId].repost++;
    scheduleDelayed(postId, "repost");
  }

  function handleDislike(postId: string) {
    if (!isAuthed) {
      toast.error("Login to dislike posts");
      return;
    }
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const newDisliked = !p.hasDisliked;
        const delta = newDisliked ? 1 : -1;
        return {
          ...p,
          hasDisliked: newDisliked,
          dislikeCount: Math.max(0, (p.dislikeCount || 0) + delta),
        };
      }),
    );
    if (!pendingToggleCounts.current[postId]) {
      pendingToggleCounts.current[postId] = { like: 0, repost: 0, dislike: 0 };
    }
    pendingToggleCounts.current[postId].dislike++;
    scheduleDelayed(postId, "dislike");
  }

  // Expand/collapse full post text on click (for truncation in feed)
  const togglePost = (id: string, e?: React.MouseEvent) => {
    if (e) {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [data-menu]")) return;
    }
    setExpandedPosts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const openDetail = (id: string) => {
    setDetailPostId(id);
    setExpandedPosts((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const closeDetail = () => {
    setDetailPostId(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  };

  const clearComposer = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setTitle("");
    setBody("");
    setImageFile(null);
    setImagePreview("");
    setShowMentionSuggestions(false);
  };


  // Close menu on outside click
  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    document.addEventListener("mousedown", close, { once: true });
    return () => document.removeEventListener("mousedown", close);
  }, [openMenuId]);

  // Initialize detail from hash (for direct links to post "detail")
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      setDetailPostId(hash);
      setExpandedPosts((prev) => {
        const next = new Set(prev);
        next.add(hash);
        return next;
      });
    }
  }, []);

  // Focus the (now plain) textarea when composer opens
  useEffect(() => {
    if (showForm && bodyTextareaRef.current) {
      // small delay so the element is mounted/visible
      const t = setTimeout(() => bodyTextareaRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [showForm]);

  async function submitPost(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!isAuthed) {
      toast.error("Login to post");
      return;
    }
    if (!title.trim() || !body.trim()) {
      toast.error("Title and caption required");
      return;
    }
    const lim = 1100;
    if (body.length > lim) {
      toast.error(`Caption too long (max ${lim} characters)`);
      return;
    }
    setSubmitting(true);
    try {
      let uploadedImageUrl: string | null = null;
      if (imageFile) {
        const fd = new FormData();
        fd.append("image", imageFile);
        const upRes = await fetch("/api/forum/upload-image", {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) {
          const err = await upRes.json().catch(() => ({}));
          throw new Error(err.error || "Image upload failed");
        }
        const upData = await upRes.json();
        uploadedImageUrl = upData.imageUrl || null;
        datasite.track("file_uploaded");
      }

      // derive orgSlug from first @mention in caption
      let derivedOrgSlug: string | null = null;
      const m = body.match(/@([a-zA-Z0-9_-]+)/);
      if (m) {
        const cand = m[1];
        if (orgs.some((o) => o.slug === cand)) derivedOrgSlug = cand;
      }

      const res = await fetch("/api/forum/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          orgSlug: derivedOrgSlug,
          imageUrl: uploadedImageUrl,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to post");
      }
      const { post: inserted } = await res.json();

      // Optimistic insert so the new post appears instantly at the top (even before full reload)
      // This fixes the issue where "after posted, it did not show, old ones were showing"
      const optimistic: Post = {
        id: inserted.id,
        title: inserted.title,
        body: inserted.body,
        orgSlug: inserted.orgSlug || null,
        imageUrl: inserted.imageUrl || null,
        createdAt: inserted.createdAt || new Date().toISOString(),
        authorName: session?.user?.name || "You",
        authorImage: session?.user?.image || null,
        authorIsPremium: isPremium,
        likeCount: 0,
        repostCount: 0,
        dislikeCount: 0,
        hasLiked: false,
        hasReposted: false,
        hasDisliked: false,
      };
      setPosts((prev) => [
        optimistic,
        ...prev.filter((p) => p.id !== optimistic.id),
      ]);

      toast.success("Post published!");
      clearComposer();
      setShowForm(false);

      // Background reload first page to reconcile (new post will be at top due to recency/ranking)
      setTimeout(() => {
        loadPosts(false).catch(() => {});
      }, 1200);
    } catch (e: any) {
      toast.error(e.message || "Failed to post. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-2xl font-medium">
          <MessageCircle className="text-yellow-400" /> Community Forum
        </div>
        {isAuthed && (
          <button
            onClick={() => {
              if (showForm) {
                clearComposer();
              }
              setShowForm(!showForm);
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm rounded hover:bg-yellow-500/20"
          >
            <Send size={14} /> {showForm ? "Cancel" : "New Post"}
          </button>
        )}
      </div>

      {showForm && isAuthed && (
        <form
          onSubmit={submitPost}
          className="mb-8 border border-neutral-800/60 bg-[#181819] rounded p-4 shadow-sm focus-within:border-yellow-500/40 transition-colors"
        >
          {/* Headline - subtle, integrated like a Twitter "add title" */}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a headline (required)"
            className="w-full bg-transparent border-b border-neutral-800 pb-2 mb-2 text-[15px] font-semibold placeholder:text-neutral-500 focus:outline-none focus:border-yellow-500/40"
            maxLength={160}
            required
          />

          {/* Plain text caption (no more rich formatting like **bold**, *italic*, ==highlight==, __underline__ etc.) */}
          <div className="relative">
            <textarea
              ref={bodyTextareaRef}
              value={body}
              onChange={handleBodyChange}
              placeholder="Write your post... (plain text, @org to mention gsoc orgs)"
              className="w-full min-h-[90px] max-h-[240px] overflow-auto bg-transparent text-[15px] leading-snug placeholder:text-neutral-500 focus:outline-none whitespace-pre-wrap break-words border border-neutral-700 rounded p-2 resize-y"
              style={{ caretColor: "white" }}
              onFocus={() => {
                // re-trigger mention check in case user focuses with @ already at end
                const lastAtMatch = body.match(/@([a-zA-Z0-9_-]*)$/);
                if (lastAtMatch) {
                  const query = lastAtMatch[1].toLowerCase();
                  const filtered = orgs
                    .filter(
                      (o) =>
                        o.name.toLowerCase().includes(query) ||
                        o.slug.toLowerCase().includes(query),
                    )
                    .slice(0, 6);
                  setMentionSuggestions(filtered);
                  setShowMentionSuggestions(filtered.length > 0);
                }
              }}
            />
            {showMentionSuggestions && mentionSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-44 overflow-auto bg-[#111113] border border-neutral-700 rounded-xl shadow-2xl text-sm py-1">
                {mentionSuggestions.map((org, idx) => (
                  <div
                    key={idx}
                    onClick={() => insertOrgMention(org)}
                    className="px-4 py-2 hover:bg-neutral-800 cursor-pointer flex items-center justify-between active:bg-neutral-700"
                  >
                    <span className="font-medium">{org.name}</span>
                    <span className="text-xs text-neutral-500">
                      @{org.slug}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Small responsive image preview + remove (when an image is selected) */}
          {imagePreview && (
            <div className="mt-2 relative inline-block max-w-full">
              <img
                src={imagePreview}
                alt="selected"
                className="max-h-40 rounded border border-neutral-700 object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  if (imagePreview) URL.revokeObjectURL(imagePreview);
                  setImageFile(null);
                  setImagePreview("");
                }}
                className="absolute -top-1 -right-1 bg-black/70 hover:bg-black border border-white/30 rounded-full p-0.5 cursor-pointer transition"
                title="Remove image"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Bottom toolbar - Twitter/Instagram style with Cancel + Post together */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-neutral-800">
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-yellow-500/10 text-yellow-400 cursor-pointer transition active:bg-yellow-500/20">
                <ImageIcon size={18} />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      if (imagePreview) URL.revokeObjectURL(imagePreview);
                      setImageFile(f);
                      setImagePreview(URL.createObjectURL(f));
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              {(() => {
                const lim = 1100;
                const over = body.length > lim;
                return (
                  <>
                    <span
                      className={`text-[10px] tabular-nums ${over ? "text-red-500" : body.length > lim * 0.85 ? "text-yellow-500" : "text-neutral-500"}`}
                    >
                      {body.length}/{lim}
                    </span>
                    <span className="text-[9px] text-neutral-500 ml-1">
                      max {lim}
                    </span>
                  </>
                );
              })()}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearComposer();
                  setShowForm(false);
                }}
                className="px-4 py-1.5 text-sm border border-neutral-700 rounded-full hover:bg-neutral-800 transition"
              >
                Cancel
              </button>
              {(() => {
                const lim = 1100;
                const over = body.length > lim;
                const base =
                  "px-5 py-1.5 text-sm font-semibold rounded-full transition flex items-center gap-1.5 shadow";
                const cls = over
                  ? `${base} bg-red-500/10 text-red-400 border border-red-500/30 cursor-not-allowed`
                  : `${base} bg-yellow-400 hover:bg-yellow-500 active:bg-yellow-600 disabled:opacity-60 disabled:cursor-not-allowed text-black`;
                return (
                  <button
                    type="submit"
                    disabled={
                      submitting || !title.trim() || !body.trim() || over
                    }
                    className={cls}
                  >
                    {submitting ? "Posting..." : "Post"}
                  </button>
                );
              })()}
            </div>
          </div>

          <p className="text-[10px] text-neutral-500 mt-2">
            Be polite and never share your personal or wrong info.
          </p>
        </form>
      )}

      {!isAuthed && (
        <div className="mb-6 text-sm text-neutral-400">
          Login to create posts in the forum.
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="border border-neutral-800/60 p-3 rounded-md bg-[#181819] animate-pulse"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 bg-neutral-700 rounded-full" />
                <div className="h-3 w-20 bg-neutral-700 rounded" />
              </div>
              <div className="h-4 w-2/3 bg-neutral-700 rounded mb-2" />
              <div className="space-y-1 mb-2">
                <div className="h-3 bg-neutral-700 rounded w-full" />
                <div className="h-3 bg-neutral-700 rounded w-4/5" />
              </div>
              <div className="h-16 bg-neutral-700 rounded" />
              <div className="mt-3 flex gap-4">
                <div className="h-3 w-6 bg-neutral-700 rounded" />
                <div className="h-3 w-6 bg-neutral-700 rounded" />
                <div className="h-3 w-6 bg-neutral-700 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-10 text-neutral-400 border border-neutral-800/50 rounded-md">
          No posts yet. Be the first!
        </div>
      ) : (
        <div className="space-y-4">
          {detailPostId && (
            <button
              onClick={closeDetail}
              className="mb-2 inline-flex items-center gap-2 text-sm text-yellow-400 hover:text-yellow-300 hover:underline"
            >
              <ArrowLeft size={16} /> Back to forum
            </button>
          )}

          {(detailPostId
            ? posts.filter((p) => p.id === detailPostId)
            : posts
          ).map((post) => (
            <div
              key={post.id}
              className="border border-neutral-800/60 p-3 rounded-md bg-[#181819] relative"
            >
              {/* author */}
              {post.authorName && (
                <div className="flex items-center gap-2 mb-1 text-xs text-neutral-400">
                  {post.authorImage && (
                    <img
                      src={post.authorImage}
                      className="w-5 h-5 rounded-full object-cover"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={20}
                      height={20}
                    />
                  )}
                  <span
                    style={{ display: "flex", alignItems: "center", gap: 4 }}
                  >
                    Posted by {post.authorName}
                    {" "}
                  </span>
                </div>
              )}

              {/* 3-dot menu for post info (e.g. ID) */}
              <div className="absolute top-3 right-3 z-10" data-menu>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === post.id ? null : post.id);
                  }}
                  className="p-1 rounded-full text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60 transition"
                  title="Post info"
                >
                  <MoreHorizontal size={15} />
                </button>
                {openMenuId === post.id && (
                  <div
                    className="absolute right-0 top-full mt-1 w-44 bg-[#181819] border border-neutral-700 rounded-lg shadow-xl text-sm py-1 z-50"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-3 py-1 text-[10px] uppercase tracking-widest text-neutral-500 border-b border-neutral-700">
                      Post info
                    </div>
                    <div className="px-3 py-2 text-xs font-mono text-neutral-300 break-all select-all">
                      ID: {post.id}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(post.id);
                        toast.success("Post ID copied");
                        setOpenMenuId(null);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-neutral-800 text-xs"
                    >
                      Copy ID
                    </button>
                  </div>
                )}
              </div>

              {/* Clickable content area: opens detail view (or toggles in detail) */}
              <div
                className="cursor-pointer"
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest("a, button, [data-menu]")) return;
                  if (detailPostId) {
                    togglePost(post.id, e);
                  } else {
                    openDetail(post.id);
                  }
                }}
              >
                <div className="font-semibold text-[15.5px] text-white leading-tight tracking-[-0.1px]">
                  {post.title}
                </div>

                {/* caption / body (truncated in feed unless expanded) */}
                <div className="mt-1.5 text-[14.5px] text-neutral-300 leading-snug">
                  {(() => {
                    const isExp = expandedPosts.has(post.id);
                    const isDetail = detailPostId === post.id;
                    const txt = post.body || "";
                    const showFull = isDetail || isExp || txt.length <= 150;
                    const display = showFull
                      ? txt
                      : txt.slice(0, 150).trimEnd() + "...";
                    return renderPostContent(display);
                  })()}
                </div>

                {/* image at bottom (after title + caption), not too tall, social style + Next.js optimize where possible */}
                {post.imageUrl && (
                  <div className="mt-3">
                    <Image
                      src={post.imageUrl}
                      alt="post media"
                      width={700}
                      height={420}
                      className="max-h-[210px] w-full rounded-xl border border-neutral-800 object-contain bg-[#0a0a0a]"
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 700px"
                    />
                  </div>
                )}
              </div>

              {/* date (no duplicate org mention here — only shown inline in caption if @tagged) */}
              <div className="mt-2.5 text-[10px] text-neutral-500">
                {new Date(post.createdAt).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </div>

              <div className="mt-2 flex items-center gap-2 text-xs text-neutral-400 border-t border-neutral-800/50 pt-2">
                <button
                  onClick={() => handleLike(post.id)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded transition cursor-pointer hover:bg-neutral-800/60 ${post.hasLiked ? "text-red-500" : "hover:text-red-400"}`}
                  title="Like"
                >
                  <Heart
                    size={15}
                    className={post.hasLiked ? "fill-current" : ""}
                  />{" "}
                  {post.likeCount || 0}
                </button>

                <button
                  onClick={() => handleRepost(post.id)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded transition cursor-pointer hover:bg-neutral-800/60 ${post.hasReposted ? "text-green-400" : "hover:text-green-400"}`}
                  title="Repost"
                >
                  <Repeat2
                    size={15}
                    className={post.hasReposted ? "fill-current" : ""}
                  />{" "}
                  {post.repostCount || 0}
                </button>

                <button
                  onClick={() => handleDislike(post.id)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded transition cursor-pointer hover:bg-neutral-800/60 ${post.hasDisliked ? "text-orange-400" : "hover:text-orange-400"}`}
                  title="Dislike"
                >
                  <ThumbsDown
                    size={15}
                    className={post.hasDisliked ? "fill-current" : ""}
                  />{" "}
                  {post.dislikeCount || 0}
                </button>

                <button
                  onClick={() => {
                    const url = `${window.location.origin}/home/forum#${post.id}`;
                    navigator.clipboard.writeText(url);
                    toast.success("Link copied to clipboard");
                  }}
                  className="flex items-center gap-1.5 px-2 py-1 rounded transition cursor-pointer hover:bg-neutral-800/60 hover:text-yellow-300 ml-1"
                  title="Share"
                >
                  <Share2 size={15} /> Share
                </button>
              </div>
            </div>
          ))}
          {!detailPostId && hasMore && (
            <div
              ref={loadMoreRef}
              className="py-6 text-center text-xs text-neutral-500"
            >
              {loadingMore ? "Loading more posts..." : "Scroll for more"}
            </div>
          )}
        </div>
      )}

      <div className="mt-8 text-xs text-neutral-500">
        Be polite and never share your personal or wrong info.
      </div>
    </div>
  );
}
