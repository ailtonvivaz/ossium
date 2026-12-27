"use client";

import Container from "@/components/ui/Container";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import { cn } from "@/lib/utils";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Palette,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/* ─── Brand data ─────────────────────────────────────────────────── */

const COLORS = [
  {
    name: "Ossium Dark",
    hex: "#0E0F10",
    rgb: "14, 15, 16",
    className: "bg-[#0E0F10] border border-white/10",
  },
  {
    name: "Ossium Light",
    hex: "#E5E5E5",
    rgb: "229, 229, 229",
    className: "bg-[#E5E5E5]",
  },
  {
    name: "Ossium Green",
    hex: "#09AE5B",
    rgb: "9, 174, 91",
    className: "bg-[#09AE5B]",
  },
  {
    name: "Ossium Green Deep",
    hex: "#006239",
    rgb: "0, 98, 57",
    className: "bg-[#006239]",
  },
  {
    name: "Ossium Surface",
    hex: "#181819",
    rgb: "24, 24, 25",
    className: "bg-[#181819] border border-white/10",
  },
  {
    name: "Ossium Muted",
    hex: "#737373",
    rgb: "115, 115, 115",
    className: "bg-[#737373]",
  },
] as const;

const ISOTYPES = [
  {
    id: "icon-dark",
    label: "On dark",
    src: "/ossium_logo.webp",
    downloadName: "ossium-isotype-dark.webp",
    bg: "bg-[#0E0F10] border border-white/10",
  },
  {
    id: "icon-light",
    label: "On light",
    src: "/ossium_logo_trans.png",
    downloadName: "ossium-isotype.png",
    bg: "bg-[#E5E5E5]",
  },
] as const;

const WORDMARKS = [
  {
    id: "wordmark-dark",
    label: "On dark",
    src: "/logo/ossium_fullname_logo.webp",
    downloadName: "ossium-wordmark-dark.webp",
    bg: "bg-[#0E0F10] border border-white/10",
  },
  {
    id: "wordmark-light",
    label: "On light",
    src: "/logo/ossium_fullname_logo_light.webp",
    downloadName: "ossium-wordmark-light.webp",
    bg: "bg-[#E5E5E5]",
  },
] as const;

const SCREENSHOTS = [
  {
    src: "/demo/oss_landingpage.webp",
    alt: "Ossium landing page",
    title: "Landing",
  },
  {
    src: "/demo/oss_dashboardpage.webp",
    alt: "Ossium dashboard",
    title: "Dashboard",
  },
  {
    src: "/demo/oss_toposspage.webp",
    alt: "Top OSS discovery",
    title: "Top OSS",
  },
  {
    src: "/demo/oss_gsocpage.webp",
    alt: "GSoC organizations",
    title: "GSoC Orgs",
  },
  {
    src: "/demo/oss_prpage.webp",
    alt: "Pull requests view",
    title: "Pull Requests",
  },
  {
    src: "/demo/oss_orgpage.webp",
    alt: "Organization page",
    title: "Organizations",
  },
  {
    src: "/demo/oss_leaderboard.webp",
    alt: "Contributors leaderboard",
    title: "Leaderboard",
  },
  {
    src: "/demo/oss_settingpage.webp",
    alt: "Settings page",
    title: "Settings",
  },
] as const;

const ASSET_DOWNLOADS = [
  { href: "/ossium_logo.webp", label: "Isotype (WebP)" },
  { href: "/ossium_logo_trans.png", label: "Isotype (PNG)" },
  { href: "/ossium_logo_64.png", label: "Isotype 64px" },
  { href: "/logo/ossium_fullname_logo.webp", label: "Wordmark (dark)" },
  { href: "/logo/ossium_fullname_logo_light.webp", label: "Wordmark (light)" },
] as const;

const TOC = [
  { id: "naming", label: "Naming" },
  { id: "isotype", label: "Isotype" },
  { id: "wordmark", label: "Wordmark" },
  { id: "colors", label: "Colors" },
  { id: "screenshots", label: "Screenshots" },
  { id: "usage", label: "Usage" },
] as const;

/* ─── Helpers ────────────────────────────────────────────────────── */

function SectionHeading({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <h2
      id={id}
      className="scroll-mt-28 text-xl sm:text-2xl font-semibold tracking-tight text-[#E5E5E5]"
    >
      <a
        href={`#${id}`}
        className="group inline-flex items-center gap-2 hover:text-white transition-colors"
      >
        {children}
        <span className="opacity-0 group-hover:opacity-40 text-neutral-500 text-lg font-normal transition-opacity">
          #
        </span>
      </a>
    </h2>
  );
}

function DownloadLink({
  href,
  filename,
  className,
  children,
}: {
  href: string;
  filename?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      download={filename}
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium text-neutral-300 hover:text-[#E5E5E5] transition-colors",
        className,
      )}
    >
      <Download className="h-3.5 w-3.5 shrink-0" />
      {children}
    </a>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setCopied(false);
        timeoutRef.current = null;
      }, 1600);
    } catch {
      // ignore
    }
  }, [value]);

  return (
    <button
      type="button"
      onClick={onCopy}
      disabled={copied}
      className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-neutral-300 hover:bg-white/[0.08] hover:text-[#E5E5E5] transition-colors disabled:opacity-80"
      aria-label={`Copy ${value}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-[#09AE5B]" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/* ─── Page ───────────────────────────────────────────────────────── */

export default function BrandClient() {
  const [shotIndex, setShotIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<string>(TOC[0].id);
  const shot = SCREENSHOTS[shotIndex];

  const prevShot = () =>
    setShotIndex((i) => (i - 1 + SCREENSHOTS.length) % SCREENSHOTS.length);
  const nextShot = () => setShotIndex((i) => (i + 1) % SCREENSHOTS.length);

  // Highlight "On this page" item for the section currently in view
  useEffect(() => {
    const ids = TOC.map((t) => t.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el != null);

    if (elements.length === 0) return;

    const visible = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          if (entry.isIntersecting) {
            visible.set(id, entry.intersectionRatio);
          } else {
            visible.delete(id);
          }
        }

        if (visible.size === 0) return;

        // Prefer the topmost section that is still visible
        let bestId = ids[0];
        let bestTop = Number.POSITIVE_INFINITY;
        for (const id of ids) {
          if (!visible.has(id)) continue;
          const el = document.getElementById(id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          // Sections that have passed the offset count less; pick nearest above mid
          if (top <= 160 && top < bestTop) {
            bestTop = top;
            bestId = id;
          }
        }

        // If none have crossed the offset, pick the first still visible
        if (bestTop === Number.POSITIVE_INFINITY) {
          for (const id of ids) {
            if (visible.has(id)) {
              bestId = id;
              break;
            }
          }
        }

        setActiveSection(bestId);
      },
      {
        // Offset for fixed navbar + sticky toc feel
        rootMargin: "-120px 0px -55% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 1],
      },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[#0E0F10] text-[#E5E5E5] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full pt-20 sm:pt-24 pb-16">
        <Container>
          {/* Hero */}
          <header className="max-w-3xl mb-12 sm:mb-16">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#09AE5B] mb-4">
              <Palette className="h-3.5 w-3.5" />
              Brand
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-[#E5E5E5]">
              Ossium Brand Guidelines
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl">
              We&apos;ve created the following guidelines to help you accurately
              and consistently represent our brand — without having to negotiate
              legal agreements for each use.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#isotype"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 h-10 rounded bg-[#E5E5E5] text-[#0E0F10] text-sm font-medium hover:bg-[#d4d4d4] transition-colors"
              >
                <Download className="h-4 w-4" />
                Download brand assets
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center px-4 py-2 h-10 rounded border border-white/10 text-sm font-medium text-neutral-300 hover:text-[#E5E5E5] hover:bg-white/[0.04] transition-colors"
              >
                Brand inquiries
              </Link>
            </div>
          </header>

          {/* TOC + content */}
          <div className="grid grid-cols-1 lg:grid-cols-[200px_minmax(0,1fr)] gap-10 lg:gap-14">
            {/* Sticky TOC */}
            <nav
              className="hidden lg:block"
              aria-label="Brand sections"
            >
              <div className="sticky top-28 space-y-1">
                <p className="px-3 mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  On this page
                </p>
                {TOC.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "block px-3 py-1.5 text-sm rounded transition-colors border-l-2",
                        isActive
                          ? "border-[#E5E5E5] bg-white/[0.06] text-[#E5E5E5] font-medium"
                          : "border-transparent text-neutral-400 hover:text-[#E5E5E5] hover:bg-white/[0.04]",
                      )}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </div>
            </nav>

            <div className="min-w-0 flex flex-col gap-14 sm:gap-16">
              {/* Naming */}
              <section className="space-y-4">
                <SectionHeading id="naming">Naming</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  <strong className="text-[#E5E5E5] font-medium">
                    &ldquo;Ossium&rdquo;
                  </strong>{" "}
                  should always be written as a single word with a capital{" "}
                  <strong className="text-[#E5E5E5]">&ldquo;O&rdquo;</strong>.
                  Do not write it as OSSIUM in all caps in body copy, or as
                  &ldquo;Oss ium&rdquo; / &ldquo;OSSium&rdquo;. When mentioning
                  specific Ossium tools, use their names consistently (e.g. Repo Analyzer).
                </p>
              </section>

              {/* Isotype */}
              <section className="space-y-4">
                <SectionHeading id="isotype">Isotype</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  The Ossium symbol — concentric rings forming an{" "}
                  <strong className="text-[#E5E5E5] font-medium">O</strong> — is
                  a distinctive element of our identity. Use it in original
                  design and proportions. Do not stretch, recolor arbitrarily,
                  or add effects that break the mark.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {ISOTYPES.map((item) => (
                    <div
                      key={item.id}
                      className="rounded border border-white/10 overflow-hidden bg-[#121314]"
                    >
                      <div
                        className={cn(
                          "flex items-center justify-center h-44 sm:h-52",
                          item.bg,
                        )}
                      >
                        <Image
                          src={item.src}
                          alt={`Ossium isotype ${item.label}`}
                          width={96}
                          height={96}
                          className="h-20 w-20 sm:h-24 sm:w-24 object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-white/10">
                        <span className="text-sm text-neutral-400">
                          {item.label}
                        </span>
                        <DownloadLink
                          href={item.src}
                          filename={item.downloadName}
                        >
                          Download
                        </DownloadLink>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Wordmark */}
              <section className="space-y-4">
                <SectionHeading id="wordmark">Wordmark</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  When using the wordmark, keep original design and proportions
                  for consistency and recognition. Prefer the wordmark for most
                  marketing and navigation use unless space is limited — then
                  use the isotype alone.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {WORDMARKS.map((item) => (
                    <div
                      key={item.id}
                      className="rounded border border-white/10 overflow-hidden bg-[#121314]"
                    >
                      <div
                        className={cn(
                          "flex items-center justify-center h-36 sm:h-44 px-6",
                          item.bg,
                        )}
                      >
                        <Image
                          src={item.src}
                          alt={`Ossium wordmark ${item.label}`}
                          width={320}
                          height={80}
                          className="h-10 sm:h-12 w-auto max-w-[min(100%,280px)] object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-white/10">
                        <span className="text-sm text-neutral-400">
                          {item.label}
                        </span>
                        <DownloadLink
                          href={item.src}
                          filename={item.downloadName}
                        >
                          Download
                        </DownloadLink>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121314] p-4 sm:p-5">
                  <p className="text-sm font-medium text-[#E5E5E5] mb-3">
                    Quick asset downloads
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {ASSET_DOWNLOADS.map((a) => (
                      <DownloadLink
                        key={a.href}
                        href={a.href}
                        filename={a.href.split("/").pop()}
                      >
                        {a.label}
                      </DownloadLink>
                    ))}
                  </div>
                </div>
              </section>

              {/* Colors */}
              <section className="space-y-4">
                <SectionHeading id="colors">Colors</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  Ossium&apos;s visual identity is rooted in near-black surfaces
                  with light text and a single green accent. Use these colors
                  consistently across marketing materials for recognition and
                  coherence.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {COLORS.map((c) => (
                    <div
                      key={c.hex}
                      className="rounded border border-white/10 overflow-hidden bg-[#121314]"
                    >
                      <div
                        className={cn("h-28 sm:h-32", c.className)}
                        aria-hidden
                      />
                      <div className="p-4 space-y-2">
                        <p className="text-sm font-semibold text-[#E5E5E5]">
                          {c.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          RGB {c.rgb}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <code className="text-sm font-mono text-neutral-300">
                            {c.hex}
                          </code>
                          <CopyButton value={c.hex} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Screenshots */}
              <section className="space-y-4">
                <SectionHeading id="screenshots">Screenshots</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  High-quality product screenshots for marketing and
                  presentations. Use these when demonstrating Ossium capabilities
                  — do not crop UI chrome in misleading ways or alter the brand
                  mark inside the product.
                </p>

                <div className="rounded border border-white/10 overflow-hidden bg-[#121314]">
                  <div className="relative aspect-[16/10] bg-[#0a0b0c]">
                    <Image
                      key={shot.src}
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      className="object-cover object-top"
                      sizes="(max-width: 1024px) 100vw, 800px"
                      unoptimized
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/10">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#E5E5E5] truncate">
                        {shot.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {shotIndex + 1} / {SCREENSHOTS.length}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DownloadLink
                        href={shot.src}
                        filename={`ossium-${shot.title.toLowerCase().replace(/\s+/g, "-")}.webp`}
                      >
                        Download
                      </DownloadLink>
                      <div className="flex items-center gap-1 ml-1">
                        <button
                          type="button"
                          onClick={prevShot}
                          className="p-2 rounded border border-white/10 text-neutral-400 hover:text-[#E5E5E5] hover:bg-white/[0.04] transition-colors"
                          aria-label="Previous screenshot"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={nextShot}
                          className="p-2 rounded border border-white/10 text-neutral-400 hover:text-[#E5E5E5] hover:bg-white/[0.04] transition-colors"
                          aria-label="Next screenshot"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                  {SCREENSHOTS.map((s, i) => (
                    <button
                      key={s.src}
                      type="button"
                      onClick={() => setShotIndex(i)}
                      className={cn(
                        "relative aspect-video overflow-hidden rounded border transition-colors",
                        i === shotIndex
                          ? "border-white/30 ring-1 ring-white/15"
                          : "border-white/10 hover:border-white/20",
                      )}
                      aria-label={`Show ${s.title}`}
                      aria-current={i === shotIndex ? "true" : undefined}
                    >
                      <Image
                        src={s.src}
                        alt=""
                        fill
                        className="object-cover object-top"
                        sizes="160px"
                        unoptimized
                      />
                    </button>
                  ))}
                </div>
              </section>

              {/* Usage */}
              <section className="space-y-4">
                <SectionHeading id="usage">Usage</SectionHeading>
                <p className="text-neutral-400 leading-relaxed max-w-2xl">
                  A few simple rules so the brand stays clear everywhere it
                  appears.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl">
                  {[
                    "Keep clear space around the logo — roughly the height of the isotype ring on all sides.",
                    "Prefer the wordmark on dark backgrounds; use the isotype when space is tight.",
                    "Do not rotate, stretch, recolor, or add drop shadows to the mark.",
                    "Do not place the logo on busy imagery without a solid or subtle backdrop.",
                    "Pair brand green (#09AE5B / #006239) sparingly as an accent, not full backgrounds for body text.",
                    "For press or partnership use beyond these assets, contact help@ossium.in.",
                  ].map((rule) => (
                    <li
                      key={rule}
                      className="rounded border border-white/10 bg-[#121314] px-4 py-3 text-sm text-neutral-300 leading-relaxed"
                    >
                      {rule}
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-neutral-500 pt-2">
                  Questions about the brand?{" "}
                  <Link
                    href="/contact"
                    className="text-neutral-300 underline underline-offset-2 hover:text-[#E5E5E5]"
                  >
                    Contact us
                  </Link>{" "}
                  or email{" "}
                  <a
                    href="mailto:help@ossium.in"
                    className="text-neutral-300 underline underline-offset-2 hover:text-[#E5E5E5]"
                  >
                    help@ossium.in
                  </a>
                  .
                </p>
              </section>
            </div>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
