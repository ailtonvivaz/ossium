"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

/** Minimum time the bar stays visible so fast client routes still feel intentional */
const MIN_VISIBLE_MS = 280;
/** Never leave the bar stuck if a route never settles */
const MAX_VISIBLE_MS = 12_000;

/** Custom event for programmatic navigations (router.push on cards, etc.) */
const NAV_START_EVENT = "ossium:nav-start";

/**
 * Start the top navigation progress bar for non-`<Link>` navigations
 * (e.g. card onClick + router.push). Safe to call from anywhere client-side.
 */
export function startNavigationProgress() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NAV_START_EVENT));
}

function isModifiedClick(e: MouseEvent) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

function sameDocumentPath(a: URL, b: URL) {
  return a.pathname === b.pathname && a.search === b.search;
}

function resolveUrl(href: string | URL | null | undefined): URL | null {
  if (href == null || href === "") return null;
  try {
    return new URL(String(href), window.location.origin);
  } catch {
    return null;
  }
}

function isInternalNavLink(anchor: HTMLAnchorElement, currentUrl: URL) {
  if (anchor.hasAttribute("download")) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.getAttribute("rel")?.includes("external")) return false;

  const href = anchor.getAttribute("href");
  if (
    !href ||
    href.startsWith("#") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("javascript:")
  ) {
    return false;
  }

  const url = resolveUrl(href);
  if (!url) return false;
  if (url.origin !== window.location.origin) return false;
  if (sameDocumentPath(url, currentUrl)) return false;

  return true;
}

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  const timersRef = useRef<number[]>([]);
  const activeRef = useRef(false);
  const startedAtRef = useRef(0);
  /** Skip finish triggered by the same tick as start (pathname effect race) */
  const finishGenerationRef = useRef(0);
  const routeKeyRef = useRef(`${pathname}?${searchParams.toString()}`);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const finish = useCallback(() => {
    if (!activeRef.current) return;
    const generation = finishGenerationRef.current;
    clearTimers();

    const elapsed = Date.now() - startedAtRef.current;
    const wait = Math.max(0, MIN_VISIBLE_MS - elapsed);

    const complete = () => {
      // A newer navigation started while we were waiting
      if (finishGenerationRef.current !== generation) return;
      if (!activeRef.current) return;
      setProgress(100);
      const hideId = window.setTimeout(() => {
        if (finishGenerationRef.current !== generation) return;
        setActive(false);
        activeRef.current = false;
        setVisible(false);
        setProgress(0);
        document.documentElement.dataset.navigating = "false";
      }, 200);
      timersRef.current.push(hideId);
    };

    if (wait > 0) {
      const id = window.setTimeout(complete, wait);
      timersRef.current.push(id);
    } else {
      complete();
    }
  }, [clearTimers]);

  const start = useCallback(() => {
    // Restart progress if already running (rapid successive navigations)
    finishGenerationRef.current += 1;
    clearTimers();
    activeRef.current = true;
    startedAtRef.current = Date.now();
    setVisible(true);
    setActive(true);
    setProgress(10);
    document.documentElement.dataset.navigating = "true";

    const steps = [
      { delay: 100, value: 28 },
      { delay: 240, value: 45 },
      { delay: 480, value: 62 },
      { delay: 860, value: 76 },
      { delay: 1400, value: 85 },
      { delay: 2300, value: 91 },
      { delay: 3800, value: 94 },
    ];
    for (const step of steps) {
      const id = window.setTimeout(() => {
        if (!activeRef.current) return;
        setProgress((p) => Math.max(p, step.value));
      }, step.delay);
      timersRef.current.push(id);
    }

    // Hard cap so a stuck route never freezes the bar
    const maxId = window.setTimeout(() => {
      if (activeRef.current) finish();
    }, MAX_VISIBLE_MS);
    timersRef.current.push(maxId);
  }, [clearTimers, finish]);

  // Complete when the App Router URL settles
  useEffect(() => {
    const key = `${pathname}?${searchParams.toString()}`;
    if (key === routeKeyRef.current) {
      // Same route remount / searchParams identity — still finish if bar is open
      if (activeRef.current) finish();
      return;
    }
    routeKeyRef.current = key;
    finish();
  }, [pathname, searchParams, finish]);

  // 1) Anchor / Next.js <Link> clicks (capture phase, before Next handles them)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (isModifiedClick(e) || e.defaultPrevented) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (!isInternalNavLink(anchor, new URL(window.location.href))) return;
      start();
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [start]);

  // 2) Programmatic navigations (router.push / router.replace / card onClick)
  //    Next.js App Router uses history.pushState / replaceState under the hood.
  useEffect(() => {
    const originalPush = history.pushState.bind(history);
    const originalReplace = history.replaceState.bind(history);

    const maybeStartFromHistory = (
      url: string | URL | null | undefined,
    ) => {
      const next = resolveUrl(url);
      if (!next) return;
      if (next.origin !== window.location.origin) return;
      const current = new URL(window.location.href);
      // Compare against location *before* the history method applies
      if (sameDocumentPath(next, current)) return;
      start();
    };

    history.pushState = function pushState(data, unused, url) {
      maybeStartFromHistory(url);
      return originalPush(data, unused, url);
    };

    history.replaceState = function replaceState(data, unused, url) {
      maybeStartFromHistory(url);
      return originalReplace(data, unused, url);
    };

    return () => {
      history.pushState = originalPush;
      history.replaceState = originalReplace;
    };
  }, [start]);

  // 3) Browser back / forward
  useEffect(() => {
    const onPopState = () => start();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [start]);

  // 4) Explicit start from card clicks / router.push helpers
  useEffect(() => {
    const onNavStart = () => start();
    window.addEventListener(NAV_START_EVENT, onNavStart);
    return () => window.removeEventListener(NAV_START_EVENT, onNavStart);
  }, [start]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  if (!visible && !active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999]"
      aria-hidden
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    >
      <div
        className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/25 to-transparent transition-opacity duration-300"
        style={{ opacity: active && progress < 100 ? 1 : 0 }}
      />
      <div
        className="relative h-[2.5px] bg-white transition-[width,opacity] ease-out"
        style={{
          width: `${progress}%`,
          opacity: visible ? 1 : 0,
          transitionDuration: progress === 100 ? "200ms" : "300ms",
          boxShadow:
            "0 0 12px rgba(255,255,255,0.55), 0 0 4px rgba(255,255,255,0.9)",
        }}
      />
      <div
        className="absolute top-0 h-[2.5px] w-28 -translate-x-full bg-gradient-to-r from-transparent via-white to-white"
        style={{
          left: `${progress}%`,
          opacity: active && progress < 100 ? 0.95 : 0,
          transition: "left 300ms ease-out, opacity 150ms ease",
        }}
      />
    </div>
  );
}

/**
 * Instant feedback on client-side navigations (top progress bar).
 * Covers <Link> clicks, router.push/replace, and browser history.
 */
export default function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
