/**
 * Defer non-critical third-party work until the browser is idle (or after a
 * timeout). Keeps chat widgets off the critical path for LCP / TBT.
 *
 * Returns a cancel function. Safe to call cancel multiple times.
 * If cancelled before `fn` runs, `fn` will never execute.
 */
export function deferThirdParty(fn: () => void, timeoutMs = 3500): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let cancelled = false;
  let idleId: number | undefined;
  let timerId: ReturnType<typeof setTimeout> | undefined;
  let loadListenerAttached = false;

  const run = () => {
    if (cancelled) return;
    // Mark done so cancel is a no-op after run
    cancelled = true;
    fn();
  };

  const schedule = () => {
    if (cancelled) return;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(run, { timeout: timeoutMs });
    } else {
      timerId = setTimeout(run, Math.min(timeoutMs, 2000));
    }
  };

  // Wait for load so we don't compete with LCP resources
  if (document.readyState === "complete") {
    schedule();
  } else {
    loadListenerAttached = true;
    window.addEventListener("load", schedule, { once: true });
  }

  return () => {
    if (cancelled) return;
    cancelled = true;
    if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleId);
    }
    if (timerId !== undefined) clearTimeout(timerId);
    if (loadListenerAttached) {
      window.removeEventListener("load", schedule);
    }
  };
}
