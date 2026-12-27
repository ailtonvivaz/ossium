import React from 'react';
import { 
  ExternalLink, 
  Bookmark, 
  BookmarkCheck, 
  Check, 
  Plus, 
  Wrench,
  Star,
  Circle,
  Trash2
} from 'lucide-react';

interface IssueAlertCardProps {
  alert: {
    id: string;
    repoOwner: string;
    repoName: string;
    issueNumber: number;
    issueTitle: string;
    issueUrl: string;
    labels: string | null;
    repoStars: number | null;
    repoLanguage: string | null;
    isRead: boolean;
    isBookmarked: boolean;
    issueCreatedAt: string;
  };
  ruleName: string | null;
  onMarkRead: (id: string, isRead: boolean) => void;
  onBookmark: (id: string, isBookmarked: boolean) => void;
  onTrack: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function IssueAlertCard({
  alert,
  ruleName,
  onMarkRead,
  onBookmark,
  onTrack,
  onDelete,
}: IssueAlertCardProps) {
  const labels = alert.labels ? JSON.parse(alert.labels) : [];
  
  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    let interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "just now";
  };

  return (
    <div className={`group relative p-5 rounded-2xl border transition-all duration-300 ${
      alert.isRead 
        ? 'bg-[#0E0F10]/40 border-white/5 opacity-60' 
        : 'bg-[#181819]/80 backdrop-blur-sm border-white/10 hover:border-white/20 shadow-xl shadow-black/20 ring-1 ring-white/5'
    }`}>
      {/* Read indicator line */}
      {!alert.isRead && (
        <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-yellow-400 rounded-r-full shadow-[0_0_10px_rgba(250,204,21,0.5)]" />
      )}

      <div className="flex items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          {/* Top metadata row */}
          <div className="flex items-center gap-2.5 mb-3 flex-wrap">
            <div className="flex items-center px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px] font-black tracking-tight uppercase">
              {alert.repoOwner}/{alert.repoName}
            </div>
            {ruleName && (
              <div className="flex items-center px-2.5 py-1 rounded-lg bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 text-[11px] font-black tracking-tight uppercase">
                Rule: {ruleName}
              </div>
            )}
            <span className="text-[11px] font-medium text-neutral-500 whitespace-nowrap">
              #{alert.issueNumber} • {timeAgo(alert.issueCreatedAt)}
            </span>
          </div>
          
          {/* Title Row */}
          <div className="flex items-start gap-3 mb-4">
            <div className="shrink-0 mt-1 p-1.5 bg-neutral-800 rounded-md text-neutral-400">
              <Wrench size={16} />
            </div>
            <h3 className="text-[17px] font-bold text-white leading-snug group-hover:text-yellow-400/90 transition-colors line-clamp-2">
              {alert.issueTitle}
            </h3>
          </div>

          {/* Labels Row */}
          <div className="flex flex-wrap gap-2 mb-5">
            {labels.map((label: string, idx: number) => (
              <span key={idx} className="text-[10px] sm:text-xs px-2.5 py-1 rounded-md bg-neutral-900/60 text-neutral-400 border border-white/5 font-medium">
                {label}
              </span>
            ))}
          </div>

          {/* Stats Footer */}
          <div className="flex items-center gap-5 text-[11px] font-bold text-neutral-500 uppercase tracking-widest">
            {alert.repoLanguage && (
              <span className="flex items-center gap-2">
                <Circle size={8} className="fill-blue-400 text-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                {alert.repoLanguage}
              </span>
            )}
            {alert.repoStars !== null && (
              <span className="flex items-center gap-1.5">
                <Star size={12} className="text-yellow-400 fill-yellow-400/20" />
                {alert.repoStars.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Action Sidebar */}
        <div className="flex flex-col gap-0.5 shrink-0 bg-neutral-900/40 rounded-xl border border-white/5 p-1">
          <a
            href={alert.issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 text-neutral-500 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="View on GitHub"
          >
            <ExternalLink size={18} />
          </a>
          <button
            onClick={() => onBookmark(alert.id, !alert.isBookmarked)}
            className={`p-2.5 rounded-lg transition-all ${alert.isBookmarked ? 'text-yellow-500 bg-yellow-500/5' : 'text-neutral-500 hover:text-white hover:bg-white/5'}`}
            title={alert.isBookmarked ? 'Unbookmark' : 'Bookmark'}
          >
            {alert.isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </button>
          <button
            onClick={() => onMarkRead(alert.id, !alert.isRead)}
            className={`p-2.5 rounded-lg transition-all ${alert.isRead ? 'text-green-500 bg-green-500/5' : 'text-neutral-500 hover:text-white hover:bg-white/5'}`}
            title={alert.isRead ? 'Mark as unread' : 'Mark as read'}
          >
            {alert.isRead ? <Check size={18} /> : <div className="w-[18px] h-[18px] border-[2.5px] border-neutral-600 rounded-[4px] group-hover:border-neutral-400 transition-colors" />}
          </button>
          <button
            onClick={() => onTrack(alert.id)}
            className="p-2.5 text-blue-500 hover:text-blue-400 hover:bg-white/5 rounded-lg transition-all"
            title="Add to Tracked Issues"
          >
            <Plus size={18} />
          </button>
          <button
            onClick={() => onDelete(alert.id)}
            className="p-2.5 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
            title="Delete from history"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

