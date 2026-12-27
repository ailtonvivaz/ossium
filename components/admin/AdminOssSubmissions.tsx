"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Copy,
  ExternalLink,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { githubOwnerLogoUrl, toOssJsonEntry } from "@/lib/oss-submission";
import { cn } from "@/lib/utils";
import {
  adminBtn,
  adminBtnDanger,
  adminChip,
  adminChipActive,
  adminChipIdle,
  adminInput,
  adminLabel,
  adminMeta,
  adminMono,
  adminRow,
  adminSelect,
  adminTextarea,
} from "@/lib/theme/admin-ui";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";

type Status = "pending" | "accepted" | "rejected";

interface Submission {
  id: string;
  company: string;
  repo: string;
  logo: string | null;
  overrideLogo: string;
  email: string | null;
  status: Status;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

type EditForm = {
  company: string;
  repo: string;
  logo: string;
  email: string;
  status: Status;
  rejectionReason: string;
};

export default function AdminOssSubmissions() {
  const [filter, setFilter] = useState<"all" | Status>("pending");
  const [rows, setRows] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [editRow, setEditRow] = useState<Submission | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [exportCount, setExportCount] = useState(0);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q =
        filter === "all" ? "status=all" : `status=${encodeURIComponent(filter)}`;
      const res = await fetch(`/api/admin/oss-submissions?${q}`);
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setRows(data.submissions || []);
      setSelected(new Set());
    } catch {
      toast.error("Failed to load OSS submissions");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const allSelected = useMemo(
    () => rows.length > 0 && rows.every((r) => selected.has(r.id)),
    [rows, selected]
  );

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(rows.map((r) => r.id)));
  };

  const accept = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "accept" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Accept failed");
      toast.success(
        data.emailed ? "Accepted — email sent" : "Accepted (no email on file)"
      );
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Accept failed");
    } finally {
      setBusyId(null);
    }
  };

  const reject = async () => {
    if (!rejectId || !rejectReason.trim()) {
      toast.error("Rejection reason is required");
      return;
    }
    setBusyId(rejectId);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rejectId,
          action: "reject",
          rejectionReason: rejectReason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Reject failed");
      toast.success(
        data.emailed ? "Rejected — email sent" : "Rejected (no email on file)"
      );
      setRejectId(null);
      setRejectReason("");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Reject failed");
    } finally {
      setBusyId(null);
    }
  };

  const openEdit = (row: Submission) => {
    const entry = toOssJsonEntry(row);
    setEditRow(row);
    setEditForm({
      company: row.company,
      repo: row.repo,
      logo: entry.logo || row.logo || "",
      email: row.email || "",
      status: row.status,
      rejectionReason: row.rejectionReason || "",
    });
  };

  const saveEdit = async () => {
    if (!editRow || !editForm) return;
    if (!editForm.company.trim() || !editForm.repo.trim()) {
      toast.error("Name and repo are required");
      return;
    }
    if (
      editForm.status === "rejected" &&
      !editForm.rejectionReason.trim()
    ) {
      toast.error("Add a rejection reason when status is rejected");
      return;
    }
    setEditSaving(true);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          id: editRow.id,
          company: editForm.company.trim(),
          repo: editForm.repo.trim(),
          logo: editForm.logo.trim(),
          email: editForm.email.trim(),
          status: editForm.status,
          rejectionReason: editForm.rejectionReason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed");
      const statusChanged = editForm.status !== editRow.status;
      toast.success(
        statusChanged && data.emailed
          ? "Saved — email sent"
          : statusChanged && editForm.email.trim()
            ? "Saved (email failed or skipped)"
            : "Saved"
      );
      setEditRow(null);
      setEditForm(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setEditSaving(false);
    }
  };

  const deleteOne = async (row: Submission) => {
    if (
      !window.confirm(
        `Delete “${row.company}” (${row.repo})?\nThis removes it from the database.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Deleted");
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(row.id);
        return next;
      });
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const deleteSelected = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) {
      toast.info("Select at least one row");
      return;
    }
    if (
      !window.confirm(
        `Delete ${ids.length} selected submission${ids.length === 1 ? "" : "s"}? This cannot be undone.`
      )
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success(`Deleted ${data.deleted ?? ids.length}`);
      setSelected(new Set());
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBulkBusy(false);
    }
  };

  const deleteAllInFilter = async () => {
    if (rows.length === 0) {
      toast.info("Nothing to delete");
      return;
    }
    if (filter === "all") {
      if (
        !window.confirm(
          `Delete ALL ${rows.length} submissions in the database?\nType-level confirm: this wipes every OSS submission.`
        )
      ) {
        return;
      }
      if (!window.confirm("Really wipe the entire submissions table?")) {
        return;
      }
      setBulkBusy(true);
      try {
        const res = await fetch("/api/admin/oss-submissions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ all: true }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Delete failed");
        toast.success(`Deleted ${data.deleted ?? rows.length}`);
        setSelected(new Set());
        load();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Delete failed");
      } finally {
        setBulkBusy(false);
      }
      return;
    }

    if (
      !window.confirm(
        `Delete all ${rows.length} “${filter}” submission${rows.length === 1 ? "" : "s"}?`
      )
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: filter }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success(`Deleted ${data.deleted ?? rows.length}`);
      setSelected(new Set());
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBulkBusy(false);
    }
  };

  const showAcceptedJson = async () => {
    try {
      const res = await fetch(
        "/api/admin/oss-submissions?status=accepted&format=json-export"
      );
      if (!res.ok) throw new Error("Failed to export");
      const data = await res.json();
      setJsonText(data.json || "[]");
      setExportCount(
        typeof data.count === "number"
          ? data.count
          : Array.isArray(data.entries)
            ? data.entries.length
            : 0
      );
      setJsonOpen(true);
    } catch {
      // Don't open a half-empty modal from the current filter — export is server-only.
      toast.error("Couldn't load accepted export. Try again.");
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      toast.success("Copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  const clearAcceptedRepos = async () => {
    if (clearing) return;
    const n = exportCount;
    if (n <= 0) {
      toast.info("No accepted repos to clear");
      return;
    }
    const ok = window.confirm(
      `Clear ${n} accepted repo${n === 1 ? "" : "s"} from the list?\nOnly do this after you pasted them into OSS.json.`
    );
    if (!ok) return;

    setClearing(true);
    try {
      const res = await fetch("/api/admin/oss-submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear-accepted" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Clear failed");
      const cleared = typeof data.cleared === "number" ? data.cleared : n;
      toast.success(
        cleared === 0
          ? "No accepted repos to clear"
          : `Cleared ${cleared} accepted repo${cleared === 1 ? "" : "s"}`
      );
      setJsonText("[]");
      setExportCount(0);
      setJsonOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Clear failed");
    } finally {
      setClearing(false);
    }
  };

  const fillDefaultLogo = () => {
    if (!editForm) return;
    const url = githubOwnerLogoUrl(editForm.repo);
    if (!url) {
      toast.info("Need a valid owner/repo first");
      return;
    }
    setEditForm((f) => (f ? { ...f, logo: url } : f));
  };

  const filters: { id: "all" | Status; label: string }[] = [
    { id: "pending", label: "Pending" },
    { id: "accepted", label: "Accepted" },
    { id: "rejected", label: "Rejected" },
    { id: "all", label: "All" },
  ];

  const selectedCount = selected.size;

  return (
    <div className="space-y-0 -mx-1">
      <div className="flex flex-col gap-3 px-1 pb-3 border-b border-neutral-800/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={adminMeta}>
            {loading
              ? "Loading…"
              : `${rows.length} submission${rows.length === 1 ? "" : "s"}`}
            {selectedCount > 0 ? ` · ${selectedCount} selected` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  adminChip,
                  filter === f.id ? adminChipActive : adminChipIdle
                )}
              >
                {f.label}
              </button>
            ))}
            <button type="button" onClick={load} className={cn(adminBtn, "h-8")}>
              Refresh
            </button>
            <button
              type="button"
              onClick={showAcceptedJson}
              className={cn(adminBtn, "h-8")}
            >
              Export JSON
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={loading || rows.length === 0}
            className={cn(adminBtn, "h-8")}
          >
            {allSelected ? "Unselect all" : "Select all"}
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            disabled={bulkBusy || selectedCount === 0}
            className={cn(adminBtnDanger, "h-8")}
          >
            {bulkBusy ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Delete selected
          </button>
          <button
            type="button"
            onClick={deleteAllInFilter}
            disabled={bulkBusy || loading || rows.length === 0}
            className={cn(adminBtnDanger, "h-8")}
          >
            {filter === "all" ? "Delete everything" : `Delete all ${filter}`}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 text-sm text-neutral-500 py-12">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </div>
      ) : rows.length === 0 ? (
        <div className="py-12 text-center text-sm text-neutral-500">
          No submissions.
        </div>
      ) : (
        <ul>
          {rows.map((row) => {
            const entry = toOssJsonEntry(row);
            const isSelected = selected.has(row.id);
            const isBusy = busyId === row.id;
            return (
              <li key={row.id} className={cn(adminRow, "px-1")}>
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(row.id)}
                    className="mt-1 size-3.5 rounded border-neutral-700 bg-transparent accent-white cursor-pointer"
                    aria-label={`Select ${row.company}`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {entry.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.logo}
                          alt=""
                          width={20}
                          height={20}
                          className="size-5 rounded-sm bg-neutral-800 object-cover shrink-0"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : null}
                      <span className="text-sm font-medium text-white">
                        {row.company}
                      </span>
                      <span className="text-[11px] capitalize text-neutral-500">
                        {row.status}
                      </span>
                    </div>
                    <a
                      href={`https://github.com/${row.repo}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors"
                    >
                      {row.repo}
                      <ExternalLink className="size-3 opacity-60" />
                    </a>
                    <p className={adminMeta}>
                      {row.email || "No email"}
                      {row.createdAt
                        ? ` · ${new Date(row.createdAt).toLocaleDateString()}`
                        : ""}
                    </p>
                    {row.status === "rejected" && row.rejectionReason ? (
                      <p className="text-xs text-neutral-500">
                        Reason: {row.rejectionReason}
                      </p>
                    ) : null}
                    <pre
                      className={cn(adminMono, "whitespace-pre-wrap break-all")}
                    >
                      {JSON.stringify(entry)}
                    </pre>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEdit(row)}
                    className={adminBtn}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => deleteOne(row)}
                    className={adminBtnDanger}
                  >
                    {isBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    Delete
                  </button>
                  {row.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => accept(row.id)}
                        className={adminBtn}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectId(row.id);
                          setRejectReason("");
                        }}
                        className={adminBtnDanger}
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {rejectId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className={cn(
              ossCardVariants.panel,
              "w-full max-w-md p-5 space-y-4 relative"
            )}
          >
            <h4 className="text-sm font-medium text-white">Reject submission</h4>
            <p className={adminMeta}>
              Required. Emailed to the submitter when an address is on file.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="Why is this being rejected?"
              className={adminTextarea}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectId(null);
                  setRejectReason("");
                }}
                className={adminBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={reject}
                disabled={busyId === rejectId}
                className={adminBtnDanger}
              >
                Confirm reject
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editRow && editForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className={cn(
              ossCardVariants.panel,
              "w-full max-w-md p-5 space-y-4 relative max-h-[90vh] overflow-y-auto"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-medium text-white">Edit submission</h4>
              <button
                type="button"
                onClick={() => {
                  setEditRow(null);
                  setEditForm(null);
                }}
                className="text-neutral-500 hover:text-white p-1"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className={adminLabel} htmlFor="edit-company">
                  Project name
                </label>
                <input
                  id="edit-company"
                  value={editForm.company}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, company: e.target.value } : f
                    )
                  }
                  className={adminInput}
                />
              </div>
              <div>
                <label className={adminLabel} htmlFor="edit-repo">
                  Repo (owner/name)
                </label>
                <input
                  id="edit-repo"
                  value={editForm.repo}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, repo: e.target.value } : f
                    )
                  }
                  className={adminInput}
                  placeholder="owner/repo"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className={cn(adminLabel, "mb-0")} htmlFor="edit-logo">
                    Logo URL
                  </label>
                  <button
                    type="button"
                    onClick={fillDefaultLogo}
                    className="text-[11px] text-neutral-400 hover:text-white"
                  >
                    Use GitHub avatar
                  </button>
                </div>
                <input
                  id="edit-logo"
                  value={editForm.logo}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, logo: e.target.value } : f
                    )
                  }
                  className={adminInput}
                  placeholder="https://github.com/owner.png"
                />
              </div>
              <div>
                <label className={adminLabel} htmlFor="edit-email">
                  Email
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, email: e.target.value } : f
                    )
                  }
                  className={adminInput}
                  placeholder="optional"
                />
              </div>
              <div>
                <label className={adminLabel} htmlFor="edit-status">
                  Status
                </label>
                <select
                  id="edit-status"
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f
                        ? { ...f, status: e.target.value as Status }
                        : f
                    )
                  }
                  className={adminSelect}
                >
                  <option value="pending">Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
                <p className={cn(adminMeta, "mt-1.5")}>
                  Changing status emails the submitter when an address is set
                  (same as Accept / Reject).
                </p>
              </div>
              {editForm.status === "rejected" ? (
                <div>
                  <label className={adminLabel} htmlFor="edit-reason">
                    Rejection reason
                  </label>
                  <textarea
                    id="edit-reason"
                    value={editForm.rejectionReason}
                    onChange={(e) =>
                      setEditForm((f) =>
                        f ? { ...f, rejectionReason: e.target.value } : f
                      )
                    }
                    rows={3}
                    placeholder="Why is this rejected?"
                    className={adminTextarea}
                  />
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEditRow(null);
                  setEditForm(null);
                }}
                className={adminBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                disabled={editSaving}
                className={adminBtn}
              >
                {editSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : null}
                Save
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {jsonOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className={cn(
              ossCardVariants.panel,
              "w-full max-w-2xl p-5 space-y-3 max-h-[85vh] flex flex-col relative"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-medium text-white">
                Accepted → OSS.json
              </h4>
              <button
                type="button"
                onClick={() => setJsonOpen(false)}
                className="text-neutral-500 hover:text-white p-1"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className={adminMeta}>
              {exportCount === 0
                ? "Nothing accepted yet."
                : exportCount === 1
                  ? "1 repo ready to paste into "
                  : `${exportCount} repos ready to paste into `}
              {exportCount > 0 ? (
                <code className="text-neutral-400">lib/OSS.json</code>
              ) : null}
              {exportCount > 0
                ? ". Missing logos use the GitHub owner avatar."
                : null}
            </p>
            <pre className="flex-1 overflow-auto text-xs text-neutral-400 border border-neutral-800 rounded-lg p-3 whitespace-pre">
              {jsonText}
            </pre>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={clearAcceptedRepos}
                disabled={clearing || exportCount === 0}
                className={adminBtnDanger}
                title="Delete accepted rows after you've merged the JSON"
              >
                {clearing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                Clear accepted
              </button>
              <button type="button" onClick={copyJson} className={adminBtn}>
                <Copy className="size-3.5" />
                Copy JSON
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
