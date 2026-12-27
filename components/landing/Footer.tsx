import { Github, Instagram, Linkedin, Twitter } from "@/components/brand-icons";
import Container, { SECTION_Y_TOP } from "@/components/ui/Container";
import DashedFrame, {
  DashedEdge,
  DashedRule,
} from "@/components/landing/DashedFrame";
import { cn } from "@/lib/utils";
import { OSS_CONTRIBUTING_URL, OSS_REPO_URL } from "@/lib/constants";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Left → right underline on hover (smooth scale-x from origin-left).
 * Use for text links; optional `className` for layout (e.g. inline-flex).
 */
function FooterLink({
  href,
  children,
  className,
  external,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
}) {
  const isExternal =
    external ??
    (href.startsWith("http") || href.startsWith("mailto:"));

  return (
    <Link
      href={href}
      target={isExternal && href.startsWith("http") ? "_blank" : undefined}
      rel={
        isExternal && href.startsWith("http")
          ? "noopener noreferrer"
          : undefined
      }
      className={cn(
        "group/flink relative inline-flex w-fit max-w-full items-center gap-2",
        "text-neutral-300 transition-colors duration-300 ease-out",
        "hover:text-[#E5E5E5]",
        className,
      )}
    >
      <span className="relative inline-block max-w-full">
        {children}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-0 left-0 h-px w-full",
            "origin-left scale-x-0 bg-current",
            "transition-transform duration-300 ease-out",
            "group-hover/flink:scale-x-100",
          )}
        />
      </span>
    </Link>
  );
}

const navColumns = [
  {
    title: "Product",
    links: [
      { label: "Home", href: "/home" },
      { label: "Bookmarks", href: "/home/bookmarks" },
      { label: "Timelines", href: "/home/timelines" },
      { label: "Repo Analyzer", href: "/home/repo-analyzer" },
      { label: "Claim project", href: "/home/claim" },
    ],
  },
  {
    title: "Discover",
    links: [
      { label: "Trending Repos", href: "/home/trending" },
      { label: "Find Issues", href: "/home/issues" },
      { label: "Web3 OSS", href: "/home/web3" },
      { label: "YC OSS", href: "/home/yc-oss" },
      { label: "Curated Guide", href: "/home/curated-guide" },
      { label: "OSS Alternatives", href: "/home/oss-alternatives" },
      { label: "Selfhost Projects", href: "/home/selfhost-projects" },
      { label: "GSoC Orgs", href: "/home/gsoc" },
      { label: "OSS Programs", href: "/home/oss-programs" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "Contributors", href: "/home/contributors" },
      { label: "Resources", href: "/home/resources" },
      { label: "Forum", href: "/home/forum" },
      { label: "Eligibility", href: "/eligibility" },
      { label: "OSS Perks", href: "/oss-perks" },
      { label: "Submit OSS", href: "/submit-oss" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Brand", href: "/brand" },
      { label: "Contact", href: "/contact" },
      { label: "Blog", href: "https://blog.ossium.in/" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact", href: "mailto:help@ossium.in" },
      { label: "Status", href: "https://status.ossium.in/" },
      { label: "Discord", href: "https://discord.gg/5p4PeZ37H" },
      { label: "Twitter", href: "https://x.com/Manixh02" },
      { label: "Instagram", href: "https://www.instagram.com/manixh.dev/" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/mxcorpin" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Source Code", href: OSS_REPO_URL },
      { label: "Contributing", href: OSS_CONTRIBUTING_URL },
      { label: "llms.txt", href: "/llms.txt" },
      { label: "llms-full.txt", href: "/llms-full.txt" },
      { label: "robots.txt", href: "/robots.txt" },
      { label: "sitemap.xml", href: "/sitemap.xml" },
      { label: "OpenAPI", href: "/openapi.json" },
      { label: "API Catalog", href: "/.well-known/api-catalog" },
      { label: "MCP", href: "/.well-known/mcp.json" },
    ],
  },
];

export default function Footer() {
  return (
    <footer
      className={`w-full bg-[#0E0F10] text-[#E5E5E5] pb-8 sm:pb-10 ${SECTION_Y_TOP}`}
    >
      <Container>
        <DashedFrame>
          {/* Brand row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-6 sm:px-8 md:px-10 py-6 sm:py-7">
            <div className="flex flex-col gap-1.5">
              <Link
                href="/"
                className="inline-flex w-fit items-center -ml-1 sm:-ml-1.5"
              >
                <Image
                  src="/logo/ossium_fullname_logo.webp"
                  alt="Ossium"
                  width={160}
                  height={40}
                  className="h-6 sm:h-7 w-auto object-contain object-left"
                />
              </Link>
              <p className="text-neutral-400 text-sm leading-relaxed max-w-sm">
                Discover open-source projects, YC Backed OSS, GSoC Orgs, issues,
                and bounties.
              </p>
              <FooterLink href="https://ossean.in" className="text-xs">
                <span className="inline-flex items-center gap-2">
                  Inspired by ossean.in
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </span>
              </FooterLink>
            </div>
            <Link
              href="https://status.ossium.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[30px] w-[250px] items-center justify-center gap-2 self-center text-[13px] font-medium text-neutral-300 transition-colors hover:text-white"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              All services are online
            </Link>
          </div>

          <DashedRule />

          {/*
            Nav columns — 2×3 on mobile/sm, 1×6 on lg.
            Left edge only on odd columns in a row / non-first on lg.
          */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-6 text-sm text-[#E5E5E5]">
            {navColumns.map((col, i) => (
              <div
                key={col.title}
                className="relative flex flex-col gap-3 px-6 sm:px-8 md:px-10 py-6 sm:py-7"
              >
                {/* Vertical split between Product|Community and Company|Support */}
                {i % 2 === 1 ? (
                  <DashedEdge side="left" className="lg:hidden" />
                ) : null}
                {/* Horizontal split between first and second row (mobile/sm only) */}
                {i >= 2 ? (
                  <DashedEdge side="top" className="lg:hidden" />
                ) : null}
                {/* Full 4-col verticals on large screens */}
                {i > 0 ? (
                  <DashedEdge side="left" className="hidden lg:block" />
                ) : null}

                <div className="text-base font-semibold text-white">
                  {col.title}
                </div>
                <div className="flex flex-col gap-2">
                  {col.links.map((link) => (
                    <FooterLink key={link.label} href={link.href}>
                      {link.label}
                    </FooterLink>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <DashedRule />

          {/* Social + copyright */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-6 sm:px-8 md:px-10 py-5 sm:py-6 text-xs text-neutral-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="inline-flex h-5 items-center text-xs font-medium leading-none text-neutral-500 tracking-wide">
                Follow us
              </span>
              <FooterLink
                href="https://x.com/Manixh02"
                className="h-5 items-center leading-none"
              >
                <span className="inline-flex h-5 items-center gap-2 leading-none">
                  <Twitter className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Twitter</span>
                  <span className="sr-only sm:hidden">Twitter</span>
                </span>
              </FooterLink>
              <FooterLink
                href="https://www.instagram.com/manixh.dev/"
                className="h-5 items-center leading-none"
              >
                <span className="inline-flex h-5 items-center gap-2 leading-none">
                  <Instagram className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Instagram</span>
                  <span className="sr-only sm:hidden">Instagram</span>
                </span>
              </FooterLink>
              <FooterLink
                href="https://www.linkedin.com/company/mxcorpin"
                className="h-5 items-center leading-none"
              >
                <span className="inline-flex h-5 items-center gap-2 leading-none">
                  <Linkedin className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">LinkedIn</span>
                  <span className="sr-only sm:hidden">LinkedIn</span>
                </span>
              </FooterLink>
              <FooterLink
                href="https://github.com/ig-imanish"
                className="h-5 items-center leading-none"
              >
                <span className="inline-flex h-5 items-center gap-2 leading-none">
                  <Github className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">GitHub</span>
                  <span className="sr-only sm:hidden">GitHub</span>
                </span>
              </FooterLink>
            </div>
            <span
              className="inline-flex h-5 items-center text-xs leading-none tracking-wide"
              style={{
                fontFamily: 'var(--font-inter), "Inter Fallback", system-ui, sans-serif',
                fontWeight: 500,
                color: "lab(55 0 0)",
                fontSize: "12px",
                lineHeight: "16px",
              }}
            >
              © 2026 Ossium. All rights reserved.
            </span>
          </div>
        </DashedFrame>
      </Container>
    </footer>
  );
}
