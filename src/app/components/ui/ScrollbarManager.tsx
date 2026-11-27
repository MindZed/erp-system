"use client";

import { useEffect, useRef } from "react";

/**
 * Tracks active scroll events across window and nested overflow containers
 * without redundant DOM writes while already scrolling.
 */
export default function ScrollbarManager() {
  const isScrollingRef = useRef(false);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const root = document.documentElement;

    const handleScroll = () => {
      if (!isScrollingRef.current) {
        isScrollingRef.current = true;
        root.classList.add("is-scrolling");
      }
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        isScrollingRef.current = false;
        root.classList.remove("is-scrolling");
      }, 900);
    };

    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
      if (hideTimer) clearTimeout(hideTimer);
      isScrollingRef.current = false;
      root.classList.remove("is-scrolling");
    };
  }, []);

  return null;
}
