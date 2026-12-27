"use client";

import { Github } from "@/components/brand-icons";
import {
  ctaIconClass,
  ctaPrimaryClassSm,
  ctaPrimaryStyle,
  ctaSecondaryClassSm,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { Mail, Menu, MessageCircle, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface NavbarProps {
  onMenuClick?: () => void;
  isSidebarOpen?: boolean;
}

export default function Navbar({ onMenuClick, isSidebarOpen }: NavbarProps) {
  const { data: session } = useCachedSession();
  const isSignedIn = !!session?.user;

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#0E0F10] px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={isSidebarOpen ? "Close menu" : "Open menu"}
          aria-expanded={isSidebarOpen}
          className={cn(ctaIconClass, "md:hidden")}
        >
          <Menu size={18} />
        </button>
        <Link href="/" aria-label="Ossium home" className="shrink-0">
          <Image
            src="/logo/ossium_fullname_logo.webp"
            alt="Ossium"
            width={160}
            height={40}
            priority
            className="h-7 w-auto"
          />
        </Link>
      </div>

      <nav
        aria-label="Quick links"
        className="flex shrink-0 items-center gap-1.5 sm:gap-2"
      >
        <a
          href="https://github.com/ig-imanish/ossium"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ossium source on GitHub"
          title="Ossium source on GitHub"
          className={cn(ctaSecondaryClassSm, "hidden gap-1.5 sm:inline-flex")}
          style={ctaSecondaryStyle}
        >
          <Github size={15} aria-hidden="true" />
          <span className="hidden lg:inline">GitHub</span>
        </a>
        <Link
          href="/home/forum"
          aria-label="Community forum"
          title="Community forum"
          className={cn(ctaSecondaryClassSm, "hidden gap-1.5 sm:inline-flex")}
          style={ctaSecondaryStyle}
        >
          <MessageCircle size={15} aria-hidden="true" />
          <span className="hidden lg:inline">Forum</span>
        </Link>
        <a
          href="mailto:help@ossium.in"
          aria-label="Email Ossium"
          title="Email Ossium"
          className={ctaIconClass}
          style={ctaSecondaryStyle}
        >
          <Mail size={16} aria-hidden="true" />
        </a>
        <Link
          href={isSignedIn ? "/home/settings" : "/auth"}
          aria-label={isSignedIn ? "Account settings" : "Sign in"}
          className={isSignedIn ? ctaSecondaryClassSm : ctaPrimaryClassSm}
          style={isSignedIn ? ctaSecondaryStyle : ctaPrimaryStyle}
        >
          <UserRound size={15} aria-hidden="true" />
          <span>{isSignedIn ? "Account" : "Sign in"}</span>
        </Link>
      </nav>
    </header>
  );
}
