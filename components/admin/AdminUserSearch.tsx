"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  adminBtn,
  adminBtnDanger,
  adminInput,
  adminLabel,
  adminMeta,
} from "@/lib/theme/admin-ui";

interface AdminUserSearchProps {
  onUserSelected: (
    userId: string,
    userInfo: { name: string; githubUsername: string | null }
  ) => void;
  onClear: () => void;
  currentUser: { name: string; githubUsername: string | null } | null;
}

export default function AdminUserSearch({
  onUserSelected,
  onClear,
  currentUser,
}: AdminUserSearchProps) {
  const [searchUsername, setSearchUsername] = useState("");
  const [searching, setSearching] = useState(false);

  async function searchUserByGithubUsername() {
    if (!searchUsername.trim()) return;

    setSearching(true);
    try {
      const res = await fetch(
        `/api/user/profile?githubUsername=${encodeURIComponent(searchUsername)}`
      );
      if (!res.ok) {
        toast.error("User not found");
        return;
      }
      const data = await res.json();
      if (!data.user) {
        toast.error("User not found");
        return;
      }
      onUserSelected(data.user.id, {
        name: data.user.name,
        githubUsername: data.user.githubUsername,
      });
      toast.success(`Viewing PRs for ${data.user.name}`);
    } catch (error) {
      console.error("Error searching user:", error);
      toast.error("Failed to search user");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <p className={adminLabel}>GitHub username</p>
        <p className={adminMeta}>
          Look up a user to inspect or validate their PRs.
        </p>
      </div>

      {currentUser ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3.5 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {currentUser.name}
            </p>
            {currentUser.githubUsername ? (
              <p className="text-xs text-neutral-500">
                @{currentUser.githubUsername}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClear} className={adminBtnDanger}>
            Clear
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchUsername}
            onChange={(e) => setSearchUsername(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && !searching && searchUserByGithubUsername()
            }
            placeholder="octocat"
            className={cn(adminInput, "flex-1")}
          />
          <button
            type="button"
            onClick={searchUserByGithubUsername}
            disabled={searching || !searchUsername.trim()}
            className={adminBtn}
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </div>
      )}
    </div>
  );
}
