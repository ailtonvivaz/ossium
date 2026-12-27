"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  adminBtn,
  adminMeta,
  adminMono,
  adminRow,
} from "@/lib/theme/admin-ui";

interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  targetUserId: string;
  targetName: string;
  targetEmail: string;
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

function formatAction(action: string) {
  return action.replace(/_/g, " ");
}

export default function AuditLogs() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/audit-logs?limit=40");
      const data = await res.json();
      if (data.success) {
        setAuditLogs(data.logs);
      }
    } catch (error) {
      console.error("Error fetching audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  return (
    <div className="space-y-0">
      <div className="flex items-center justify-between gap-3 px-0 pb-3 border-b border-neutral-800/60 mb-0">
        <p className={adminMeta}>
          {loading && auditLogs.length === 0
            ? "Loading…"
            : `${auditLogs.length} recent event${auditLogs.length === 1 ? "" : "s"}`}
        </p>
        <button
          type="button"
          onClick={fetchAuditLogs}
          disabled={loading}
          className={cn(adminBtn, "h-8 px-2.5")}
        >
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="max-h-[min(70vh,640px)] overflow-y-auto -mx-1">
        {loading && auditLogs.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-500">
            Loading logs…
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-500">
            No audit logs yet.
          </div>
        ) : (
          <ul>
            {auditLogs.map((log) => (
              <li key={log.id} className={cn(adminRow, "px-1")}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm text-white capitalize">
                      {formatAction(log.action)}
                    </span>
                    <span className={adminMeta}>
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString()
                        : ""}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 truncate">
                    {log.adminName || log.adminEmail || "admin"}
                    {log.targetEmail || log.targetName
                      ? ` → ${log.targetName || log.targetEmail}`
                      : ""}
                    {log.ipAddress && log.ipAddress !== "unknown"
                      ? ` · ${log.ipAddress}`
                      : ""}
                  </p>
                  {log.details ? (
                    <p className={cn(adminMono, "break-all line-clamp-2")}>
                      {log.details.length > 180
                        ? `${log.details.slice(0, 180)}…`
                        : log.details}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
