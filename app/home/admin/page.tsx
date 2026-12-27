"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCachedSession } from "@/lib/use-cached-session";
import {
  AlertCircle,
  Briefcase,
  FileText,
  Shield,
  Users,
  MessageCircle,
  Trash2,
  Eye,
  FolderGit2,
  Lightbulb,
  BadgeCheck,
} from "lucide-react";
import { useEffect, useState, useCallback, lazy, Suspense } from "react";
import Image from "next/image";
import AdminUserSearch from "@/components/admin/AdminUserSearch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  adminBtn,
  adminBtnDanger,
  adminInput,
  adminMeta,
} from "@/lib/theme/admin-ui";

// Lazy load heavy components for better performance
const AdminPRValidation = lazy(
  () => import("@/components/admin/AdminPRValidation"),
);
const AuditLogs = lazy(() => import("@/components/admin/AuditLogs"));
const AdminOssSubmissions = lazy(
  () => import("@/components/admin/AdminOssSubmissions"),
);
const AdminJobsManagement = lazy(
  () => import("@/components/admin/AdminJobsManagement"),
);
const AdminClaimsManagement = lazy(
  () => import("@/components/admin/AdminClaimsManagement"),
);

interface PendingTip {
  id: string;
  gsocOrgSlug: string | null;
  year: number | null;
  question: string;
  answer: string;
  createdAt: string;
  submittedBy: string;
  submitterName?: string | null;
  submitterEmail?: string | null;
  submitterGithub?: string | null;
  submitterIsPremium?: boolean | null;
  submitterImage?: string | null;
}

interface UserData {
  user: {
    id: string;
    name: string;
    githubUsername: string | null;
    githubConnected: boolean;
  };
}

type TabType =
  | "jobs"
  | "claims"
  | "pr-validation"
  | "audit-logs"
  | "tips"
  | "forum-posts"
  | "user-lookup"
  | "oss-submissions";

const ADMIN_TABS: {
  id: TabType;
  label: string;
  description: string;
  icon: typeof Shield;
}[] = [
  {
    id: "jobs",
    label: "Job Posts",
    description: "Manage marketplace listings",
    icon: Briefcase,
  },
  {
    id: "claims",
    label: "Claims",
    description: "Manage claimed repositories",
    icon: BadgeCheck,
  },
  {
    id: "pr-validation",
    label: "PR Validation",
    description: "Validate contributor PRs",
    icon: Users,
  },
  {
    id: "oss-submissions",
    label: "OSS Submissions",
    description: "Review project submissions",
    icon: FolderGit2,
  },
  {
    id: "tips",
    label: "GSoC Tips",
    description: "Approve and edit tips",
    icon: Lightbulb,
  },
  {
    id: "forum-posts",
    label: "Forum",
    description: "Moderate forum posts",
    icon: MessageCircle,
  },
  {
    id: "audit-logs",
    label: "Audit Logs",
    description: "Admin action history",
    icon: FileText,
  },
  {
    id: "user-lookup",
    label: "User Lookup",
    description: "Find users by id or email",
    icon: Users,
  },
];

export default function AdminPanelPage() {
  const { data: session, isPending: sessionLoading } = useCachedSession();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("jobs");
  const [adminTargetUserId, setAdminTargetUserId] = useState<string | null>(
    null,
  );
  const [adminTargetUserInfo, setAdminTargetUserInfo] = useState<{
    name: string;
    githubUsername: string | null;
  } | null>(null);
  const [pendingTips, setPendingTips] = useState<PendingTip[]>([]);
  const [tipsLoading, setTipsLoading] = useState(false);
  const [targetUserData, setTargetUserData] = useState<UserData | null>(null);

  // Forum posts management (admin delete any post)
  const [forumPosts, setForumPosts] = useState<any[]>([]);
  const [forumLoading, setForumLoading] = useState(false);
  const [manualDeleteId, setManualDeleteId] = useState("");
  const [viewingPost, setViewingPost] = useState<any>(null);

  // User lookup (by id or email) - only show details after a successful search
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // GSoC Tips full management (by ID, edit, delete, all tips list)
  const [allTips, setAllTips] = useState<any[]>([]);
  const [allTipsLoading, setAllTipsLoading] = useState(false);
  const [manageTipId, setManageTipId] = useState("");
  const [loadedTip, setLoadedTip] = useState<any>(null);
  const [editQ, setEditQ] = useState("");
  const [editA, setEditA] = useState("");
  const [editOrg, setEditOrg] = useState("");
  const [editApproved, setEditApproved] = useState(false);
  const [manageLoading, setManageLoading] = useState(false);

  useEffect(() => {
    async function checkAdmin() {
      try {
        const res = await fetch("/api/admin/status");
        const data = await res.json();
        setIsAdmin(data.isAdmin || false);
      } catch (error) {
        console.error("Error checking admin status:", error);
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    if (!sessionLoading && session?.user?.email) {
      checkAdmin();
    } else if (!sessionLoading && !session?.user?.email) {
      setLoading(false);
    }
  }, [session?.user?.email, sessionLoading]);

  const loadPendingTips = useCallback(async () => {
    setTipsLoading(true);
    try {
      const res = await fetch("/api/gsoc/tips?pending=1&limit=100");
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to load pending tips");
        setPendingTips([]);
      } else {
        setPendingTips((data.tips || []).filter((t: any) => !t.approved));
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to load pending tips");
      setPendingTips([]);
    }
    setTipsLoading(false);
  }, []);

  const loadForumPosts = useCallback(async () => {
    setForumLoading(true);
    try {
      const res = await fetch("/api/forum/posts?limit=30");
      const data = await res.json();
      setForumPosts(data.posts || []);
    } catch {}
    setForumLoading(false);
  }, []);

  const loadAllTips = useCallback(async () => {
    setAllTipsLoading(true);
    try {
      const res = await fetch("/api/gsoc/tips?all=1&limit=50");
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to load tips");
        setAllTips([]);
      } else {
        setAllTips(data.tips || []);
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to load tips");
      setAllTips([]);
    }
    setAllTipsLoading(false);
  }, []);

  const loadTipById = async (idOverride?: string) => {
    const targetId = (idOverride || manageTipId).trim();
    if (!targetId) return;
    setManageLoading(true);
    try {
      const res = await fetch(
        `/api/gsoc/tips?id=${encodeURIComponent(targetId)}`
      );
      const data = await res.json();
      if (!res.ok || !data.tips?.length) {
        toast.error(data.error || "Tip not found");
        setLoadedTip(null);
      } else {
        const tip = data.tips[0];
        setLoadedTip(tip);
        setEditQ(tip.question || "");
        setEditA(tip.answer || "");
        setEditOrg(tip.gsocOrgSlug || "");
        setEditApproved(!!tip.approved);
        setManageTipId(tip.id);
        toast.success("Tip loaded for management");
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to load tip by ID");
      setLoadedTip(null);
    } finally {
      setManageLoading(false);
    }
  };

  const saveTipEdit = async () => {
    if (!loadedTip?.id) return;

    const trimmedOrg = editOrg.trim();
    if (!trimmedOrg) {
      toast.error("Org slug is required — cannot be blank (tips must be tied to a specific org)");
      return;
    }

    setManageLoading(true);
    try {
      const body: any = {
        id: loadedTip.id,
        question: editQ.trim(),
        answer: editA.trim(),
        gsocOrgSlug: trimmedOrg,
        approved: !!editApproved,
      };
      const res = await fetch("/api/gsoc/tips", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Update failed");
      }
      toast.success("Tip updated successfully");
      // reload the loaded tip
      await loadTipById(loadedTip.id);
      // refresh lists
      loadPendingTips();
      if (allTips.length > 0) loadAllTips();
    } catch (e: any) {
      toast.error(e?.message || "Failed to update tip");
    } finally {
      setManageLoading(false);
    }
  };

  const deleteTipById = async (idOverride?: string) => {
    const targetId = (idOverride || loadedTip?.id || manageTipId).trim();
    if (!targetId) return;
    if (!confirm(`Permanently delete tip ${targetId}? This cannot be undone.`))
      return;
    setManageLoading(true);
    try {
      const res = await fetch(
        `/api/gsoc/tips?id=${encodeURIComponent(targetId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Delete failed");
      }
      toast.success("Tip deleted");
      if (loadedTip?.id === targetId) {
        setLoadedTip(null);
        setManageTipId("");
      }
      loadPendingTips();
      if (allTips.length > 0) loadAllTips();
      // also remove from local allTips list
      setAllTips((prev) => prev.filter((t) => t.id !== targetId));
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete tip");
    } finally {
      setManageLoading(false);
    }
  };

  const handleDeleteForumPost = async (postId: string) => {
    if (!confirm(`Delete post ${postId}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/forum/posts/${postId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Delete failed");
      }
      setForumPosts((prev) => prev.filter((p) => p.id !== postId));
      toast.success("Post deleted");
    } catch (e: any) {
      toast.error(e.message || "Failed to delete post");
    }
  };

  const handleDeleteByManualId = async () => {
    const id = manualDeleteId.trim();
    if (!id) return;
    await handleDeleteForumPost(id);
    setManualDeleteId("");
    // refresh list too
    loadForumPosts();
  };

  useEffect(() => {
    if (activeTab === "tips" && isAdmin) {
      loadPendingTips();
    }
    if (activeTab === "forum-posts" && isAdmin) {
      loadForumPosts();
    }
  }, [activeTab, isAdmin, loadPendingTips, loadForumPosts]);

  const fetchTargetUserData = useCallback(async () => {
    if (!adminTargetUserId) return;
    try {
      const res = await fetch(`/api/user/profile?userId=${adminTargetUserId}`);
      if (res.ok) {
        const data = await res.json();
        setTargetUserData(data);
      }
    } catch (error) {
      console.error("Error fetching target user data:", error);
    }
  }, [adminTargetUserId]);

  useEffect(() => {
    if (adminTargetUserId) {
      fetchTargetUserData();
    }
  }, [adminTargetUserId, fetchTargetUserData]);

  const handleUserSelected = (
    userId: string,
    userInfo: { name: string; githubUsername: string | null },
  ) => {
    setAdminTargetUserId(userId);
    setAdminTargetUserInfo(userInfo);
  };

  const handleClearUserSearch = () => {
    setAdminTargetUserId(null);
    setAdminTargetUserInfo(null);
    setTargetUserData(null);
  };

  const performUserLookup = async () => {
    const q = lookupQuery.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      // Try as email (if @) or userId first
      let url = q.includes("@")
        ? `/api/user/profile?email=${encodeURIComponent(q)}`
        : `/api/user/profile?userId=${encodeURIComponent(q)}`;
      let res = await fetch(url);
      let data = await res.json();

      // Fallback: if no @ and failed, also try github username (for convenience)
      if (!res.ok && !q.includes("@")) {
        url = `/api/user/profile?githubUsername=${encodeURIComponent(q)}`;
        res = await fetch(url);
        data = await res.json();
      }

      if (!res.ok || !data.user) {
        setLookupError(data.error || "User not found");
      } else {
        setLookupResult(data);
      }
    } catch (e: any) {
      setLookupError(e?.message || "Lookup failed");
    } finally {
      setLookupLoading(false);
    }
  };

  const clearUserLookup = () => {
    setLookupQuery("");
    setLookupResult(null);
    setLookupError(null);
  };

  const selectTab = (tab: TabType) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(
        null,
        "",
        `${url.pathname}?${url.searchParams.toString()}`
      );
    } catch {
      /* ignore */
    }
  };

  // Restore tab from URL on mount
  useEffect(() => {
    try {
      const tab = new URLSearchParams(window.location.search).get(
        "tab"
      ) as TabType | null;
      if (tab && ADMIN_TABS.some((t) => t.id === tab)) {
        setActiveTab(tab);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const activeMeta = ADMIN_TABS.find((t) => t.id === activeTab) ?? ADMIN_TABS[0];

  if (sessionLoading || loading) {
    return (
      <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden bg-[#0E0F10]">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="mb-5 animate-pulse">
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-7 h-7 bg-neutral-800 rounded" />
              <div className="h-8 w-40 bg-neutral-800 rounded" />
            </div>
            <div className="h-4 w-72 bg-neutral-800 rounded" />
          </div>
          <div className={cn(ossCardVariants.skeleton, "h-14")} />
          <div className={cn(ossCardVariants.skeleton, "min-h-[280px]")} />
        </div>
      </div>
    );
  }

  if (!session?.user?.id) {
    return (
      <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 bg-[#0E0F10] flex items-center justify-center">
        <div className={cn(ossCardVariants.panel, "max-w-md p-8 text-center gap-3")}>
          <Shield className="w-12 h-12 text-white/20 mx-auto" />
          <h1 className="text-xl font-semibold text-white">
            Authentication Required
          </h1>
          <p className="text-sm text-neutral-500">
            Please sign in to access the admin panel.
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 bg-[#0E0F10] flex items-center justify-center">
        <div className={cn(ossCardVariants.panel, "max-w-md p-8 text-center gap-3")}>
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
          <h1 className="text-xl font-semibold text-white">Access Denied</h1>
          <p className="text-sm text-neutral-500">
            You do not have admin privileges.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden bg-[#0E0F10]">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Admin
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            {activeMeta.description}
          </p>
        </div>

        {/* Tabs: text rail, no icon soup */}
        <nav
          className="mb-6 -mx-1 overflow-x-auto scrollbar-none"
          aria-label="Admin sections"
        >
          <ul className="flex gap-0.5 min-w-max border-b border-neutral-800/80 px-1">
            {ADMIN_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap",
                      active
                        ? "text-white"
                        : "text-neutral-500 hover:text-neutral-300"
                    )}
                  >
                    {tab.label}
                    {active ? (
                      <span className="absolute inset-x-2 -bottom-px h-px bg-white" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 min-h-[min(52vh,420px)]">
        <Suspense
          fallback={
            <div className={cn(ossCardVariants.skeleton, "min-h-[240px]")} />
          }
        >

          {activeTab === "jobs" && <AdminJobsManagement />}

          {activeTab === "claims" && <AdminClaimsManagement />}


          {activeTab === "pr-validation" && (
            <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 space-y-6")}>
              <AdminUserSearch
                onUserSelected={handleUserSelected}
                onClear={handleClearUserSearch}
                currentUser={adminTargetUserInfo}
              />
              {(targetUserData?.user.githubConnected || adminTargetUserId) && (
                <div className="pt-4 border-t border-neutral-800/60">
                  <AdminPRValidation
                    targetUserId={adminTargetUserId}
                    githubConnected={
                      targetUserData?.user.githubConnected || false
                    }
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === "audit-logs" && (
            <div className={cn(ossCardVariants.panel, "p-5 sm:p-6")}>
              <AuditLogs />
            </div>
          )}

          {activeTab === "oss-submissions" && (
            <div className={cn(ossCardVariants.panel, "p-5 sm:p-6")}>
              <AdminOssSubmissions />
            </div>
          )}


          {activeTab === "tips" && (
            <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 space-y-6")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium text-white">Pending tips</h3>
                  <p className={cn(adminMeta, "mt-0.5")}>
                    Approve before they show on org Community Tips pages.
                  </p>
                </div>
                <button type="button" onClick={loadPendingTips} className={adminBtn}>
                  Refresh
                </button>
              </div>
              {tipsLoading && (
                <div className="space-y-3">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="border border-neutral-800 p-3 rounded text-sm animate-pulse">
                      <div className="h-3 w-32 bg-neutral-700/50 rounded mb-1" />
                      <div className="h-3 w-20 bg-neutral-700/50 rounded mb-2" />
                      <div className="h-4 w-full bg-neutral-700/50 rounded mb-1" />
                      <div className="h-4 w-3/4 bg-neutral-700/50 rounded" />
                    </div>
                  ))}
                </div>
              )}
              {pendingTips.length === 0 && !tipsLoading && (
                <div className="text-sm text-neutral-400">No pending tips.</div>
              )}
              {pendingTips.map((tip) => (
                <div
                  key={tip.id}
                  className="border-b border-neutral-800/60 py-4 text-sm first:pt-0 last:border-b-0"
                >
                  <div className="text-xs text-neutral-400">
                    Tip ID: <span className="font-mono">{tip.id}</span> • {tip.gsocOrgSlug || <span className="text-red-400">NO ORG (will not appear publicly)</span>}{" "}
                    {tip.year ? `• ${tip.year}` : ""}
                  </div>
                  {tip.createdAt && (
                    <div className="text-[10px] text-neutral-500 mt-0.5">
                      Created: {new Date(tip.createdAt).toLocaleDateString()}
                    </div>
                  )}
                  {/* Submitter details - who wrote the tip: name, id, pfp */}
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-400">
                    {tip.submitterImage ? (
                      <Image
                        src={tip.submitterImage}
                        alt=""
                        width={20}
                        height={20}
                        className="w-5 h-5 rounded-full object-cover border border-neutral-700 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-neutral-700 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <span className="text-neutral-500">Posted by:</span>{" "}
                      {tip.submitterName || "Unknown"}{" "}
                      {tip.submitterGithub && (
                        <span className="text-blue-400">@{tip.submitterGithub}</span>
                      )}{" "}
                      <span className="font-mono text-neutral-600 text-[10px]">
                        ({tip.submittedBy})
                      </span>
                      {tip.submitterEmail && (
                        <span className="text-neutral-500 ml-1">
                          • {tip.submitterEmail}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1">
                    <strong>Q:</strong> {tip.question}
                  </div>
                  <div className="mt-1 text-neutral-300">
                    <strong>A:</strong> {tip.answer}
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch(`/api/gsoc/tips`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: tip.id, approved: true }),
                          });
                          if (!res.ok) throw new Error("Approve failed");
                          toast.success("Tip approved");
                          loadPendingTips();
                        } catch {
                          toast.error("Failed to approve tip");
                        }
                      }}
                      className={adminBtn}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch(`/api/gsoc/tips?id=${tip.id}`, {
                            method: "DELETE",
                          });
                          if (!res.ok) throw new Error("Reject failed");
                          toast.success("Tip rejected");
                          loadPendingTips();
                        } catch {
                          toast.error("Failed to reject tip");
                        }
                      }}
                      className={adminBtnDanger}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
              {pendingTips.length > 0 && (
                <p className="text-[10px] text-neutral-500">
                  Tips are hidden from public until approved here.
                </p>
              )}

              <div className="border-t border-neutral-800/60 pt-6 space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-white">Manage by ID</h3>
                  <p className={cn(adminMeta, "mt-0.5")}>
                    Load any tip to edit Q/A, org slug, or approval. Org slug is required for public display.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    value={manageTipId}
                    onChange={(e) => setManageTipId(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !manageLoading) loadTipById();
                    }}
                    placeholder="Tip ID"
                    className={cn(adminInput, "flex-1 min-w-[200px] font-mono text-xs")}
                  />
                  <button
                    type="button"
                    onClick={() => loadTipById()}
                    disabled={manageLoading || !manageTipId.trim()}
                    className={adminBtn}
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTipById()}
                    disabled={manageLoading || (!manageTipId.trim() && !loadedTip)}
                    className={adminBtnDanger}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={loadAllTips}
                    disabled={allTipsLoading}
                    className={adminBtn}
                  >
                    {allTipsLoading ? "Loading…" : "Recent tips"}
                  </button>
                </div>

                {/* Quick list of all loaded tips */}
                {allTips.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs text-neutral-400">Recent tips (click Load to edit):</div>
                    <div className="max-h-40 overflow-auto space-y-1 text-xs border border-neutral-800 rounded p-2 bg-[#0a0a0b]">
                      {allTips.map((t) => (
                        <div key={t.id} className="flex items-center justify-between gap-2 border-b border-neutral-800 pb-1 last:border-b-0 last:pb-0">
                          <div className="min-w-0 truncate">
                            <span className="font-mono text-neutral-500">{t.id}</span>{" "}
                            {t.gsocOrgSlug || <span className="text-red-400">NO ORG</span>}
                            {t.approved ? " ✓" : " (pending)"}
                            <span className="text-neutral-400 ml-1">by {t.submitterName || t.submittedBy?.slice(0, 8)}</span>
                            {t.createdAt && <span className="text-neutral-500 ml-1">• {new Date(t.createdAt).toLocaleDateString()}</span>}
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={() => loadTipById(t.id)}
                              className="px-1.5 py-0.5 border border-neutral-700 rounded hover:bg-neutral-800 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              onClick={() => deleteTipById(t.id)}
                              className="px-1.5 py-0.5 bg-red-500/10 text-red-400 border border-red-500/30 rounded hover:bg-red-500/20 cursor-pointer"
                            >
                              Del
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Loaded tip editor */}
                {loadedTip && (
                  <div className="rounded-lg border border-neutral-800 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs text-neutral-500">{loadedTip.id}</div>
                        <div className={adminMeta}>
                          Org: {loadedTip.gsocOrgSlug || "none"} ·{" "}
                          {loadedTip.approved ? "Approved" : "Pending"}
                          {loadedTip.createdAt &&
                            ` · ${new Date(loadedTip.createdAt).toLocaleDateString()}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLoadedTip(null);
                          setManageTipId("");
                        }}
                        className={adminBtn}
                      >
                        Close
                      </button>
                    </div>

                    {/* Submitter info with pfp for the loaded tip */}
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      {loadedTip.submitterImage ? (
                        <Image
                          src={loadedTip.submitterImage}
                          alt=""
                          width={20}
                          height={20}
                          className="w-5 h-5 rounded-full object-cover border border-neutral-700"
                        />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-neutral-700" />
                      )}
                      <div>
                        {loadedTip.submitterName || "Unknown"}{" "}
                        {loadedTip.submitterGithub && <span className="text-blue-400">@{loadedTip.submitterGithub}</span>}{" "}
                        <span className="font-mono text-[10px] text-neutral-600">({loadedTip.submittedBy})</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <div className="text-xs text-neutral-400 mb-1">Question</div>
                        <textarea
                          value={editQ}
                          onChange={(e) => setEditQ(e.target.value)}
                          rows={2}
                          className="w-full bg-[#0a0a0b] border border-neutral-700 rounded px-2 py-1 text-sm font-mono resize-y"
                        />
                      </div>
                      <div>
                        <div className="text-xs text-neutral-400 mb-1">Answer</div>
                        <textarea
                          value={editA}
                          onChange={(e) => setEditA(e.target.value)}
                          rows={4}
                          className="w-full bg-[#0a0a0b] border border-neutral-700 rounded px-2 py-1 text-sm font-mono resize-y"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <div className="text-xs text-neutral-400 mb-1">Org slug <span className="text-red-400">*</span> (e.g. &quot;3dtk&quot; — required; the tip only appears on that org&apos;s Community Tips page)</div>
                          <input
                            value={editOrg}
                            onChange={(e) => setEditOrg(e.target.value)}
                            className="w-full bg-[#0a0a0b] border border-neutral-700 rounded px-2 py-1 text-sm font-mono"
                            placeholder="org-slug-here"
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editApproved}
                              onChange={(e) => setEditApproved(e.target.checked)}
                            />
                            Approved (visible publicly)
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={saveTipEdit}
                        disabled={manageLoading}
                        className={adminBtn}
                      >
                        Save edits
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTipById()}
                        disabled={manageLoading}
                        className={adminBtnDanger}
                      >
                        Delete this tip
                      </button>
                    </div>

                    <p className="text-[10px] text-neutral-500">
                      Changes take effect immediately. Public Community Tips only show approved items.
                    </p>
                  </div>
                )}

                {!loadedTip && (
                  <div className="text-xs text-neutral-500 italic">
                    Load a tip by ID (or from the all list above) to edit its content or status here.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "user-lookup" && (
            <div className={cn(ossCardVariants.panel, "p-4 sm:p-5 space-y-4 max-w-2xl")}>
              <div>
                <h3 className="font-medium flex items-center gap-2">
                  <Users className="w-4 h-4" /> User Details Lookup
                </h3>
                <p className="text-xs text-neutral-400">Search by user ID or email. Details only appear after a successful search.</p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !lookupLoading) performUserLookup(); }}
                  placeholder="Enter user ID (uuid) or email..."
                  className="flex-1 bg-[#111113] border border-neutral-700 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-yellow-400/70"
                />
                <button
                  onClick={performUserLookup}
                  disabled={lookupLoading || !lookupQuery.trim()}
                  className="px-4 py-2 bg-yellow-500/10 text-yellow-300 border border-yellow-500/30 rounded text-sm disabled:opacity-50 hover:bg-yellow-500/20 hover:border-yellow-400 cursor-pointer transition"
                >
                  {lookupLoading ? 'Searching...' : 'Search'}
                </button>
                {(lookupResult || lookupError || lookupQuery) && (
                  <button
                    onClick={clearUserLookup}
                    className="px-3 py-2 border border-neutral-700 rounded text-sm hover:bg-neutral-800 cursor-pointer transition"
                  >
                    Clear
                  </button>
                )}
              </div>

              {lookupError && (
                <div className="text-sm text-red-400 border border-red-500/30 bg-red-500/5 p-2 rounded">{lookupError}</div>
              )}

              {/* Only show details if we have a result - "only if i search someone only then show, othertime no" */}
              {lookupResult && lookupResult.user && (
                <div className="border border-neutral-700 rounded-lg p-4 bg-[#111113] space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-lg text-white">{lookupResult.user.name}</div>

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                    <div><span className="text-neutral-500">ID:</span> <span className="font-mono break-all">{lookupResult.user.id}</span></div>
                    <div><span className="text-neutral-500">Email:</span> {lookupResult.user.email} {lookupResult.user.emailVerified ? '✓' : ''}</div>
                    <div><span className="text-neutral-500">GitHub:</span> {lookupResult.user.githubUsername ? `@${lookupResult.user.githubUsername}` : '—'} {lookupResult.user.githubConnected ? '(connected)' : ''}</div>
                    <div><span className="text-neutral-500">Created:</span> {lookupResult.user.createdAt ? new Date(lookupResult.user.createdAt).toLocaleDateString() : '—'}</div>
                    <div><span className="text-neutral-500">GSoC Stage:</span> {lookupResult.user.gsocStage || '—'}</div>
                    <div><span className="text-neutral-500">Location:</span> {lookupResult.user.location || '—'}</div>
                  </div>

                  {lookupResult.user.bio && (
                    <div>
                      <div className="text-neutral-500 text-xs mb-0.5">Bio</div>
                      <div className="text-neutral-300 text-sm">{lookupResult.user.bio}</div>
                    </div>
                  )}

                  {(lookupResult.user.website || lookupResult.user.twitterHandle) && (
                    <div className="text-xs">
                      {lookupResult.user.website && <div><span className="text-neutral-500">Web:</span> <a href={lookupResult.user.website} target="_blank" className="text-blue-400 hover:underline">{lookupResult.user.website}</a></div>}
                      {lookupResult.user.twitterHandle && <div><span className="text-neutral-500">X:</span> @{lookupResult.user.twitterHandle}</div>}
                    </div>
                  )}

                  {lookupResult.stats && (
                    <div className="pt-2 border-t border-neutral-700 text-[10px] text-neutral-400">
                      Stats available (contributions tracked via GitHub)
                    </div>
                  )}

                  <div className="pt-2 text-[10px] text-neutral-500 border-t border-neutral-700">
                    Full raw data available in response. Use ID for other admin actions (e.g. PR validation).
                  </div>
                </div>
              )}

              {!lookupResult && !lookupError && (
                <div className="text-xs text-neutral-500 italic">Enter an ID or email above and search — results will appear here only after a match.</div>
              )}
            </div>
          )}

          {activeTab === "forum-posts" && (
            <div className={cn(ossCardVariants.panel, "p-4 sm:p-5 space-y-5")}>
              <div>
                <h3 className="font-medium">Forum Posts — Delete any post</h3>
                <p className="text-xs text-neutral-400">
                  Use the ID input for any post, or delete from the recent list
                  below.
                </p>
              </div>

              {/* Quick delete by ID */}
              <div className="flex gap-2">
                <input
                  value={manualDeleteId}
                  onChange={(e) => setManualDeleteId(e.target.value)}
                  placeholder="Post ID (e.g. abc123xyz)"
                  className="flex-1 bg-[#111113] border border-neutral-700 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-red-500/50"
                />
                <button
                  onClick={handleDeleteByManualId}
                  disabled={!manualDeleteId.trim()}
                  className="px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/30 rounded text-sm disabled:opacity-50 flex items-center gap-1.5 hover:bg-red-500/20 cursor-pointer"
                >
                  <Trash2 size={15} /> Delete by ID
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm">Recent posts (newest first)</div>
                <button
                  onClick={loadForumPosts}
                  className="text-xs px-3 py-1 border border-neutral-700 rounded hover:bg-neutral-800 cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {forumLoading && (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-3 border border-neutral-800 p-3 rounded text-sm bg-[#111113] animate-pulse"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="h-2 w-16 bg-neutral-700 rounded" />
                        <div className="h-3 w-3/4 bg-neutral-700 rounded" />
                        <div className="h-2 w-1/2 bg-neutral-700 rounded" />
                      </div>
                      <div className="h-4 w-4 bg-neutral-700 rounded" />
                    </div>
                  ))}
                </div>
              )}
              {!forumLoading && forumPosts.length === 0 && (
                <div className="text-sm text-neutral-400">No posts.</div>
              )}

              <div className="space-y-2">
                {forumPosts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-3 border border-neutral-800 p-3 rounded text-sm bg-[#111113]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] text-neutral-500 mb-0.5">
                        {p.id}
                      </div>
                      <div className="font-medium truncate">{p.title}</div>
                      <div className="text-xs text-neutral-400 mt-0.5 truncate">
                        by {p.authorName || "unknown"}{" "}

                        • {new Date(p.createdAt).toLocaleDateString()}
                        {p.imageUrl ? " • 📷" : ""}
                      </div>
                    </div>
                    <button
                      onClick={() => setViewingPost(p)}
                      className="shrink-0 p-2 text-blue-400 hover:text-blue-500 hover:bg-blue-500/10 rounded transition cursor-pointer"
                      title="View full post details"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteForumPost(p.id)}
                      className="shrink-0 p-2 text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded transition cursor-pointer"
                      title="Delete post"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {viewingPost && (
                <div className="mt-4 p-4 border border-neutral-700 rounded bg-[#0a0a0b]">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-medium text-lg">
                      Full Post Details — ID:{" "}
                      <span className="font-mono text-sm">
                        {viewingPost.id}
                      </span>
                    </h3>
                    <button
                      onClick={() => setViewingPost(null)}
                      className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <strong>Posted by:</strong>{" "}
                      {viewingPost.authorName || "unknown"}{" "}
                      {viewingPost.authorGithubUsername &&
                        `(${viewingPost.authorGithubUsername})`}
                    </div>
                    {viewingPost.authorId && (
                      <div>
                        <strong>Author ID:</strong>{" "}
                        <span className="font-mono text-xs">
                          {viewingPost.authorId}
                        </span>
                      </div>
                    )}

                    <div>
                      <strong>Title:</strong> {viewingPost.title}
                    </div>
                    <div>
                      <strong>Created:</strong>{" "}
                      {new Date(viewingPost.createdAt).toLocaleString()}
                    </div>
                    {viewingPost.orgSlug && (
                      <div>
                        <strong>Related Org:</strong> {viewingPost.orgSlug}
                      </div>
                    )}
                    <div>
                      <strong>Body (raw plain text):</strong>
                      <pre className="mt-1 p-2 bg-black/40 rounded text-xs overflow-auto whitespace-pre-wrap max-h-64 border border-neutral-800">
                        {viewingPost.body}
                      </pre>
                    </div>
                    {viewingPost.imageUrl && (
                      <div>
                        <strong>Image:</strong>
                        <Image
                          src={viewingPost.imageUrl}
                          alt="post"
                          width={600}
                          height={400}
                          className="mt-1 max-h-64 border border-neutral-700 rounded object-contain"
                        />
                      </div>
                    )}
                    <div className="flex gap-4 text-xs pt-2 border-t border-neutral-700">
                      <span>Likes: {viewingPost.likeCount || 0}</span>
                      <span>Reposts: {viewingPost.repostCount || 0}</span>
                      <span>Dislikes: {viewingPost.dislikeCount || 0}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-neutral-500 mt-3">
                    Body is stored and shown as plain text (no formatting syntax).
                    All details above are from DB.
                  </p>
                </div>
              )}

              <p className="text-[10px] text-neutral-500">
                Deleting a post will also remove its likes, reposts and dislikes
                (cascade).
              </p>
            </div>
          )}
        </Suspense>
        </div>
      </div>
    </div>
  );
}
