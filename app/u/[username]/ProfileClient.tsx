"use client";

import { Twitter } from "@/components/brand-icons";
import { useQuery } from "@tanstack/react-query";
import { memo, useState, useEffect } from "react";
import { Calendar, ChevronLeft, ExternalLink, GitBranch, GitCommit, GitPullRequest, Globe, MapPin, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { GitHubCalendar } from "react-github-calendar";
import {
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

interface UserProfile {
  user: {
    id: string;
    name: string;
    githubUsername: string | null;
    avatarUrl: string | null;
    image: string | null;
    bio: string | null;
    website: string | null;
    location: string | null;
    twitterHandle: string | null;
    bannerUrl?: string | null;
    isPremium?: boolean;
    statusTag?: string | null;
    createdAt: string;
  };
  stats: {
    totalPRs: number;
    mergedPRs: number;
    openPRs: number;
    closedPRs: number;
    totalIssues: number;
    closedIssues: number;
    openIssues: number;
    totalAdditions: number;
    totalDeletions: number;
    totalCommits: number;
    contributionScore: number;
    lastSyncedAt: string;
  } | null;
}

async function fetchProfile(username: string): Promise<UserProfile> {
  const res = await fetch(`/api/profile/${username}`);
  if (!res.ok) {
    throw new Error("Failed to fetch profile");
  }
  return res.json();
}

const ProfileBanner = memo(function ProfileBanner({
  bannerUrl,
}: {
  bannerUrl: string | null | undefined;
}) {
  if (bannerUrl) {
    return (
      <div className="relative w-full h-40 sm:h-48 md:h-56 overflow-hidden rounded-md">
        <Image
          src={bannerUrl}
          alt="Profile banner"
          fill
          priority
          className="object-cover object-center"
          sizes="(max-width: 768px) 100vw, 1024px"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[lab(6.5%_0_0)]/90 via-transparent to-transparent"
          aria-hidden
        />
      </div>
    );
  }
  return (
    <div className="relative w-full h-40 sm:h-48 md:h-56 overflow-hidden rounded-md">
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-900 via-neutral-800/80 to-neutral-900" />
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 70% 40%, rgba(234,179,8,0.12), transparent 60%)",
        }}
        aria-hidden
      />
    </div>
  );
});

ProfileBanner.displayName = "ProfileBanner";

const ProfileAvatar = memo(function ProfileAvatar({
  avatarUrl,
  name,
}: {
  avatarUrl: string | null | undefined;
  name: string;
}) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={112}
        height={112}
        className="rounded-xl border-4 border-[#0E0F10] ring-1 ring-neutral-700/60 w-24 h-24 md:w-28 md:h-28 object-cover shadow-lg"
        priority
        sizes="112px"
      />
    );
  }
  return (
    <div className="w-24 h-24 md:w-28 md:h-28 rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-3xl md:text-4xl text-white font-bold border-4 border-[#0E0F10] ring-1 ring-neutral-700/60 shadow-lg">
      {name.charAt(0).toUpperCase()}
    </div>
  );
});

ProfileAvatar.displayName = "ProfileAvatar";

const customTheme = {
  light: ["#383838", "#606060", "#8C8C8C", "#BABABA", "#EBEBEB"],
  dark: ["#383838", "#606060", "#8C8C8C", "#BABABA", "#EBEBEB"],
};

function GitHubCalendarSection({ username }: { username: string }) {
  const [isClient, setIsClient] = useState(false);
  /** Day detail shown inside the card (never position:fixed outside) */
  const [dayDetail, setDayDetail] = useState<string | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 mb-4")}>
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-neutral-400" />
          GitHub contribution activity
        </h3>
        <div className="h-32 rounded-lg bg-white/[0.03] animate-pulse" />
      </div>
    );
  }

  return (
    <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 mb-4")}>
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <Calendar className="w-4 h-4 text-neutral-400" />
        GitHub contribution activity
      </h3>
      <div className="overflow-x-auto github-calendar-wrapper">
        <style jsx>{`
          .github-calendar-wrapper :global(.react-activity-calendar) {
            color: #fff !important;
          }
          .github-calendar-wrapper :global(.react-activity-calendar__label) {
            fill: #999 !important;
          }
          .github-calendar-wrapper
            :global(.react-activity-calendar__legend-label) {
            color: #999 !important;
          }
        `}</style>
        <GitHubCalendar
          username={username}
          blockSize={12}
          blockMargin={4}
          fontSize={14}
          style={{ color: "white" }}
          theme={customTheme}
          colorScheme="dark"
          errorMessage="Getting Some Issue While Fetching..."
          labels={{
            totalCount: "This year, I achieved {{count}} contributions",
          }}
          renderBlock={(block, activity) => (
            <g
              className="contribution-block cursor-pointer"
              onMouseEnter={() => {
                const dateLabel = new Date(activity.date).toLocaleDateString(
                  "en-US",
                  { month: "short", day: "numeric", year: "numeric" }
                );
                setDayDetail(
                  `${activity.count} contribution${activity.count !== 1 ? "s" : ""} on ${dateLabel}`
                );
              }}
              onMouseLeave={() => setDayDetail(null)}
            >
              {block}
            </g>
          )}
        />
      </div>
      {/* Always inside the OssCard — no floating/fixed tooltip */}
      <p
        className="mt-3 min-h-[1.25rem] text-center text-xs text-neutral-400 tabular-nums"
        aria-live="polite"
      >
        {dayDetail ?? "Hover a day to see contributions"}
      </p>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="min-h-screen bg-[#0E0F10] flex items-center justify-center p-4">
      <div className={cn(ossCardVariants.panel, "max-w-md w-full text-center p-8 gap-3")}>
        <h1 className="text-xl font-semibold text-white">Profile not found</h1>
        <p className="text-sm text-neutral-500">This user does not exist</p>
        <Link
          href="/home/contributors"
          className="mt-2 inline-flex items-center justify-center gap-1.5 text-sm text-yellow-400 hover:text-yellow-300 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to contributors
        </Link>
      </div>
    </div>
  );
}

export default function ProfileClient({
  username,
  initialData,
}: {
  username: string;
  initialData: UserProfile | null;
}) {
  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["profile", username],
    queryFn: () => fetchProfile(username),
    initialData: initialData ?? undefined,
    staleTime: 60000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (isError && !profile) return <NotFoundState />;
  if (isLoading && !profile) return <ProfileSkeleton />;
  if (!profile) return <NotFoundState />;

  const { user, stats } = profile;
  const avatarSrc = user.avatarUrl || user.image;

  const prData = [
    { name: "Merged", value: stats?.mergedPRs || 0, color: "#a78bfa" },
    { name: "Open", value: stats?.openPRs || 0, color: "#facc15" },
    { name: "Closed", value: stats?.closedPRs || 0, color: "#6b7280" },
  ].filter((item) => item.value > 0);

  const issueData = [
    { name: "Closed", value: stats?.closedIssues || 0, color: "#a78bfa" },
    { name: "Open", value: stats?.openIssues || 0, color: "#facc15" },
  ].filter((item) => item.value > 0);

  const contributionData = [
    {
      name: "PRs",
      value: stats?.mergedPRs || 0,
      open: stats?.openPRs || 0,
      closed: stats?.closedPRs || 0,
    },
    {
      name: "Issues",
      value: stats?.closedIssues || 0,
      open: stats?.openIssues || 0,
      closed: 0,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        {/* Hero / identity — panel (no hover); banner inset like normal OssCard chrome */}
        <div className={cn(ossCardVariants.panel, "p-0 gap-0")}>
          {/* 4px inset matches after:border-4 frame spacing */}
          <div className="relative m-1 mb-0">
            <ProfileBanner
              bannerUrl={user.bannerUrl}
            />

            <Link
              href="/home/contributors"
              className="absolute top-2.5 left-2.5 z-[2] inline-flex items-center gap-1 rounded-lg border border-neutral-700/60 bg-black/50 backdrop-blur-sm px-2.5 py-1.5 text-xs sm:text-sm text-neutral-200 hover:text-white hover:bg-black/70 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Back
            </Link>


          </div>

          <div className="relative px-4 sm:px-5 pb-5 pt-0">
            <div className="relative -mt-11 md:-mt-12 mb-3 w-fit">
              <ProfileAvatar avatarUrl={avatarSrc} name={user.name} />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-white flex items-center gap-2 flex-wrap leading-tight">
                  {user.name}
                </h1>
                {user.githubUsername ? (
                  <Link
                    href={`https://github.com/${user.githubUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-yellow-300 transition-colors"
                  >
                    @{user.githubUsername}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>

            {user.bio ? (
              <p className="mt-3 text-sm sm:text-base text-neutral-300 leading-relaxed max-w-2xl">
                {user.bio}
              </p>
            ) : null}

            {user.statusTag ? (
              <div className="mt-3">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full border border-yellow-400/25 bg-yellow-400/10 text-yellow-300/90 text-xs font-medium">
                  {user.statusTag}
                </span>
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-neutral-500">
              {user.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {user.location}
                </span>
              ) : null}
              {user.website ? (
                <Link
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-yellow-300 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {user.website.replace(/^https?:\/\//, "")}
                </Link>
              ) : null}
              {user.twitterHandle ? (
                <Link
                  href={`https://twitter.com/${user.twitterHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-yellow-300 transition-colors"
                >
                  <Twitter className="w-3.5 h-3.5" />@{user.twitterHandle}
                </Link>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Joined{" "}
                {new Date(user.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
        </div>

        {stats ? (
          <>
            <div
              className={cn(
                ossCardVariants.panel,
                "flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-transparent">
                  <Trophy className="w-6 h-6 text-yellow-400" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-semibold text-white leading-tight">
                    Contribution score
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-500">
                    Overall ranking on ossium
                  </p>
                </div>
              </div>
              <div className="text-4xl sm:text-5xl font-bold tabular-nums text-yellow-400 text-center sm:text-right">
                {stats.contributionScore.toLocaleString()}
              </div>
            </div>

            {user.githubUsername ? (
              <GitHubCalendarSection username={user.githubUsername} />
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <StatsPieChart
                title="Pull requests"
                icon={GitPullRequest}
                data={prData}
                total={stats.totalPRs}
                mergeRate={
                  stats.totalPRs > 0
                    ? Math.round((stats.mergedPRs / stats.totalPRs) * 100)
                    : 0
                }
              />
              <StatsPieChart
                title="Issues"
                icon={GitBranch}
                data={issueData}
                total={stats.totalIssues}
                mergeRate={
                  stats.totalIssues > 0
                    ? Math.round(
                        (stats.closedIssues / stats.totalIssues) * 100
                      )
                    : 0
                }
              />
            </div>

            <div className={cn(ossCardVariants.panel, "p-5 sm:p-6")}>
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-orange-400" />
                Contribution overview
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={contributionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="name" stroke="#888" />
                  <YAxis stroke="#888" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141414",
                      border: "1px solid #404040",
                      borderRadius: "8px",
                      color: "#fff",
                      padding: "12px",
                    }}
                    itemStyle={{ color: "#fff", fontWeight: "500" }}
                    labelStyle={{
                      color: "#fff",
                      fontWeight: "600",
                      marginBottom: "8px",
                    }}
                    cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                  />
                  <Legend wrapperStyle={{ color: "#fff" }} />
                  <Bar dataKey="value" fill="#a78bfa" name="Merged/Closed" />
                  <Bar dataKey="open" fill="#facc15" name="Open" />
                  <Bar
                    dataKey="closed"
                    fill="#6b7280"
                    name="Closed (Not Merged)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatsCard
                title="Pull requests"
                icon={GitPullRequest}
                items={[
                  { label: "Total", value: stats.totalPRs },
                  {
                    label: "Merged",
                    value: stats.mergedPRs,
                    color: "text-purple-400",
                  },
                  {
                    label: "Open",
                    value: stats.openPRs,
                    color: "text-yellow-400",
                  },
                  {
                    label: "Closed",
                    value: stats.closedPRs,
                    color: "text-neutral-500",
                  },
                ]}
              />
              <StatsCard
                title="Issues"
                icon={GitBranch}
                items={[
                  { label: "Total", value: stats.totalIssues },
                  {
                    label: "Closed",
                    value: stats.closedIssues,
                    color: "text-purple-400",
                  },
                  {
                    label: "Open",
                    value: stats.openIssues,
                    color: "text-yellow-400",
                  },
                ]}
              />
              <StatsCard
                title="Code contributions"
                icon={GitCommit}
                items={[
                  { label: "Commits", value: stats.totalCommits },
                  {
                    label: "Added",
                    value: `+${stats.totalAdditions.toLocaleString()}`,
                    color: "text-green-400",
                  },
                  {
                    label: "Removed",
                    value: `-${stats.totalDeletions.toLocaleString()}`,
                    color: "text-red-400",
                  },
                ]}
              />
            </div>

            <p className="text-center text-xs text-neutral-600 pb-2">
              Last synced: {new Date(stats.lastSyncedAt).toLocaleString()}
            </p>
          </>
        ) : (
          <div className={cn(ossCardVariants.panel, "p-8 text-center gap-2")}>
            <p className="text-sm text-neutral-400">
              No contribution statistics available yet.
            </p>
            <p className="text-xs text-neutral-600">
              Stats appear once this user syncs their GitHub data.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatsPieChart({
  title,
  icon: Icon,
  data,
  total,
  mergeRate,
}: {
  title: string;
  icon: typeof GitPullRequest;
  data: { name: string; value: number; color: string }[];
  total: number;
  mergeRate: number;
}) {
  return (
    <div className={cn(ossCardVariants.panel, "p-5 sm:p-6")}>
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <Icon className="w-4 h-4 text-purple-400" />
        {title}
      </h3>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value, percent, x, y, cx }) => {
                const textAnchor = x > cx ? "start" : "end";
                return (
                  <text
                    x={x}
                    y={y}
                    fill="#fff"
                    textAnchor={textAnchor}
                    dominantBaseline="central"
                    fontWeight="600"
                    fontSize="13"
                  >
                    {`${name}: ${value} (${percent ? (percent * 100).toFixed(0) : 0}%)`}
                  </text>
                );
              }}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#141414",
                border: "1px solid #404040",
                borderRadius: "8px",
                color: "#fff",
                padding: "12px",
              }}
              itemStyle={{ color: "#fff", fontWeight: "500" }}
              labelStyle={{
                color: "#fff",
                fontWeight: "600",
                marginBottom: "8px",
              }}
            />
            <Legend wrapperStyle={{ color: "#fff" }} iconType="circle" />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-62.5 flex items-center justify-center text-neutral-600 text-sm">
          No data available
        </div>
      )}
      <div className="mt-4 pt-4 border-t border-neutral-800/60 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-neutral-500 text-sm">Total</span>
          <span className="text-white font-bold text-lg tabular-nums">
            {total}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-neutral-500 text-sm">
            {title === "Pull requests" ? "Merge rate" : "Resolution rate"}
          </span>
          <span className="text-purple-400 font-semibold tabular-nums">
            {mergeRate}%
          </span>
        </div>
      </div>
    </div>
  );
}

function StatsCard({
  title,
  icon: Icon,
  items,
}: {
  title: string;
  icon: typeof GitPullRequest;
  items: { label: string; value: string | number; color?: string }[];
}) {
  return (
    <div className={cn(ossCardVariants.panel, "p-5")}>
      <div className="flex items-center gap-2.5 mb-4">
        <div className="flex size-9 items-center justify-center rounded-lg border border-neutral-800 bg-transparent">
          <Icon className="w-4 h-4 text-purple-400" />
        </div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-lg border border-neutral-800/70 bg-transparent px-3 py-2"
          >
            <span className="text-neutral-500 text-sm flex items-center gap-2">
              <Icon className="w-3.5 h-3.5 opacity-70" />
              {item.label}
            </span>
            <span
              className={cn(
                "font-semibold tabular-nums text-sm",
                item.color || "text-white"
              )}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#0E0F10] p-4 sm:p-6 lg:p-8" aria-busy>
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        <div className={cn(ossCardVariants["banner-skeleton"], "min-h-[280px]")} />
        <div className={cn(ossCardVariants.skeleton, "min-h-[100px]")} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={cn(ossCardVariants.skeleton, "min-h-[280px]")} />
          <div className={cn(ossCardVariants.skeleton, "min-h-[280px]")} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className={cn(ossCardVariants.skeleton, "min-h-[160px]")} />
          ))}
        </div>
      </div>
    </div>
  );
}
