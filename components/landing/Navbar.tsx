"use client";

import { Github } from "@/components/brand-icons";
import Container from "@/components/ui/Container";
import { signOut } from "@/lib/auth-client";
import { OSS_REPO_URL } from "@/lib/constants";
import { datasite } from "@/lib/datasite";
import DashedFrame, {
  DashedEdge,
  DashedRule,
} from "@/components/landing/DashedFrame";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Bookmark,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  CodeXml,
  Gift,
  Handshake,
  Heart,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Newspaper,
  Palette,
  ScanSearch,
  Send,
  Server,
  Settings,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

/* ─── Mega-menu data ─────────────────────────────────────────────── */

type MegaItem = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

type MegaColumn = {
  heading: string;
  items: MegaItem[];
};

type NavDropdown = {
  id: string;
  label: string;
  columns: MegaColumn[];
};

type NavSimple = {
  id: string;
  label: string;
  href: string;
};

type NavEntry = NavDropdown | NavSimple;

function isDropdown(entry: NavEntry): entry is NavDropdown {
  return "columns" in entry;
}

/**
 * Top-level nav grouped by product surface:
 * Platform  → discover repos, programs, product tools
 * Resources → community, learning, personal workspace
 * Company   → about Ossium, support, legal
 */
const NAV_ENTRIES: NavEntry[] = [
  {
    id: "platform",
    label: "Platform",
    columns: [
      {
        heading: "Discover",
        items: [
          {
            href: "/home",
            title: "Top OSS",
            description: "Curated project catalog",
            icon: Home,
          },
          {
            href: "/home/trending",
            title: "Trending Repos",
            description: "Rising on GitHub",
            icon: ChartNoAxesCombined,
          },
          {
            href: "/home/issues",
            title: "Find Issues",
            description: "Good first issues",
            icon: AlertCircle,
          },
          {
            href: "/home/web3",
            title: "Web3 OSS",
            description: "Crypto open source",
            icon: Wallet,
          },
          {
            href: "/home/curated-guide",
            title: "Curated Guide",
            description: "Hand-picked repos",
            icon: Heart,
          },
          {
            href: "/home/oss-alternatives",
            title: "OSS Alternatives",
            description: "FOSS swaps for SaaS",
            icon: ArrowLeftRight,
          },
          {
            href: "/home/selfhost-projects",
            title: "Selfhost Projects",
            description: "Run OSS on your server",
            icon: Server,
          },
        ],
      },
      {
        heading: "Programs",
        items: [
          {
            href: "/home/gsoc",
            title: "GSoC Orgs",
            description: "Summer of Code",
            icon: Building2,
          },
          {
            href: "/home/oss-programs",
            title: "OSS Programs",
            description: "Fellowships & more",
            icon: CodeXml,
          },
          {
            href: "/home/yc-oss",
            title: "YC-OSS",
            description: "YC open source",
            icon: Handshake,
          },
          {
            href: "/eligibility",
            title: "Eligibility",
            description: "Program requirements",
            icon: BadgeCheck,
          },
          {
            href: "/oss-perks",
            title: "OSS Perks",
            description: "Free tools & credits",
            icon: Gift,
          },
        ],
      },
      {
        heading: "Product tools",
        items: [
          {
            href: "/home/repo-analyzer",
            title: "Repo Analyzer",
            description: "Deep repo insights",
            icon: ScanSearch,
          },
        ],
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    columns: [
      {
        heading: "Community",
        items: [
          {
            href: "/home/contributors",
            title: "Contributors",
            description: "Top builders",
            icon: Users,
          },
          {
            href: "/home/forum",
            title: "Forum",
            description: "Community discussion",
            icon: MessageCircle,
          },
          {
            href: "/home/bounties",
            title: "Bounties",
            description: "Paid open issues",
            icon: Star,
          },
        ],
      },
      {
        heading: "Learn",
        items: [
          {
            href: "/home/resources",
            title: "Resource Hub",
            description: "Learning material",
            icon: BookOpen,
          },
          {
            href: "https://blog.ossium.in/",
            title: "Blog",
            description: "Guides & updates",
            icon: Newspaper,
          },
        ],
      },
      {
        heading: "Your workspace",
        items: [
          {
            href: "/home/bookmarks",
            title: "Bookmarks",
            description: "Saved repositories",
            icon: Bookmark,
          },
          {
            href: "/home/claim",
            title: "Claim project",
            description: "Verify ownership",
            icon: BadgeCheck,
          },
          {
            href: "/home/marketplace",
            title: "Marketplace",
            description: "Jobs from OSS",
            icon: Briefcase,
          },
          {
            href: "/home/settings",
            title: "Settings",
            description: "Account preferences",
            icon: Settings,
          },
        ],
      },
    ],
  },
  {
    id: "company",
    label: "Company",
    columns: [
      {
        heading: "About",
        items: [
          {
            href: "/about",
            title: "About Ossium",
            description: "Our mission",
            icon: Building2,
          },
          {
            href: "/brand",
            title: "Brand",
            description: "Logo & guidelines",
            icon: Palette,
          },
          {
            href: "/contact",
            title: "Contact",
            description: "Reach the team",
            icon: Send,
          },
        ],
      },
      {
        heading: "Legal",
        items: [
          {
            href: "/privacy",
            title: "Privacy Policy",
            description: "Your data rights",
            icon: BookOpen,
          },
          {
            href: "/terms",
            title: "Terms of Service",
            description: "Usage guidelines",
            icon: Settings,
          },
        ],
      },
    ],
  },
  {
    id: "submit-oss",
    label: "Submit OSS",
    href: "/submit-oss",
  },
];

const OPEN_DELAY_MS = 50;
/** Close delay so cursor can travel into the wide mega panel */
const CLOSE_DELAY_MS = 200;
/** Soft ease for mega panel open/close */
const TRANSITION_MS = 260;
const EASE_OUT_SMOOTH = "cubic-bezier(0.16, 1, 0.3, 1)";

/* ─── Mega item row ──────────────────────────────────────────────── */

function MegaItemRow({
  item,
  onNavigate,
}: {
  item: MegaItem;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group/item flex items-center gap-3 rounded-xl p-2",
        "transition-colors duration-200 ease-out",
        "hover:bg-white/[0.05]",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          "bg-[#181819] text-neutral-300",
          "transition-[background-color,color,transform] duration-200 ease-out",
          "group-hover/item:bg-[#1f1f20] group-hover/item:text-[#E5E5E5]",
          "group-hover/item:scale-[1.03]",
        )}
      >
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#E5E5E5] leading-snug truncate transition-colors duration-200">
          {item.title}
        </span>
        <span className="mt-0.5 block text-xs text-neutral-500 leading-snug truncate whitespace-nowrap transition-colors duration-200 group-hover/item:text-neutral-400">
          {item.description}
        </span>
      </span>
    </Link>
  );
}

function MegaPanel({
  columns,
  onNavigate,
  className,
}: {
  columns: MegaColumn[];
  onNavigate?: () => void;
  className?: string;
}) {
  const colCount = Math.min(columns.length, 3);
  return (
    <DashedFrame
      className={cn(
        "w-full max-w-[calc(100vw-1.5rem)]",
        "shadow-2xl shadow-black/60",
        className,
      )}
      // Fully opaque so hero/content never shows through
      bg="#0E0F10"
      contentClassName="p-1"
      cornerBg="#0E0F10"
    >
      <div
        className={cn(
          "grid",
          colCount === 1 && "grid-cols-1",
          colCount === 2 && "grid-cols-1 md:grid-cols-2",
          colCount >= 3 && "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
        )}
      >
        {columns.map((col, colIndex) => (
          <div
            key={col.heading}
            className="relative min-w-0 flex flex-col gap-2 px-4 py-4 md:px-5 md:py-5 xl:px-6 xl:py-5"
          >
            {/*
              Column dividers (desktop mega is lg+ only):
              - Side-by-side cols → left dashed edge
              - 3-col menus at lg use 2-col grid: 3rd col stacks → top edge until xl
            */}
            {colIndex > 0 && !(colCount >= 3 && colIndex === 2) ? (
              <DashedEdge side="left" />
            ) : null}
            {colCount >= 3 && colIndex === 2 ? (
              <>
                <DashedEdge side="left" className="hidden xl:block" />
                <DashedEdge side="top" className="xl:hidden" />
              </>
            ) : null}

            <div className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
              {col.heading}
            </div>
            <div className="flex flex-col gap-0.5">
              {col.items.map((item) => (
                <MegaItemRow
                  key={item.href + item.title}
                  item={item}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </DashedFrame>
  );
}

/* ─── Desktop mega hover controller (shared timers — critical) ───── */

/**
 * One shared open/close timer for the whole topbar.
 * Per-item timers caused: leave Platform → close@220ms still fires after
 * Company already opened → menu collapses. Centralizing fixes that.
 */
function useDesktopMegaHover(openId: string | null, setOpenId: (id: string | null) => void) {
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openIdRef = useRef(openId);
  openIdRef.current = openId;

  const clearTimers = useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }, []);

  const requestOpen = useCallback(
    (id: string) => {
      clearTimers();
      // Already open on this item — stay
      if (openIdRef.current === id) return;
      // Switching from another mega item → open immediately (no flicker/collapse)
      if (openIdRef.current !== null) {
        setOpenId(id);
        return;
      }
      // Fresh open from closed — small delay to avoid accidental triggers
      openTimer.current = setTimeout(() => setOpenId(id), OPEN_DELAY_MS);
    },
    [clearTimers, setOpenId],
  );

  const requestClose = useCallback(() => {
    clearTimers();
    closeTimer.current = setTimeout(() => setOpenId(null), CLOSE_DELAY_MS);
  }, [clearTimers, setOpenId]);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return { requestOpen, requestClose, cancelClose };
}

/* ─── Desktop mega trigger ───────────────────────────────────────── */

function DesktopMegaItem({
  entry,
  openId,
  requestOpen,
  onToggle,
}: {
  entry: NavDropdown;
  openId: string | null;
  requestOpen: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  const isOpen = openId === entry.id;
  const colCount = entry.columns.length;
  // Width scales with columns; max keeps it on large screens without overflow
  const panelWidthClass =
    colCount >= 3
      ? "w-[min(92vw,52rem)]"
      : colCount === 2
        ? "w-[min(92vw,36rem)]"
        : "w-[min(92vw,20rem)]";

  return (
    <div
      className="relative shrink-0"
      onMouseEnter={() => requestOpen(entry.id)}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={cn(
          "relative z-[70] inline-flex items-center gap-1.5 rounded-full",
          "px-3 py-1.5 lg:px-3.5 text-sm font-medium whitespace-nowrap",
          "transition-[color,background-color,box-shadow] duration-200 ease-out",
          isOpen
            ? "bg-white/[0.08] text-[#E5E5E5] shadow-sm shadow-black/20"
            : "text-neutral-400 hover:bg-white/[0.04] hover:text-[#E5E5E5]",
        )}
        onClick={() => onToggle(entry.id)}
      >
        {entry.label}
        <ChevronDown
          size={14}
          className={cn(
            "shrink-0 transition-transform duration-300 ease-out",
            isOpen && "rotate-180",
          )}
          style={{ transitionTimingFunction: EASE_OUT_SMOOTH }}
        />
      </button>

      {/*
       * Panel centered under the topbar (fixed → viewport/nav center),
       * regardless of which nav link triggered it.
       * Smooth fade + slide-up + slight scale on open/close.
       */}
      <div
        className={cn(
          "fixed left-1/2 top-14 z-[60] -translate-x-1/2 will-change-[opacity,transform]",
          panelWidthClass,
          "transition-[opacity,transform,visibility]",
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "invisible pointer-events-none translate-y-2 scale-[0.98] opacity-0",
        )}
        style={{
          transitionDuration: `${TRANSITION_MS}ms`,
          transitionTimingFunction: EASE_OUT_SMOOTH,
        }}
      >
        <div className="absolute inset-x-0 -top-3 h-3" aria-hidden />
        <MegaPanel
          columns={entry.columns}
          className="origin-top transition-shadow duration-300 ease-out"
        />
      </div>
    </div>
  );
}

/* ─── Mobile accordion section (nested tree, not desktop mega grid) ─ */

function MobileAccordion({
  entry,
  open,
  onToggle,
  onNavigate,
}: {
  entry: NavDropdown;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  return (
    <div className="w-full border-b border-white/10 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold",
          "transition-colors duration-150",
          open ? "text-white" : "text-neutral-200",
        )}
      >
        <span>{entry.label}</span>
        <ChevronDown
          size={16}
          className={cn(
            "text-neutral-500 shrink-0 transition-transform duration-200 ease-out",
            open && "rotate-180",
          )}
        />
      </button>

      <div
        className={cn(
          "grid transition-all",
          open
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0",
        )}
        style={{
          transitionDuration: `${TRANSITION_MS}ms`,
          transitionTimingFunction: EASE_OUT_SMOOTH,
        }}
      >
        <div className="overflow-hidden">
          {/* Nested tree: section heading → leaf links */}
          <div className="pb-3 pl-2 pr-3 space-y-3">
            {entry.columns.map((col) => (
              <div key={col.heading} className="min-w-0">
                <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  {col.heading}
                </div>
                <ul className="flex flex-col">
                  {col.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.href + item.title}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5",
                            "text-neutral-300 hover:text-white hover:bg-white/[0.05]",
                            "transition-colors duration-150",
                          )}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/[0.04] text-neutral-400">
                            <Icon size={16} strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium leading-snug truncate">
                              {item.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-neutral-500 leading-snug truncate">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── User menu (topbar right) ───────────────────────────────────── */

type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

function UserAvatar({
  user,
  sizeClass,
}: {
  user: SessionUser;
  sizeClass: string;
}) {
  if (user.image) {
    return (
      <Image
        src={user.image}
        alt={user.name || "You"}
        width={32}
        height={32}
        unoptimized
        className={cn(sizeClass, "h-full w-full object-cover")}
      />
    );
  }
  return (
    <span
      className={cn(
        "flex h-full w-full items-center justify-center bg-[#242424] font-semibold text-[#E5E5E5]",
        sizeClass,
      )}
    >
      {(user.name || user.email || "U").charAt(0).toUpperCase()}
    </span>
  );
}

function UserMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openNow = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOpen(true);
  };

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const handleSignOut = async () => {
    setOpen(false);
    try {
      await signOut();
      datasite.track("sign_out");
    } finally {
      window.location.href = "/";
    }
  };

  const links = [
    { href: "/home/bookmarks", label: "Bookmarks", icon: Bookmark },
    { href: "/home/settings", label: "Settings", icon: Settings },
  ];

  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover)").matches;

  return (
    <div
      ref={rootRef}
      className="relative flex items-center"
      onMouseEnter={() => {
        if (canHover()) openNow();
      }}
      onMouseLeave={() => {
        if (canHover()) scheduleClose();
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="inline-flex size-[26px] sm:size-[28px] cursor-pointer items-center justify-center overflow-hidden rounded-full transition-opacity duration-200 hover:opacity-80 focus:outline-none"
      >
        <UserAvatar user={user} sizeClass="text-xs" />
      </button>

      <div
        className={cn(
          "absolute right-0 top-full z-[80] mt-2.5 origin-top-right",
          "transition-all duration-150 ease-out",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1 scale-95 opacity-0",
        )}
      >
        <DashedFrame
          className="w-60 shadow-2xl shadow-black/60"
          bg="#0E0F10"
          cornerBg="#0E0F10"
          contentClassName="p-1"
        >
          <div className="flex items-center gap-2.5 px-3 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full">
              <UserAvatar user={user} sizeClass="text-sm" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#E5E5E5]">
                {user.name || "Ossium user"}
              </div>
              <div className="truncate text-xs text-neutral-500">
                {user.email}
              </div>
            </div>
          </div>

          <DashedRule />

          <div className="p-1">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="group/item flex items-center gap-2.5 rounded-xl p-2 transition-colors duration-200 ease-out hover:bg-white/[0.05]"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#181819] text-neutral-300 transition-[background-color,color,transform] duration-200 ease-out group-hover/item:bg-[#1f1f20] group-hover/item:text-[#E5E5E5] group-hover/item:scale-[1.03]">
                  <Icon size={14} strokeWidth={1.75} />
                </span>
                <span className="text-sm font-medium text-neutral-300 transition-colors duration-200 group-hover/item:text-[#E5E5E5]">
                  {label}
                </span>
              </Link>
            ))}
          </div>

          <DashedRule />

          <div className="p-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="group/item flex w-full items-center gap-2.5 rounded-xl p-2 transition-colors duration-200 ease-out hover:bg-white/[0.05]"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#181819] text-neutral-300 transition-[background-color,color,transform] duration-200 ease-out group-hover/item:bg-[#1f1f20] group-hover/item:text-[#E5E5E5] group-hover/item:scale-[1.03]">
                <LogOut size={14} strokeWidth={1.75} />
              </span>
              <span className="text-sm font-medium text-neutral-300 transition-colors duration-200 group-hover/item:text-[#E5E5E5]">
                Sign out
              </span>
            </button>
          </div>
        </DashedFrame>
      </div>
    </div>
  );
}

/* ─── Navbar ─────────────────────────────────────────────────────── */

export default function Navbar() {
  const { data: session, isPending } = useCachedSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpenId, setDesktopOpenId] = useState<string | null>(null);
  const [mobileAccordionId, setMobileAccordionId] = useState<string | null>(
    null,
  );
  const navRef = useRef<HTMLElement>(null);
  const { requestOpen, requestClose, cancelClose } = useDesktopMegaHover(
    desktopOpenId,
    setDesktopOpenId,
  );

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    setMobileAccordionId(null);
  }, []);

  const toggleDesktop = useCallback(
    (id: string) => {
      cancelClose();
      setDesktopOpenId((cur) => (cur === id ? null : id));
    },
    [cancelClose],
  );

  // Close desktop mega + mobile drawer on outside click / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopOpenId(null);
        closeMobile();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setDesktopOpenId(null);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [closeMobile]);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const cta = (label: string, href: string) => (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center justify-center whitespace-nowrap px-3 sm:px-4 py-1 h-[26px] sm:h-[28px] rounded-full bg-[#D6D6D6] text-black text-xs sm:text-sm font-semibold hover:bg-[#E5E5E5] transition-colors duration-200"
    >
      {label}
    </Link>
  );

  return (
    <nav
      ref={navRef}
      className="fixed top-0 left-0 right-0 z-50 w-full bg-[#0E0F10]/80 backdrop-blur-sm"
    >
      <Container>
        <div className="relative">
          {/*
            [Logo] ………… [Platform · Resources · Company · Submit OSS · Pricing] ………… [Login]
            Three equal flex zones so the menu sits true-center.
          */}
          <div className="relative flex items-center h-14">
            {/* Left — brand */}
            <div className="flex flex-1 items-center justify-start min-w-0">
              <Link
                href="/"
                className="inline-flex items-center shrink-0"
              >
                <Image
                  src="/logo/ossium_fullname_logo.webp"
                  alt="Ossium"
                  width={160}
                  height={40}
                  priority
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </Link>
            </div>

            {/* Center — all menu links as one group */}
            <div
              className="hidden lg:flex absolute inset-y-0 left-0 right-0 mx-auto w-fit items-center gap-0.5 xl:gap-1"
              onMouseLeave={requestClose}
            >
              {NAV_ENTRIES.map((entry) =>
                isDropdown(entry) ? (
                  <DesktopMegaItem
                    key={entry.id}
                    entry={entry}
                    openId={desktopOpenId}
                    requestOpen={requestOpen}
                    onToggle={toggleDesktop}
                  />
                ) : (
                  <Link
                    key={entry.id}
                    href={entry.href}
                    onMouseEnter={() => requestClose()}
                    className={cn(
                      "relative z-[70] inline-flex items-center rounded-full whitespace-nowrap shrink-0",
                      "px-3 py-1.5 lg:px-3.5 text-sm font-medium",
                      "text-neutral-400 hover:text-[#E5E5E5] hover:bg-white/[0.04]",
                      "transition-[color,background-color] duration-200 ease-out",
                    )}
                  >
                    {entry.label}
                  </Link>
                ),
              )}
            </div>

            {/* Right — CTA + mobile toggle */}
            <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2 shrink-0">
              <a
                href={OSS_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Give Ossium a star on GitHub"
                aria-label="Give Ossium a star on GitHub"
                className="hidden min-[360px]:inline-flex h-[26px] sm:h-[28px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#3a3a3a] bg-[#151617] px-2 sm:px-3 text-neutral-300 transition-colors duration-200 hover:border-[#4a4a4a] hover:bg-[#1c1d1f] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
              >
                <Github className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="hidden min-[390px]:inline text-xs sm:text-sm font-medium">
                  Give a star
                </span>
              </a>

              {isPending ? (
                <div className="inline-flex items-center justify-center px-3 h-8">
                  <span className="animate-spin h-3 w-3 border-2 border-white/30 border-t-white rounded-full block" />
                </div>
              ) : session ? (
                <>
                  {cta("Go Home", "/home")}
                  <UserMenu user={session.user} />
                </>
              ) : (
                cta("Login Now", "/auth")
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="lg:hidden p-2 text-neutral-300 hover:text-[#E5E5E5] transition-colors"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {/* Topbar bottom edge — always under the 56px bar, not under the drawer */}
          <DashedRule />

          {/*
            Mobile drawer — accordion tree (Platform / Resources / Company expand;
            simple links for Submit OSS / Pricing). Solid bg so content is readable.
          */}
          <div
            className={cn(
              "lg:hidden overflow-hidden transition-all ease-out",
              // Slightly transparent so the page shows through (matches topbar glass)
              "bg-[#0E0F10]/85 backdrop-blur-md",
              mobileOpen
                ? "max-h-[min(85vh,920px)] opacity-100"
                : "max-h-0 opacity-0 pointer-events-none",
            )}
            style={{ transitionDuration: `${TRANSITION_MS + 40}ms` }}
          >
            <div className="max-h-[min(80vh,880px)] overflow-y-auto overscroll-contain pb-3">
              {NAV_ENTRIES.map((entry) =>
                isDropdown(entry) ? (
                  <MobileAccordion
                    key={entry.id}
                    entry={entry}
                    open={mobileAccordionId === entry.id}
                    onToggle={() =>
                      setMobileAccordionId((id) =>
                        id === entry.id ? null : entry.id,
                      )
                    }
                    onNavigate={closeMobile}
                  />
                ) : (
                  <Link
                    key={entry.id}
                    href={entry.href}
                    onClick={closeMobile}
                    className="flex w-full items-center px-4 py-3.5 text-sm font-semibold text-neutral-200 hover:text-white border-b border-white/10 last:border-b-0 transition-colors"
                  >
                    {entry.label}
                  </Link>
                ),
              )}
            </div>
          </div>
        </div>
      </Container>
    </nav>
  );
}
