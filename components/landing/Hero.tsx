"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/brand-icons";
import Container, { SECTION_Y_BOTTOM } from "@/components/ui/Container";
import DashedFrame, { DashedEdge } from "@/components/landing/DashedFrame";
import { OSS_REPO_URL } from "@/lib/constants";
import { sponsors } from "@/lib/data/sponsors";

/**
 * Hero hierarchy (5 blocks) + visual below
 * 1. Badge
 * 2. Heading
 * 3. Subtext (single line)
 * 4. CTAs
 * 5. Social proof (avatars + one sentence)
 * Then: product shot + sponsors
 *
 * Vertical rhythm (mobile → sm → md → lg)
 * pt:     5 / 5 / 7 / 8 rem
 * blocks: mb-4 → 5 → 6 → 8 between primary steps
 */

export default function Hero() {
  return (
    <section
      className={`relative w-full bg-[#0E0F10] text-[#E5E5E5] overflow-hidden ${SECTION_Y_BOTTOM}`}
    >
      <div className="absolute inset-x-0 bottom-0 h-16 sm:h-24 md:h-32 bg-gradient-to-t from-[#0E0F10] via-[#0E0F10]/80 to-transparent z-[1] pointer-events-none" />

      <Container className="relative flex flex-col items-center pt-20 md:pt-28 lg:pt-32">
        {/* 1. Badge — open source */}
        <div className="relative z-10 mb-5 sm:mb-6 md:mb-7 animate-fadeIn">
          <a
            href={OSS_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex h-6 sm:h-7 items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-md border border-[#3a3a3a] bg-[#0e0f10] px-2.5 sm:px-3 text-[11px] sm:text-[13px] text-neutral-400 transition-colors duration-200 hover:border-[#4a4a4a] hover:text-neutral-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
          >
            <Github
              className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-neutral-300"
              aria-hidden
            />
            <span className="tracking-wide sm:hidden">Open source</span>
            <span className="hidden tracking-wide sm:inline">Ossium is open source</span>
            <span aria-hidden className="h-3 w-px sm:h-3.5 bg-[#3a3a3a]" />
            <span className="font-medium text-[#E5E5E5] transition-colors group-hover:text-white sm:hidden">
              Star
            </span>
            <span className="hidden font-medium text-[#E5E5E5] transition-colors group-hover:text-white sm:inline">
              Give a star
            </span>
            <ArrowUpRight
              className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-neutral-500 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-neutral-300"
              aria-hidden
            />
          </a>
        </div>

        {/* 2. Heading */}
        <div className="relative z-10 text-center max-w-4xl mx-auto mb-3 sm:mb-4 md:mb-5 lg:mb-6 animate-fadeIn animation-delay-100 px-1">
          <h1
            className="text-balance text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl tracking-tight"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 500,
              color: "lab(91.068 0 0)",
              lineHeight: 1,
              textWrap: "balance",
            }}
          >
            The ultimate hub for{" "}
            <span className="text-[#09AE5B]">open-source</span> contributors.
          </h1>
        </div>

        {/* 3. Subtext — single line */}
        <div className="relative z-10 mx-auto mb-5 sm:mb-6 md:mb-8 lg:mb-10 max-w-2xl md:max-w-4xl text-center animate-fadeIn animation-delay-200 px-1">
          <p
            className="text-balance text-sm sm:text-base md:text-lg leading-relaxed"
            style={{
              fontFamily: "var(--font-inter), system-ui, sans-serif",
              fontWeight: 400,
              color: "lab(72.74 0 0)",
              lineHeight: "28px",
              textWrap: "balance",
            }}
          >
            Discover open-source projects, issues, and bounties from across the
            ecosystem.
          </p>
        </div>

        {/* 4. CTAs — slightly smaller on mobile */}
        <div className="relative z-10 flex flex-row flex-wrap items-center justify-center gap-2 sm:gap-3 md:gap-4 mb-5 sm:mb-6 md:mb-8 animate-fadeIn animation-delay-300">
          <Link
            href="/home"
            className="inline-flex w-fit max-w-full items-center gap-2 sm:gap-2.5 rounded-full bg-[#E5E5E5] pl-4 sm:pl-5 pr-1 sm:pr-1.5 py-1 sm:py-1.5 text-xs sm:text-sm font-semibold text-black shadow-sm transition-colors duration-200 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
          >
            <span className="pl-0.5">Start Searching</span>
            <span
              aria-hidden
              className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full bg-black text-white"
            >
              <ArrowUpRight
                className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                strokeWidth={2.25}
              />
            </span>
          </Link>
          <Link
            href="/home/bounties"
            className="inline-flex w-fit max-w-full items-center justify-center rounded-full bg-[#242424] px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
          >
            Solve Bounties
          </Link>
        </div>

        {/* 5. Social proof — avatars + copy on one row */}
        <div className="relative z-10 mb-3 sm:mb-4 md:mb-5 animate-fadeIn animation-delay-400 w-full">
          <div className="flex flex-row flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 sm:gap-x-3 px-2">
            <div className="flex -space-x-2 shrink-0 h-6">
              {[1, 2, 3, 4].map((i) => (
                <Image
                  key={i}
                  className="w-6 h-6 rounded-full border-2 border-[#25262C] object-cover"
                  width={24}
                  height={24}
                  src={`https://i.pravatar.cc/100?img=${i + 10}`}
                  alt=""
                  unoptimized
                />
              ))}
            </div>
            <p
              className="text-balance text-xs sm:text-sm text-neutral-400 leading-snug text-center"
              style={{ textWrap: "balance" }}
            >
              Explore open-source projects for free, with no login required for discovery.
            </p>
          </div>
        </div>

        {/* Product preview */}
        <div className="relative z-10 w-full mt-3 sm:mt-4 md:mt-5 lg:mt-6 mb-0 pointer-events-none animate-fadeIn animation-delay-500">
          <DashedFrame className="w-full" contentClassName="p-4">
            <Image
              src="/demo/oss_landingpage_dashboard.png"
              alt="ossium dashboard — discover open source projects, issues and bounties"
              width={1920}
              height={1280}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 1280px"
              className="block h-auto w-full select-none object-contain object-top"
              priority
              unoptimized
              draggable={false}
            />
          </DashedFrame>
        </div>

        {/* Sponsors — same dashed card as Testimonials message columns */}
        <div className="relative z-10 flex w-full flex-col items-center gap-5 sm:gap-6 mt-10 sm:mt-14 md:mt-16 animate-fadeIn animation-delay-500">
          <p className="whitespace-nowrap text-center text-sm font-medium text-neutral-400 px-2">
            Some of the companies that support ossium
          </p>

          <DashedFrame className="w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
              {(() => {
                const list = sponsors.filter((s) => s.logo || s.placeholder);
                // 5 items → last row incomplete on 2-col (sm); pad so left+top edges draw
                const padSm = list.length % 2 === 1;

                const cellEdges = (i: number) => (
                  <>
                    {/* Mobile 1-col: top between stacked rows */}
                    {i > 0 ? (
                      <DashedEdge side="top" className="sm:hidden" />
                    ) : null}
                    {/* sm 2-col: left on odd cells, top from 2nd row */}
                    {i % 2 === 1 ? (
                      <DashedEdge
                        side="left"
                        className="hidden sm:block lg:hidden"
                      />
                    ) : null}
                    {i >= 2 ? (
                      <DashedEdge
                        side="top"
                        className="hidden sm:block lg:hidden"
                      />
                    ) : null}
                    {/* lg 5-col: left between all columns */}
                    {i > 0 ? (
                      <DashedEdge side="left" className="hidden lg:block" />
                    ) : null}
                  </>
                );

                return (
                  <>
                    {list.map((s, i) => {
                      const cellClass =
                        "group relative flex min-h-[3.5rem] sm:min-h-[4.75rem] items-center gap-2.5 sm:gap-3 text-left px-4 sm:px-8 lg:px-6 xl:px-8 py-3 sm:py-6 lg:py-7 bg-transparent transition-opacity hover:opacity-90";

                      const body = (
                        <>
                          {cellEdges(i)}

                          <span
                            className={[
                              "flex size-9 sm:size-10 shrink-0 items-center justify-center overflow-hidden rounded-full",
                              "bg-transparent",
                              s.placeholder ? "opacity-60" : "opacity-90",
                            ].join(" ")}
                          >
                            {s.placeholder ? (
                              <span className="text-[12px] font-medium text-neutral-500">
                                +
                              </span>
                            ) : (
                              <Image
                                src={s.logo!}
                                alt=""
                                width={28}
                                height={28}
                                className="size-5 sm:size-6 object-contain"
                                unoptimized={
                                  s.logo!.startsWith("http") ||
                                  s.logo!.endsWith(".svg")
                                }
                              />
                            )}
                          </span>

                          <div className="min-w-0 flex flex-col justify-center gap-0.5">
                            <span
                              className={[
                                "text-base sm:text-[17px] font-semibold leading-snug truncate",
                                s.placeholder
                                  ? "text-neutral-400"
                                  : "text-white",
                              ].join(" ")}
                            >
                              {s.name}
                            </span>
                            {s.description ? (
                              <span className="text-[12px] sm:text-[13px] font-normal text-neutral-500 truncate">
                                {s.description}
                              </span>
                            ) : null}
                          </div>
                        </>
                      );

                      if (s.placeholder) {
                        return (
                          <Link key={s.name} href={s.url} className={cellClass}>
                            {body}
                          </Link>
                        );
                      }

                      return (
                        <a
                          key={s.name}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cellClass}
                        >
                          {body}
                        </a>
                      );
                    })}

                    {/* Empty cell for incomplete last row on sm 2-col (draws left + top dashes) */}
                    {padSm ? (
                      <div
                        className="relative hidden min-h-[4.75rem] sm:block lg:hidden px-6 py-6"
                        aria-hidden
                      >
                        <DashedEdge side="left" />
                        <DashedEdge side="top" />
                      </div>
                    ) : null}
                  </>
                );
              })()}
            </div>
          </DashedFrame>
        </div>
      </Container>
    </section>
  );
}
