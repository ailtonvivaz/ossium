import React from 'react';
import { Building2, Code2, Mail, Clock, Trash2, Edit2, CheckCircle2, XCircle } from 'lucide-react';

interface WatchRuleCardProps {
  rule: {
    id: string;
    name: string;
    type: string;
    githubOrg: string | null;
    githubOrgs: string | null;
    orgOperator: string;
    technologies: string | null;
    techOperator: string;
    labels: string | null;
    labelOperator: string;
    minStars: number | null;
    notifyEmail: boolean;
    digestFrequency: string;
    isActive: boolean;
    lastCheckedAt: string | null;
    alertCount: number;
  };
  onToggleActive: (id: string, isActive: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
}

export default function WatchRuleCard({
  rule,
  onToggleActive,
  onDelete,
  onEdit,
}: WatchRuleCardProps) {
  const technologies = rule.technologies ? JSON.parse(rule.technologies) : [];
  const labels = rule.labels ? JSON.parse(rule.labels) : [];
  const orgs = rule.githubOrgs ? JSON.parse(rule.githubOrgs) : (rule.githubOrg ? [rule.githubOrg] : []);

  return (
    <div className={`p-5 rounded-lg border transition-all duration-200 ${rule.isActive ? 'bg-transparent hover:bg-[#0E0F10] backdrop-blur-sm border-neutral-800/50 hover:border-neutral-700/50' : 'bg-neutral-900/40 border-neutral-800/30 opacity-60'}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {rule.type === 'organization' ? (
              <Building2 size={16} className="text-blue-400" />
            ) : (
              <Code2 size={16} className="text-purple-400" />
            )}
            <h3 className="text-lg font-bold text-white truncate">{rule.name}</h3>
          </div>
          <div className="text-sm text-neutral-400 flex flex-wrap items-center gap-1.5 min-w-0">
            {rule.type === 'organization' ? (
              <>
                <span className="shrink-0">Orgs:</span>
                <span className="truncate max-w-50">{orgs.join(', ')}</span>
              </>
            ) : (
              <>
                <span className="shrink-0">Watching:</span>
                <span className="truncate max-w-37.5">{technologies.join(', ')}</span>
                {technologies.length > 1 && (
                  <span className="text-[9px] px-1 bg-purple-500/10 text-purple-400 rounded uppercase font-bold tracking-tighter">
                    {rule.techOperator}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onEdit(rule.id)}
            className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={() => onDelete(rule.id)}
            className="p-2 text-neutral-400 hover:text-red-400 hover:bg-red-400/10 rounded-md transition"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="space-y-3 mb-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {labels.map((label: string, idx: number) => (
            <React.Fragment key={idx}>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400 border border-neutral-700/50">
                {label}
              </span>
              {idx < labels.length - 1 && (
                <span className="text-[9px] text-green-500/50 font-bold uppercase tracking-tighter">
                  {rule.labelOperator}
                </span>
              )}
            </React.Fragment>
          ))}
          {rule.minStars && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
              Min ★{rule.minStars}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2 text-neutral-400">
            <Mail size={14} className={rule.notifyEmail ? 'text-green-400' : 'text-neutral-600'} />
            <span>Email: {rule.notifyEmail ? rule.digestFrequency : 'Off'}</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-400">
            <Clock size={14} />
            <span>Last checked: {rule.lastCheckedAt ? new Date(rule.lastCheckedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Never'}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-neutral-800/50">
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Alerts:</span>
          <span className="text-sm font-bold text-white">{rule.alertCount}</span>
        </div>
        <button
          onClick={() => onToggleActive(rule.id, !rule.isActive)}
          className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition ${rule.isActive ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'}`}
        >
          {rule.isActive ? (
            <><CheckCircle2 size={14} /> Active</>
          ) : (
            <><XCircle size={14} /> Paused</>
          )}
        </button>
      </div>
    </div>
  );
}
