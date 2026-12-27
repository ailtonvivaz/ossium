"use client";

import {
  Activity,
  AlertTriangle,
  Archive,
  CircleDot,
  GitCommit,
  GitFork,
  GitPullRequest,
  HeartPulse,
  Layers,
  Package,
  Star,
  Tag,
  Users,
} from "lucide-react";
import { useMemo, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  formatDateShort,
  formatDiskSize,
  formatRepoCount,
  type RepoAnalytics as RepoAnalyticsData,
  type RepoDetail,
} from "@/lib/repo-detail-types";

const TOOLTIP_STYLE = {
  backgroundColor: "#141414",
  border: "1px solid #404040",
  borderRadius: "8px",
  color: "#fff",
  padding: "10px 12px",
  fontSize: "12px",
};

const LANG_FALLBACK_COLORS = [
  "#38bdf8",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#fb923c",
  "#94a3b8",
  "#2dd4bf",
  "#e879f9",
  "#60a5fa",
];

function Panel({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(ossCardVariants.panel, "p-4 sm:p-5", className)}>
      <div className="relative z-[2] space-y-4">
        <h3 className="text-sm font-semibold text-white inline-flex items-center gap-2">
          {icon}
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: ReactNode;
  accent?: string;
}) {
  return (
    <div className={cn(ossCardVariants.panel, "p-3.5 sm:p-4")}>
      <div className="relative z-[2] flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
            {label}
          </p>
          <p
            className={cn(
              "mt-1 text-xl sm:text-2xl font-semibold tabular-nums text-white",
              accent,
            )}
          >
            {value}
          </p>
          {sub ? (
            <p className="mt-0.5 text-[11px] text-neutral-500 truncate">{sub}</p>
          ) : null}
        </div>
        <span className="text-neutral-600 shrink-0 mt-0.5">{icon}</span>
      </div>
    </div>
  );
}

function MetricRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-neutral-400">{label}</span>
      <span className={cn("tabular-nums font-medium text-neutral-200", color)}>
        {value}
      </span>
    </div>
  );
}

function healthColor(score: number) {
  if (score >= 80) return "text-emerald-400";
  if (score >= 65) return "text-sky-400";
  if (score >= 45) return "text-amber-400";
  if (score >= 25) return "text-orange-400";
  return "text-rose-400";
}

function riskColor(risk: string) {
  if (risk === "low") return "text-emerald-400";
  if (risk === "medium") return "text-amber-400";
  if (risk === "high") return "text-rose-400";
  return "text-neutral-400";
}

function fmtNullable(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return formatRepoCount(n);
}

export function RepoAnalyticsView({
  data,
  analytics,
}: {
  data: RepoDetail;
  analytics: RepoAnalyticsData;
}) {
  const a = analytics;
  const insights = a.insights;

  const issuePie = useMemo(() => {
    const open = a.open_issues || 0;
    const closed = a.closed_issues ?? 0;
    return [
      { name: "Open", value: open, color: "#facc15" },
      { name: "Closed", value: closed, color: "#a78bfa" },
    ].filter((d) => d.value > 0);
  }, [a.open_issues, a.closed_issues]);

  // GraphQL CLOSED excludes MERGED for pull requests
  const prPie = useMemo(() => {
    return [
      { name: "Open", value: a.open_prs || 0, color: "#facc15" },
      { name: "Merged", value: a.merged_prs ?? 0, color: "#a78bfa" },
      { name: "Closed", value: a.closed_prs ?? 0, color: "#6b7280" },
    ].filter((d) => d.value > 0);
  }, [a.open_prs, a.merged_prs, a.closed_prs]);

  const weeklyChart = useMemo(() => {
    const weeks = a.commit_activity_weekly || [];
    // Show last 26 weeks for readability
    return weeks.slice(-26).map((w) => ({
      label: w.label || "",
      commits: w.total,
    }));
  }, [a.commit_activity_weekly]);

  const monthlyChart = useMemo(
    () =>
      (a.commit_activity_monthly || []).map((m) => ({
        label: m.label,
        commits: m.total,
      })),
    [a.commit_activity_monthly],
  );

  const contribChart = useMemo(() => {
    const sample = a.contributors_sample || [];
    return sample.slice(0, 10).map((c) => ({
      name: c.login.length > 12 ? `${c.login.slice(0, 11)}…` : c.login,
      full: c.login,
      commits: c.contributions,
    }));
  }, [a.contributors_sample]);

  const langChart = useMemo(() => {
    return (a.language_breakdown || []).slice(0, 8).map((l, i) => ({
      name: l.name,
      percent: l.percent,
      bytes: l.bytes,
      color: l.color || LANG_FALLBACK_COLORS[i % LANG_FALLBACK_COLORS.length],
    }));
  }, [a.language_breakdown]);

  const ageLabel = useMemo(() => {
    if (!a.created_at) return "—";
    const created = new Date(a.created_at).getTime();
    if (Number.isNaN(created)) return "—";
    const days = Math.floor((Date.now() - created) / 86_400_000);
    if (days < 30) return `${days}d old`;
    if (days < 365) return `${Math.floor(days / 30)}mo old`;
    const years = days / 365;
    return `${years.toFixed(years >= 10 ? 0 : 1)}y old`;
  }, [a.created_at]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {a.stats_pending ? (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-200/90">
          GitHub is still computing commit statistics. Charts may fill in on the
          next refresh.
        </div>
      ) : null}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Stars"
          value={formatRepoCount(data.stargazers_count)}
          icon={<Star size={16} />}
          accent="text-amber-300"
        />
        <KpiCard
          label="Forks"
          value={formatRepoCount(data.forks_count)}
          icon={<GitFork size={16} />}
        />
        <KpiCard
          label="Watchers"
          value={formatRepoCount(a.subscribers_count || data.watchers_count)}
          icon={<Users size={16} />}
        />
        <KpiCard
          label="Commits"
          value={fmtNullable(a.total_commits)}
          sub={
            insights.commits_last_year
              ? `${formatRepoCount(insights.commits_last_year)} last year`
              : undefined
          }
          icon={<GitCommit size={16} />}
        />
        <KpiCard
          label="Open issues"
          value={formatRepoCount(a.open_issues)}
          sub={
            a.total_issues != null
              ? `${formatRepoCount(a.total_issues)} total`
              : undefined
          }
          icon={<CircleDot size={16} />}
        />
        <KpiCard
          label="Open PRs"
          value={formatRepoCount(a.open_prs)}
          sub={
            a.total_prs != null
              ? `${formatRepoCount(a.total_prs)} total`
              : undefined
          }
          icon={<GitPullRequest size={16} />}
        />
        <KpiCard
          label="Releases"
          value={fmtNullable(a.releases_count)}
          sub={
            a.tags_count != null
              ? `${formatRepoCount(a.tags_count)} tags`
              : undefined
          }
          icon={<Package size={16} />}
        />
        <KpiCard
          label="Repo size"
          value={formatDiskSize(a.disk_usage_kb ?? a.size_kb)}
          sub={ageLabel}
          icon={<Layers size={16} />}
        />
      </div>

      {/* Health + insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        <Panel
          title="Repository health"
          icon={<HeartPulse size={15} className="text-rose-400/90" />}
          className="lg:col-span-1"
        >
          <div className="flex items-end gap-3">
            <span
              className={cn(
                "text-4xl sm:text-5xl font-bold tabular-nums leading-none",
                healthColor(insights.health_score),
              )}
            >
              {insights.health_score}
            </span>
            <div className="pb-1 min-w-0">
              <p className="text-sm font-medium text-white">
                {insights.health_label}
              </p>
              <p className="text-xs text-neutral-500">
                {insights.activity_label}
              </p>
            </div>
          </div>
          <div className="h-2 rounded-full bg-neutral-800 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                insights.health_score >= 80
                  ? "bg-emerald-500"
                  : insights.health_score >= 65
                    ? "bg-sky-500"
                    : insights.health_score >= 45
                      ? "bg-amber-500"
                      : insights.health_score >= 25
                        ? "bg-orange-500"
                        : "bg-rose-500",
              )}
              style={{ width: `${Math.min(100, insights.health_score)}%` }}
            />
          </div>
          <div className="space-y-2 pt-1">
            <MetricRow
              label="Issue resolution"
              value={
                insights.issue_resolution_rate != null
                  ? `${insights.issue_resolution_rate}%`
                  : "—"
              }
              color="text-purple-300"
            />
            <MetricRow
              label="PR merge rate"
              value={
                insights.pr_merge_rate != null
                  ? `${insights.pr_merge_rate}%`
                  : "—"
              }
              color="text-violet-300"
            />
            <MetricRow
              label="Commits (4 weeks)"
              value={formatRepoCount(insights.recent_commits_4w)}
            />
            <MetricRow
              label="Commits (12 weeks)"
              value={formatRepoCount(insights.recent_commits_12w)}
            />
            <MetricRow
              label="Bus-factor risk"
              value={insights.bus_factor_risk}
              color={riskColor(insights.bus_factor_risk)}
            />
            {insights.top_contributor_share != null ? (
              <MetricRow
                label="Top contributor share"
                value={`${insights.top_contributor_share}%`}
              />
            ) : null}
            {insights.owner_commit_share != null ? (
              <MetricRow
                label="Owner commit share"
                value={`${insights.owner_commit_share}%`}
              />
            ) : null}
          </div>
        </Panel>

        <Panel
          title="Analytics insights"
          icon={<Activity size={15} className="text-sky-400/90" />}
          className="lg:col-span-2"
        >
          {insights.insights.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Not enough data yet to generate insights.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {insights.insights.map((line, i) => (
                <li
                  key={i}
                  className="flex gap-2.5 text-sm text-neutral-300 leading-relaxed"
                >
                  <span
                    className="mt-1.5 size-1.5 rounded-full bg-sky-400/70 shrink-0"
                    aria-hidden
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
          {(a.is_archived || a.is_fork || a.is_template) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {a.is_archived ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300">
                  <Archive size={11} /> Archived
                </span>
              ) : null}
              {a.is_fork ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-800/60 px-2 py-1 text-[11px] text-neutral-300">
                  <GitFork size={11} /> Fork
                </span>
              ) : null}
              {a.is_template ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-1 text-[11px] text-sky-300">
                  <Tag size={11} /> Template
                </span>
              ) : null}
            </div>
          )}
        </Panel>
      </div>

      {/* Commit charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4">
        <Panel
          title="Weekly commits (26 weeks)"
          icon={<GitCommit size={15} className="text-orange-400/90" />}
        >
          {weeklyChart.some((w) => w.commits > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={weeklyChart}>
                <defs>
                  <linearGradient id="commitsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="label"
                  stroke="#666"
                  tick={{ fill: "#888", fontSize: 10 }}
                  interval="preserveStartEnd"
                  minTickGap={28}
                />
                <YAxis
                  stroke="#666"
                  tick={{ fill: "#888", fontSize: 10 }}
                  width={36}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={{ color: "#fff", fontWeight: 600 }}
                  itemStyle={{ color: "#fff" }}
                  cursor={{ stroke: "rgba(255,255,255,0.08)" }}
                />
                <Area
                  type="monotone"
                  dataKey="commits"
                  name="Commits"
                  stroke="#38bdf8"
                  fill="url(#commitsFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart note="No weekly commit data available." />
          )}
        </Panel>

        <Panel
          title="Monthly commits (12 months)"
          icon={<Activity size={15} className="text-emerald-400/90" />}
        >
          {monthlyChart.some((m) => m.commits > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="label"
                  stroke="#666"
                  tick={{ fill: "#888", fontSize: 10 }}
                />
                <YAxis
                  stroke="#666"
                  tick={{ fill: "#888", fontSize: 10 }}
                  width={36}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={{ color: "#fff", fontWeight: 600 }}
                  itemStyle={{ color: "#fff" }}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                />
                <Bar
                  dataKey="commits"
                  name="Commits"
                  fill="#34d399"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart note="No monthly commit data available." />
          )}
        </Panel>
      </div>

      {/* Issues / PRs pies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <Panel
          title="Issues breakdown"
          icon={<CircleDot size={15} className="text-yellow-400/90" />}
        >
          {issuePie.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={issuePie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {issuePie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend
                    wrapperStyle={{ color: "#ccc", fontSize: 12 }}
                    iconType="circle"
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p className="text-neutral-500">Total</p>
                  <p className="text-white font-semibold tabular-nums">
                    {fmtNullable(a.total_issues)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Open</p>
                  <p className="text-yellow-300 font-semibold tabular-nums">
                    {formatRepoCount(a.open_issues)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Closed</p>
                  <p className="text-purple-300 font-semibold tabular-nums">
                    {fmtNullable(a.closed_issues)}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <EmptyChart note="No issue statistics available." />
          )}
        </Panel>

        <Panel
          title="Pull requests breakdown"
          icon={<GitPullRequest size={15} className="text-violet-400/90" />}
        >
          {prPie.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={prPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {prPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend
                    wrapperStyle={{ color: "#ccc", fontSize: 12 }}
                    iconType="circle"
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                <div>
                  <p className="text-neutral-500">Total</p>
                  <p className="text-white font-semibold tabular-nums">
                    {fmtNullable(a.total_prs)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Open</p>
                  <p className="text-yellow-300 font-semibold tabular-nums">
                    {formatRepoCount(a.open_prs)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Merged</p>
                  <p className="text-purple-300 font-semibold tabular-nums">
                    {fmtNullable(a.merged_prs)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Merge rate</p>
                  <p className="text-violet-300 font-semibold tabular-nums">
                    {insights.pr_merge_rate != null
                      ? `${insights.pr_merge_rate}%`
                      : "—"}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <EmptyChart note="No pull request statistics available." />
          )}
        </Panel>
      </div>

      {/* Languages + top contributors */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4">
        <Panel
          title="Language breakdown"
          icon={<Layers size={15} className="text-sky-400/90" />}
        >
          {langChart.length > 0 ? (
            <div className="space-y-3">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-800">
                {langChart.map((l) => (
                  <div
                    key={l.name}
                    title={`${l.name}: ${l.percent}%`}
                    style={{
                      width: `${Math.max(l.percent, 0.5)}%`,
                      backgroundColor: l.color,
                    }}
                    className="h-full"
                  />
                ))}
              </div>
              <ul className="space-y-2">
                {langChart.map((l) => (
                  <li key={l.name} className="flex items-center gap-2 text-sm">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: l.color }}
                    />
                    <span className="text-neutral-300 flex-1 truncate">
                      {l.name}
                    </span>
                    <span className="text-neutral-400 tabular-nums text-xs">
                      {l.percent}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyChart note="No language data available." />
          )}
        </Panel>

        <Panel
          title="Top contributors"
          icon={<Users size={15} className="text-emerald-400/90" />}
        >
          {contribChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={contribChart} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#666"
                  tick={{ fill: "#888", fontSize: 10 }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#666"
                  tick={{ fill: "#aaa", fontSize: 11 }}
                  width={88}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={{ color: "#fff", fontWeight: 600 }}
                  itemStyle={{ color: "#fff" }}
                  formatter={(value) => [
                    typeof value === "number"
                      ? value.toLocaleString()
                      : String(value ?? ""),
                    "Commits",
                  ]}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                />
                <Bar
                  dataKey="commits"
                  name="Commits"
                  fill="#a78bfa"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart note="No contributor data available." />
          )}
        </Panel>
      </div>

      {/* Repo metadata grid */}
      <Panel
        title="Repository details"
        icon={<AlertTriangle size={15} className="text-neutral-500" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
          <MetricRow label="Created" value={formatDateShort(a.created_at)} />
          <MetricRow label="Last push" value={formatDateShort(a.pushed_at)} />
          <MetricRow label="Last update" value={formatDateShort(a.updated_at)} />
          <MetricRow label="Default branch" value={data.default_branch} />
          <MetricRow label="License" value={data.license || "—"} />
          <MetricRow
            label="Network (forks tree)"
            value={formatRepoCount(a.network_count)}
          />
          <MetricRow
            label="Issues enabled"
            value={a.has_issues ? "Yes" : "No"}
          />
          <MetricRow label="Wiki" value={a.has_wiki ? "Yes" : "No"} />
          <MetricRow
            label="Discussions"
            value={a.has_discussions ? "Yes" : "No"}
          />
          <MetricRow label="Projects" value={a.has_projects ? "Yes" : "No"} />
          <MetricRow label="GitHub Pages" value={a.has_pages ? "Yes" : "No"} />
          <MetricRow
            label="Primary language"
            value={data.language || "—"}
          />
        </div>
      </Panel>
    </div>
  );
}

function EmptyChart({ note }: { note: string }) {
  return (
    <div className="h-40 flex items-center justify-center text-sm text-neutral-600">
      {note}
    </div>
  );
}
