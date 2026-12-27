"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";

function PageTransitionInner({
  children,
  /** When true, always animate (used inside DashboardShell / chat layout) */
  force = false,
}: {
  children: ReactNode;
  force?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [animClass, setAnimClass] = useState("ossium-page-enter");

  // Nested shells handle /home — root should not double-animate those
  const skip =
    !force &&
    (pathname.startsWith("/home") ||
      pathname.startsWith("/u/"));
  // force=true → always animate this subtree (DashboardShell / chat layout)

  useEffect(() => {
    if (skip) {
      setAnimClass("");
      return;
    }
    // Restart enter animation without remounting nested layouts / providers
    setAnimClass("");
    let outerId = 0;
    let innerId = 0;
    let cancelled = false;
    outerId = requestAnimationFrame(() => {
      innerId = requestAnimationFrame(() => {
        if (!cancelled) setAnimClass("ossium-page-enter");
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
    };
  }, [routeKey, skip]);

  if (skip) {
    return <>{children}</>;
  }

  return (
    <div
      className={animClass || undefined}
      style={{ minHeight: "100%" }}
      // Clear after enter so will-change does not linger on the route shell
      onAnimationEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (animClass === "ossium-page-enter") setAnimClass("");
      }}
    >
      {children}
    </div>
  );
}

/**
 * Soft opacity fade when the route changes.
 * Opacity-only (no transform) so position:fixed descendants stay viewport-fixed.
 * Does not remount children (preserves sidebar, session UI, etc.).
 */
export default function PageTransition({
  children,
  force = false,
}: {
  children: ReactNode;
  /** Force animation even under /home  (for nested shells) */
  force?: boolean;
}) {
  return (
    <Suspense fallback={<>{children}</>}>
      <PageTransitionInner force={force}>{children}</PageTransitionInner>
    </Suspense>
  );
}
