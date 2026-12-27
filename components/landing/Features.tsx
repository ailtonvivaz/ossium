"use client";

import Container, { SECTION_Y } from "@/components/ui/Container";
import DashedFrame, {
  DashedEdge,
  DashedRule,
} from "@/components/landing/DashedFrame";
import SectionHeading from "@/components/landing/SectionHeading";
import {
  AlertCircle,
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  ChartNoAxesCombined,
  Check,
  CodeXml,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  MessageCircle,
  Server,
  Settings,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

/** Product demo video (converted from GIF — ~13× smaller payload) */
const FEATURE_DEMO_MP4 = "/demo/videos/demo-placeholder-vid.mp4";
const FEATURE_DEMO_WEBM = "/demo/videos/demo-placeholder-vid.webm";
const FEATURE_DEMO_POSTER = "/demo/videos/demo-placeholder-poster.webp";

type Feature = {
  id: string;
  label: string;
  short: string;
  icon: LucideIcon;
  badge: string;
  title: string;
  description: string;
  points: string[];
  href: string;
  cta: string;
};

const features: Feature[] = [
  {
    id: "top-oss",
    label: "Top OSS",
    short: "Best projects",
    icon: LayoutDashboard,
    badge: "Discover",
    title: "Browse good open source projects",
    description:
      "A simple list of strong projects you can contribute to. No endless searching.",
    points: [
      "Hand-picked projects, not random noise",
      "Jump to issues, trending, or programs from here",
      "Free to explore — no login needed",
    ],
    href: "/home",
    cta: "Open home",
  },
  {
    id: "trending",
    label: "Trending",
    short: "Hot repos",
    icon: ChartNoAxesCombined,
    badge: "Discover",
    title: "See what’s trending on GitHub",
    description:
      "Filter by language, topic, and how active the repo is. Skip dead projects.",
    points: [
      "See what’s popular right now",
      "Filter by the stack you use",
      "Open a repo and start contributing",
    ],
    href: "/home/trending",
    cta: "Open trending",
  },
  {
    id: "yc-oss",
    label: "YC-OSS",
    short: "YC companies",
    icon: Handshake,
    badge: "Discover",
    title: "YC companies that ship open source",
    description:
      "Browse Y Combinator startups with public repos. Find modern projects to work on.",
    points: [
      "YC companies and their OSS in one list",
      "Open a company page for more detail",
      "Good if you like product-side open source",
    ],
    href: "/home/yc-oss",
    cta: "Explore YC-OSS",
  },
  {
    id: "oss-alternatives",
    label: "OSS Alternatives",
    short: "SaaS swaps",
    icon: ArrowLeftRight,
    badge: "Discover",
    title: "Open source alternatives to paid tools",
    description:
      "Find free open source replacements for the proprietary software you already use.",
    points: [
      "Browse alternatives by software category",
      "Compare options before you switch",
      "Every listing links to the real project",
    ],
    href: "/home/oss-alternatives",
    cta: "Explore alternatives",
  },
  {
    id: "selfhost-projects",
    label: "Selfhost Projects",
    short: "Self-host OSS",
    icon: Server,
    badge: "Discover",
    title: "Self-host open source on your own server",
    description:
      "A directory of open source projects you can host yourself — analytics, automation, media, and more.",
    points: [
      "Curated self-hostable projects by category",
      "Own your data and your stack",
      "Links to source and docs for each project",
    ],
    href: "/home/selfhost-projects",
    cta: "Browse selfhost projects",
  },
  {
    id: "gsoc",
    label: "GSoC",
    short: "Orgs list",
    icon: GraduationCap,
    badge: "Programs",
    title: "GSoC orgs in one list",
    description:
      "See orgs that took part in Google Summer of Code. Plan early without hunting all over the web.",
    points: [
      "Past GSoC orgs in one place",
      "Use with issues to prep your application",
      "Timeline for the program season",
    ],
    href: "/home/gsoc",
    cta: "Browse GSoC",
  },
  {
    id: "issues",
    label: "Issues",
    short: "Good first issues",
    icon: AlertCircle,
    badge: "Contribute",
    title: "Find issues you can work on",
    description:
      "Look for open and beginner-friendly issues without jumping between a dozen GitHub tabs.",
    points: [
      "Built for people who want to contribute",
      "Filter by language and topic",
      "Pick something and start coding",
    ],
    href: "/home/issues",
    cta: "Find issues",
  },
  {
    id: "bounties",
    label: "Bounties",
    short: "Paid work",
    icon: Star,
    badge: "Community",
    title: "Bounties on open source work",
    description:
      "See paid tasks when projects offer rewards. Post or claim bounties here.",
    points: [
      "Find paid open source tasks",
      "Create or browse bounties",
      "Use next to issues and projects",
    ],
    href: "/home/bounties",
    cta: "View bounties",
  },
  {
    id: "marketplace",
    label: "Marketplace",
    short: "Hiring posts",
    icon: Briefcase,
    badge: "Hiring",
    title: "Jobs from open source teams",
    description:
      "Browse hiring posts tied to real OSS projects. If you claimed a project, you can post jobs too.",
    points: [
      "Jobs linked to claimed projects",
      "Post and manage your own listings",
      "Roles from people who actually ship OSS",
    ],
    href: "/home/marketplace",
    cta: "Open marketplace",
  },
  {
    id: "claim",
    label: "Claim",
    short: "Prove ownership",
    icon: BadgeCheck,
    badge: "Projects",
    title: "Claim your project",
    description:
      "Connect GitHub and prove you’re the owner or admin. You get a verified mark and can post jobs.",
    points: [
      "Verify with your GitHub account",
      "Verified tick shows on the home cards",
      "Needed before you post marketplace jobs",
    ],
    href: "/home/claim",
    cta: "Claim a project",
  },
  {
    id: "programs",
    label: "OSS Programs",
    short: "Mentorships",
    icon: CodeXml,
    badge: "Programs",
    title: "Other open source programs",
    description:
      "Mentorships and seasonal programs beyond GSoC — all in one directory.",
    points: [
      "One list of programs to apply to",
      "Prep even outside application season",
      "Easy path into discovery and issues",
    ],
    href: "/home/oss-programs",
    cta: "View programs",
  },
  {
    id: "contributors",
    label: "Contributors",
    short: "Leaderboard",
    icon: Users,
    badge: "Community",
    title: "People contributing on ossium",
    description:
      "See profiles and a leaderboard of active contributors.",
    points: [
      "Public profiles",
      "Leaderboard of activity",
      "See what others are working on",
    ],
    href: "/home/contributors",
    cta: "View contributors",
  },
  {
    id: "resources",
    label: "Resources",
    short: "Learn",
    icon: BookOpen,
    badge: "Learn",
    title: "Guides and learning links",
    description:
      "Short list of tutorials and guides to get better at open source.",
    points: [
      "Hand-picked learning links",
      "Videos and write-ups in one place",
      "Pairs with our blog",
    ],
    href: "/home/resources",
    cta: "Browse resources",
  },
  {
    id: "forum",
    label: "Forum",
    short: "Discuss",
    icon: MessageCircle,
    badge: "Community",
    title: "Talk with other contributors",
    description:
      "Ask questions, share tips, and talk about open source with the community.",
    points: [
      "Simple discussion board",
      "Ask for help on PRs and issues",
      "Share feedback about ossium",
    ],
    href: "/home/forum",
    cta: "Open forum",
  },
  {
    id: "settings",
    label: "Settings",
    short: "Account",
    icon: Settings,
    badge: "Account",
    title: "Your account and GitHub",
    description:
      "Update your profile, connect GitHub, and change basic preferences.",
    points: [
      "Profile and account",
      "Connect or disconnect GitHub",
      "Simple preferences",
    ],
    href: "/home/settings",
    cta: "Open settings",
  },
];

/** Main discovery/contribution surfaces shown as top tabs */
const TOP_FEATURE_IDS = [
  "top-oss",
  "trending",
  "yc-oss",
  "gsoc",
  "issues",
] as const;

const topFeatures = TOP_FEATURE_IDS.map(
  (id) => features.find((f) => f.id === id)!,
).filter(Boolean);

const bottomFeatures = features.filter(
  (f) => !(TOP_FEATURE_IDS as readonly string[]).includes(f.id),
);

export default function Features() {
  const [activeId, setActiveId] = useState(topFeatures[0].id);
  const active = features.find((f) => f.id === activeId) ?? features[0];
  const ActiveIcon = active.icon;

  return (
    <section id="features" className="relative w-full bg-[#0E0F10] text-[#E5E5E5]">
      <Container className={SECTION_Y}>
        <div className="flex flex-col items-center text-center mb-10 sm:mb-12">
          <SectionHeading label="Features" />
          <h2
            className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] max-w-3xl"
            style={{ color: "#E5E5E5" }}
          >
            What you can do in ossium
          </h2>
          <p className="mt-4 text-neutral-400 text-sm sm:text-base max-w-xl leading-relaxed">
            Main tools are on top. Click one to see what it does. More tools
            are listed below.
          </p>
        </div>

        <DashedFrame>
          <div
            className="grid grid-cols-3 sm:grid-cols-6"
            role="tablist"
            aria-label="Core features"
          >
            {topFeatures.map((feature, index) => {
              const Icon = feature.icon;
              const isActive = feature.id === activeId;
              const isEndOfMobileRow = (index + 1) % 3 === 0;
              const isFirstMobileRow = index < 3;
              return (
                <button
                  key={feature.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  id={`feature-tab-${feature.id}`}
                  aria-controls="feature-panel"
                  onClick={() => setActiveId(feature.id)}
                  className={`group relative bg-transparent px-2 sm:px-3 py-3.5 sm:py-4 flex flex-col items-center gap-1.5 text-center cursor-pointer select-none transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#09AE5B]/50 focus-visible:ring-inset ${
                    isActive
                      ? "text-[#E5E5E5]"
                      : "text-neutral-500 hover:text-[#E5E5E5] active:scale-[0.98]"
                  }`}
                >
                  {/* Internal dividers — new dash pattern */}
                  {index > 0 ? (
                    <DashedEdge side="left" className="hidden sm:block" />
                  ) : null}
                  {!isEndOfMobileRow ? (
                    <DashedEdge side="right" className="sm:hidden" />
                  ) : null}
                  {isFirstMobileRow ? (
                    <DashedEdge side="bottom" className="sm:hidden" />
                  ) : null}

                  <span
                    className={`flex h-9 w-9 items-center justify-center bg-transparent transition-all duration-200 ring-1 ${
                      isActive
                        ? "ring-[#09AE5B]/50 text-[#09AE5B] scale-105"
                        : "ring-white/15 text-neutral-400 group-hover:ring-white/30 group-hover:text-[#E5E5E5] group-hover:scale-105"
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.75} />
                  </span>
                  <span className="flex flex-col gap-0.5 w-full">
                    <span
                      className={`text-[11px] sm:text-xs font-semibold leading-tight truncate px-0.5 transition-colors ${
                        isActive ? "text-white" : "group-hover:text-[#E5E5E5]"
                      }`}
                    >
                      {feature.label}
                    </span>
                    <span className="text-[9px] sm:text-[10px] text-neutral-500 font-normal truncate px-0.5 hidden sm:block group-hover:text-neutral-400 transition-colors">
                      {feature.short}
                    </span>
                  </span>

                  <span
                    className={`absolute bottom-0 left-2 right-2 h-[2px] transition-all duration-200 ${
                      isActive
                        ? "bg-[#09AE5B] opacity-100"
                        : "bg-transparent opacity-0 group-hover:bg-neutral-600 group-hover:opacity-100"
                    }`}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>

          <DashedRule />

          <div
            id="feature-panel"
            role="tabpanel"
            aria-labelledby={`feature-tab-${active.id}`}
            className="grid grid-cols-1 lg:grid-cols-2 gap-0 min-h-[520px] sm:min-h-[540px] lg:min-h-[480px]"
          >
            <div className="relative flex flex-col justify-center px-8 sm:px-10 lg:px-12 py-8 sm:py-10 h-full min-h-[280px] lg:min-h-0">
              <DashedEdge side="bottom" className="lg:hidden" />

              <div className="inline-flex items-center gap-2 self-start text-[11px] font-medium text-neutral-300 mb-4 px-2 py-1 ring-1 ring-white/15">
                <ActiveIcon size={12} className="text-[#09AE5B]" />
                {active.badge}
              </div>

              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug mb-3 min-h-[2.5em] sm:min-h-[2.4em]">
                {active.title}
              </h3>
              <p className="text-neutral-400 text-sm sm:text-[15px] leading-relaxed mb-6 max-w-md min-h-[4.5em] font-normal">
                {active.description}
              </p>

              <ul className="flex flex-col gap-3 mb-8 min-h-[6.5rem]">
                {active.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-2.5 text-sm text-neutral-300"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center ring-1 ring-white/15">
                      <Check
                        size={12}
                        className="text-[#09AE5B]"
                        strokeWidth={2.5}
                      />
                    </span>
                    <span className="leading-snug">{point}</span>
                  </li>
                ))}
              </ul>

              <div>
                <Link
                  href={active.href}
                  className="inline-flex items-center justify-center gap-2 px-3.5 h-8 rounded bg-[#E5E5E5] text-[#0E0F10] text-xs font-medium hover:bg-[#d4d4d4] transition-colors"
                >
                  {active.cta}
                </Link>
              </div>
            </div>

            <div className="relative flex items-center justify-center h-full min-h-[280px] sm:min-h-[320px] lg:min-h-0 p-5 sm:p-7 lg:p-9 overflow-hidden">
              {/* Full-height vertical dash between content and demo (edge-to-edge) */}
              <DashedEdge side="left" className="hidden lg:block" />
              <div
                className="absolute inset-0 opacity-30 pointer-events-none"
                style={{
                  backgroundImage: `
                    linear-gradient(to right, #1f1f1f 1px, transparent 1px),
                    linear-gradient(to bottom, #1f1f1f 1px, transparent 1px)
                  `,
                  backgroundSize: "24px 24px",
                }}
                aria-hidden
              />

              <div className="relative w-full max-w-[240px] sm:max-w-[280px] lg:max-w-[300px] aspect-square mx-auto pr-1.5 pb-1.5">
                <div className="relative h-full w-full">
                  <div
                    className="absolute inset-0 translate-x-1.5 translate-y-1.5 ring-1 ring-white/10 bg-[#161718]"
                    aria-hidden
                  />
                  <div
                    className="absolute inset-0 translate-x-0.5 translate-y-0.5 ring-1 ring-white/10 bg-[#121314]"
                    aria-hidden
                  />

                  <div className="relative z-[1] h-full w-full overflow-hidden ring-1 ring-white/20 bg-black aspect-square">
                    <video
                      className="absolute inset-0 h-full w-full object-cover object-center"
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      poster={FEATURE_DEMO_POSTER}
                      aria-label={`${active.label} product demo`}
                      onLoadedData={(e) => {
                        const v = e.currentTarget;
                        if (v.paused) {
                          void v.play().catch(() => {});
                        }
                      }}
                    >
                      <source src={FEATURE_DEMO_MP4} type="video/mp4" />
                      <source src={FEATURE_DEMO_WEBM} type="video/webm" />
                    </video>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DashedFrame>

        {/* More features — dashed frame grid */}
        <div className="mt-8">
          <div className="flex items-center gap-3 mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500 shrink-0">
              More features
            </p>
            <DashedRule className="flex-1" />
          </div>
          <DashedFrame>
            <div
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
              role="tablist"
              aria-label="More features"
            >
              {(() => {
                // Pad to multiple of LCM(2,3,4)=12 so last row is complete at every breakpoint
                const GRID_SLOTS = 12;
                const padCount = Math.max(
                  0,
                  GRID_SLOTS - bottomFeatures.length,
                );
                const slots: Array<Feature | null> = [
                  ...bottomFeatures,
                  ...Array.from({ length: padCount }, () => null),
                ];

                const cellEdges = (i: number) => (
                  <>
                    {i % 2 === 1 ? (
                      <DashedEdge side="left" className="sm:hidden" />
                    ) : null}
                    {i % 3 !== 0 ? (
                      <DashedEdge
                        side="left"
                        className="hidden sm:block lg:hidden"
                      />
                    ) : null}
                    {i % 4 !== 0 ? (
                      <DashedEdge side="left" className="hidden lg:block" />
                    ) : null}
                    {i >= 2 ? (
                      <DashedEdge side="top" className="sm:hidden" />
                    ) : null}
                    {i >= 3 ? (
                      <DashedEdge
                        side="top"
                        className="hidden sm:block lg:hidden"
                      />
                    ) : null}
                    {i >= 4 ? (
                      <DashedEdge side="top" className="hidden lg:block" />
                    ) : null}
                  </>
                );

                return slots.map((feature, i) => {
                  if (!feature) {
                    // Empty filler — still draws grid borders for the incomplete last cell
                    return (
                      <div
                        key={`more-feature-empty-${i}`}
                        className="relative min-h-[4.5rem] px-4 sm:px-5 py-4"
                        aria-hidden
                      >
                        {cellEdges(i)}
                      </div>
                    );
                  }

                  const Icon = feature.icon;
                  const isActive = feature.id === activeId;

                  return (
                    <button
                      key={feature.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="feature-panel"
                      onClick={() => {
                        setActiveId(feature.id);
                        document
                          .getElementById("feature-panel")
                          ?.scrollIntoView({
                            behavior: "smooth",
                            block: "nearest",
                          });
                      }}
                      className={[
                        "group relative flex items-center gap-3 text-left px-4 sm:px-5 py-4 bg-transparent",
                        "cursor-pointer select-none transition-all duration-200 outline-none",
                        "focus-visible:ring-2 focus-visible:ring-[#09AE5B]/40 focus-visible:ring-inset",
                        isActive
                          ? "text-[#E5E5E5]"
                          : "text-neutral-400 hover:text-[#E5E5E5] active:scale-[0.99]",
                      ].join(" ")}
                    >
                      {cellEdges(i)}

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center ring-1 transition-colors ${
                          isActive
                            ? "ring-[#09AE5B]/40 text-[#09AE5B]"
                            : "ring-white/15 text-neutral-500 group-hover:text-neutral-300"
                        }`}
                      >
                        <Icon size={16} strokeWidth={1.75} />
                      </span>
                      <span className="min-w-0 flex flex-col gap-0.5">
                        <span className="text-sm font-semibold truncate text-white">
                          {feature.label}
                        </span>
                        <span className="text-[11px] text-neutral-500 truncate font-normal">
                          {feature.short}
                        </span>
                      </span>
                    </button>
                  );
                });
              })()}
            </div>
          </DashedFrame>
        </div>

      </Container>
    </section>
  );
}
