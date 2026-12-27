"use client";

import Container from "@/components/ui/Container";
import Image from "next/image";
import Button from "../ui/Button";
import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";

/**
 * Tab labels (edit here to rename):
 * Dashboard · Landing · Leaderboard · Organizations · Pull Requests · Settings · Top OSS · GSoC
 */
const screenshots = [
  {
    id: "landing",
    label: "Landing",
    src: "/demo/oss_landingpage.webp",
    alt: "ossium Landing page overview",
  },
  {
    id: "top-oss",
    label: "Top OSS",
    src: "/demo/oss_toposspage.webp",
    alt: "ossium Top OSS discovery",
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    src: "/demo/oss_leaderboard.webp",
    alt: "ossium Contributors leaderboard",
  },
  {
    id: "organizations",
    label: "Organizations",
    src: "/demo/oss_orgpage.webp",
    alt: "ossium Organizations browser",
  },
  {
    id: "settings",
    label: "Settings",
    src: "/demo/oss_settingpage.webp",
    alt: "ossium Settings page",
  },
  {
    id: "gsoc",
    label: "GSoC",
    src: "/demo/oss_gsocpage.webp",
    alt: "ossium GSoC organizations explorer",
  },
] as const;

// ~16:10 product shots — fixed box prevents height jump between tabs
const FRAME_ASPECT = "aspect-[16/10]";

export default function Demo() {
  const [activeTab, setActiveTab] = useState(0);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectTab = useCallback((index: number) => {
    setActiveTab(index);
  }, []);

  const onTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const last = screenshots.length - 1;
      let next: number | null = null;

      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
          next = index === last ? 0 : index + 1;
          break;
        case "ArrowLeft":
        case "ArrowUp":
          next = index === 0 ? last : index - 1;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = last;
          break;
        default:
          return;
      }

      e.preventDefault();
      setActiveTab(next);
      tabRefs.current[next]?.focus();
    },
    []
  );

  const active = screenshots[activeTab];
  const tablistId = `${baseId}-tablist`;
  const panelId = `${baseId}-panel`;

  return (
    <main id="demo" className="relative w-full bg-[#0E0F10] text-[#E5E5E5]">
      <section className="relative w-full py-20" aria-labelledby={`${baseId}-heading`}>
        <Container className="flex flex-col items-center gap-6 sm:gap-8">
          <header className="flex flex-col items-center gap-3 text-center">
            <h2
              id={`${baseId}-heading`}
              className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-medium leading-tight text-[#E5E5E5]/90"
            >
              See It In Action
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base font-medium max-w-lg">
              Explore real screens from ossium — pick a view to preview
            </p>
          </header>

          {/* Tab list — wraps on small screens; readable label size */}
          <div
            id={tablistId}
            role="tablist"
            aria-label="Product screens"
            className="flex w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2"
          >
            {screenshots.map((shot, index) => {
              const selected = index === activeTab;
              const tabId = `${baseId}-tab-${shot.id}`;
              return (
                <button
                  key={shot.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(index)}
                  onKeyDown={(e) => onTabKeyDown(e, index)}
                  className={[
                    "rounded-md px-3 py-1.5 sm:px-3.5 sm:py-2 text-[13px] sm:text-sm font-medium",
                    "transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#09AE5B]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]",
                    selected
                      ? "bg-[#09AE5B] text-white shadow-sm shadow-[#09AE5B]/20"
                      : "bg-white/[0.04] text-neutral-400 border border-white/[0.08] hover:bg-white/[0.07] hover:text-neutral-200",
                  ].join(" ")}
                >
                  {shot.label}
                </button>
              );
            })}
          </div>

          {/* Screenshot panel — reserved aspect ratio, stacked images for instant swaps */}
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${active.id}`}
            className="w-full"
          >
            <div
              className={[
                "relative w-full overflow-hidden rounded-xl",
                FRAME_ASPECT,
                "border border-white/[0.08] bg-[#0a0b0c]",
              ].join(" ")}
              style={{
                boxShadow:
                  "0 24px 48px -12px rgba(0,0,0,0.55), 0 12px 24px -8px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.35)",
              }}
            >
              {screenshots.map((shot, index) => {
                const isActive = index === activeTab;
                return (
                  <div
                    key={shot.id}
                    className={[
                      "absolute inset-0 transition-all duration-300 ease-out",
                      isActive
                        ? "opacity-100 scale-100 z-[1]"
                        : "opacity-0 scale-[0.985] z-0 pointer-events-none",
                    ].join(" ")}
                    aria-hidden={!isActive}
                  >
                    <Image
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      quality={75}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 1280px"
                      className="object-contain object-top select-none"
                      // First is LCP-ish for the section; rest load eagerly so tab swaps feel instant
                      priority={index === 0}
                      loading="eager"
                      draggable={false}
                    />
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-center text-xs sm:text-sm text-neutral-500">
              {active.label}
            </p>
          </div>

          <Button href="https://x.com/ossium_inc">Follow on twitter</Button>
        </Container>
      </section>
    </main>
  );
}
