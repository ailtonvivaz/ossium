"use client";

import clsx from "clsx";
import {
  AlertCircle,
  BadgeCheck,
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
  ChartNoAxesCombined,
  CodeXml,
  HandHelping,
  Handshake,
  Heart,
  Home,
  Layers,
  Lock,
  MessageCircle,
  ScanSearch,
  Send,
  Server,
  Settings,
  Wallet,
  ArrowLeftRight,
} from "lucide-react";
import { isMarketplaceEnabled } from "@/lib/feature-flags";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Active-item side tick */
const ACCENT = "#E7E6E8";

const navLinks = [
  {
    title: "General",
    items: [
      { name: "Home", link: "/home", icon: Home, color: "text-blue-400" },
      {
        name: "YC-OSS",
        link: "/home/yc-oss",
        icon: Handshake,
        color: "text-orange-400",
      },
      {
        name: "Web3 OSS",
        link: "/home/web3",
        icon: Wallet,
        color: "text-amber-400",
        badge: "new",
      },
      {
        name: "GSoC Orgs",
        link: "/home/gsoc",
        icon: Building2,
        color: "text-yellow-400",
      },
      {
        name: "OSS Programs",
        link: "/home/oss-programs",
        icon: CodeXml,
        color: "text-emerald-400",
      },
      {
        name: "Curated Guide",
        link: "/home/curated-guide",
        icon: Heart,
        color: "text-violet-400",
        badge: "new",
      },
      {
        name: "Trending Repos",
        link: "/home/trending",
        icon: ChartNoAxesCombined,
        color: "text-pink-400",
      },
      {
        name: "Selfhost Projects",
        link: "/home/selfhost-projects",
        icon: Server,
        color: "text-teal-400",
        badge: "new",
      },
      {
        name: "OSS Alternatives",
        link: "/home/oss-alternatives",
        icon: ArrowLeftRight,
        color: "text-cyan-400",
        badge: "new",
      },
      {
        name: "Find Issues",
        link: "/home/issues",
        icon: AlertCircle,
        color: "text-red-400",
      },
      {
        name: "Timelines",
        link: "/home/timelines",
        icon: Layers,
        color: "text-violet-400",
        badge: "new",
      },
    ],
  },
  {
    title: "Community",
    items: [
      {
        name: "Contributors",
        link: "/home/contributors",
        icon: ChartNoAxesCombined,
        color: "text-yellow-400",
      },
      {
        name: "Resources",
        link: "/home/resources",
        icon: HandHelping,
        color: "text-yellow-400",
      },
      {
        name: "Bounties",
        link: "/home/bounties",
        icon: AlertCircle,
        color: "text-green-400",
      },
      {
        name: "Forum",
        link: "/home/forum",
        icon: MessageCircle,
        color: "text-yellow-400",
      },
    ],
  },
  {
    title: "Account",
    items: [
      // Dashboard overview / PRs / issues / orgs intentionally hidden (routes kept)
      {
        name: "Repo Analyzer",
        link: "/home/repo-analyzer",
        icon: ScanSearch,
        color: "text-emerald-400",
      },
      {
        name: "Marketplace",
        link: "/home/marketplace",
        icon: Briefcase,
        color: "text-neutral-600",
        locked: !isMarketplaceEnabled(),
      },
      {
        name: "Bookmarks",
        link: "/home/bookmarks",
        icon: Bookmark,
        color: "text-sky-400",
      },
      {
        name: "Claim project",
        link: "/home/claim",
        icon: BadgeCheck,
        color: "text-sky-400",
      },
      {
        name: "Settings",
        link: "/home/settings",
        icon: Settings,
        color: "text-yellow-400",
      },
    ],
  },
  {
    title: "Contact Us",
    items: [
      {
        name: "Contact",
        link: "/contact",
        icon: Heart,
        color: "text-pink-400",
      },
      {
        name: "Submit OSS",
        link: "/submit-oss",
        icon: Send,
        color: "text-sky-400",
      },
    ],
  },
];

export default function NavLinks({
  collapsed,
  isOpen,
  isAuthenticated = false,
  isAuthLoading = false,
}: {
  collapsed?: boolean;
  isOpen?: boolean;
  isAuthenticated?: boolean;
  /** While true, do not show login-required locks (auth still resolving) */
  isAuthLoading?: boolean;
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      className={`sm:flex flex-col mt-16 sm:mt-10 gap-5 sm:px-0.5 py-1 ${isOpen ? "" : "hidden"}`}
    >
      {navLinks.map((group) => (
        <div key={group.title} className="space-y-1">
          {!collapsed && (
            <div className="px-3 py-1 text-[10px] font-semibold text-neutral-500 tracking-wider uppercase">
              {group.title}
            </div>
          )}
          <div className="space-y-0.5 w-full">
            {group.items.map((item) => {
              const isActive =
                item.link === "/home"
                  ? pathname === item.link
                  : pathname === item.link ||
                    pathname.startsWith(item.link + "/");
              const Icon = item.icon;

              const isFeatureLocked = "locked" in item && item.locked === true;

              const isSettingsLink = item.link === "/home/settings";
              const isClaimLink = item.link.startsWith("/home/claim");
              const isRepoAnalyzerLink = item.link.startsWith("/home/repo-analyzer");
              const isTimelinesLink = item.link.startsWith("/home/timelines");
              const isMarketplacePost =
                item.link.startsWith("/home/marketplace/post");
              // Wait for auth resolve before treating routes as login-gated
              const isAuthRequired =
                !mounted || isAuthLoading
                  ? false
                  : (!isAuthenticated && isSettingsLink) ||
                    (!isAuthenticated && isClaimLink) ||
                    (!isAuthenticated && isRepoAnalyzerLink) ||
                    (!isAuthenticated && isTimelinesLink) ||
                    (!isAuthenticated && isMarketplacePost && !isFeatureLocked);

              const isDisabled = isFeatureLocked || isAuthRequired;
              const disabledTitle = isFeatureLocked
                ? "Coming soon — Marketplace is temporarily locked"
                : "Login required";

              const rowLayout = clsx(
                "relative flex items-center gap-2.5 overflow-hidden rounded-lg",
                "px-3 py-2 text-xs sm:text-sm",
                "transition-all duration-200 ease-out",
                collapsed ? "justify-center" : "justify-start w-full",
              );

              if (isDisabled) {
                return (
                  <div key={item.name} className="relative w-full">
                    <div
                      className={clsx(
                        rowLayout,
                        "cursor-not-allowed",
                        isFeatureLocked
                          ? "text-neutral-600 opacity-40"
                          : "text-neutral-500 opacity-50",
                      )}
                      title={disabledTitle}
                      aria-disabled="true"
                    >
                      <Icon
                        size={16}
                        className={clsx(
                          "shrink-0",
                          isFeatureLocked ? "text-neutral-700" : "text-neutral-600",
                        )}
                      />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.name}</span>
                          <Lock
                            size={14}
                            className={
                              isFeatureLocked
                                ? "text-neutral-700 shrink-0"
                                : "text-neutral-500 shrink-0"
                            }
                          />
                        </>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.name} className="relative w-full">
                  <Link
                    href={item.link}
                    aria-current={isActive ? "page" : undefined}
                    title={item.name}
                    className={clsx(
                      rowLayout,
                      "group",
                      // Inactive — plain on sidebar bg
                      !isActive &&
                        "bg-transparent text-neutral-400 font-normal hover:bg-white/[0.05] hover:text-neutral-200",
                      // Active — floating #171718 pill
                      isActive &&
                        "bg-[#171718] text-[#F5F5F5] font-semibold",
                    )}
                  >
                    <Icon
                      size={16}
                      className={clsx(
                        "shrink-0 transition-colors duration-200 ease-out",
                        // Keep per-item brand colors; only force light icons on the active pill
                        isActive ? "text-[#F5F5F5]" : item.color,
                      )}
                    />
                    {!collapsed && (
                      <span className="flex min-w-0 flex-1 items-center gap-2 truncate pr-2">
                        {item.name.replace("(Beta)", "").trim()}
                        {item.name.includes("(Beta)") && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-500 border border-green-500/20 font-bold uppercase tracking-tight">
                            Beta
                          </span>
                        )}
                        {"badge" in item &&
                          typeof item.badge === "string" &&
                          item.badge && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-400/25 font-bold uppercase tracking-tight shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </span>
                    )}

                    {/* Short accent tick flush to the right border of the active pill */}
                    {isActive && !isFeatureLocked && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute right-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full"
                        style={{ backgroundColor: ACCENT }}
                      />
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
