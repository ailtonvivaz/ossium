"use client";

import { useEffect } from "react";
import Lenis from "lenis";

const NESTED_SCROLL_SELECTOR =
  ".overflow-y-auto,.overflow-y-scroll,.overflow-auto,.overflow-scroll,[data-lenis-prevent]";

export default function SmoothScrollProvider() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
      autoRaf: true,
      prevent: (node) =>
        node instanceof Element && node.matches(NESTED_SCROLL_SELECTOR),
    });

    return () => {
      lenis.destroy();
    };
  }, []);

  return null;
}
