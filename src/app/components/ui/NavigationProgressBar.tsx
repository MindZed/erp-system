"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface NavigationLoadingContextType {
  isLoading: boolean;
  startLoading: (label?: string) => void;
  stopLoading: () => void;
}

const NavigationLoadingContext = createContext<NavigationLoadingContextType>({
  isLoading: false,
  startLoading: () => {},
  stopLoading: () => {},
});

export const useNavigationLoading = () => useContext(NavigationLoadingContext);

function RouteChangeListener({ onComplete }: { onComplete: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    onComplete();
  }, [pathname, searchParams, onComplete]);

  return null;
}

export function NavigationProgressBarProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(false);
  const [targetLabel, setTargetLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const safetyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const stopLoading = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);

    setProgress(100);
    setIsLoading(false);

    setTimeout(() => {
      setVisible(false);
      setProgress(0);
      setTargetLabel(null);
    }, 300);
  }, []);

  const startLoading = useCallback((label?: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);

    setTargetLabel(label || null);
    setIsLoading(true);
    setVisible(true);
    setProgress(20);

    // Increment progress in realistic steps
    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 85) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 85;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 150);

    // Safety timeout: auto cancel after 8s in case navigation is aborted
    safetyTimeoutRef.current = setTimeout(() => {
      stopLoading();
    }, 8000);
  }, [stopLoading]);

  // Intercept all internal link clicks
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        target.target === "_blank" ||
        target.hasAttribute("download")
      ) {
        return;
      }

      // Ignore modified clicks (new tab, etc.)
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }

      try {
        const targetUrl = new URL(href, window.location.href);
        if (targetUrl.origin !== window.location.origin) return;

        const currentUrl = new URL(window.location.href);
        if (
          targetUrl.pathname === currentUrl.pathname &&
          targetUrl.search === currentUrl.search
        ) {
          // Same page click, ignore
          return;
        }

        // Determine a clean label from the link text or icon
        let label: string | undefined = target.getAttribute("data-loading-label") || target.innerText?.trim() || undefined;
        if (!label || label.length > 30) {
          label = targetUrl.pathname
            .split("/")
            .filter(Boolean)
            .pop()
            ?.replace(/[-_]/g, " ")
            ?.toUpperCase() || undefined;
        }

        startLoading(label);
      } catch (err) {
        // Fallback
      }
    };

    const handlePopState = () => {
      startLoading("Previous View");
    };

    document.addEventListener("click", handleDocumentClick, { capture: true });
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleDocumentClick, { capture: true });
      window.removeEventListener("popstate", handlePopState);
    };
  }, [startLoading]);

  return (
    <NavigationLoadingContext.Provider value={{ isLoading, startLoading, stopLoading }}>
      <Suspense fallback={null}>
        <RouteChangeListener onComplete={stopLoading} />
      </Suspense>

      {/* Top glowing progress bar */}
      {visible && (
        <div className="fixed top-0 left-0 right-0 z-[999999] pointer-events-none h-[3px] bg-black/40">
          <div
            className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-400 shadow-[0_0_15px_rgba(239,68,68,0.9)] transition-all ease-out"
            style={{
              width: `${progress}%`,
              opacity: progress === 100 ? 0 : 1,
              transition:
                progress === 100
                  ? "width 150ms ease-out, opacity 300ms ease-out 100ms"
                  : "width 250ms ease-out",
            }}
          />
        </div>
      )}

      {/* Center floating luxury loading pill */}
      {isLoading && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[999998] pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="bg-[#121212]/95 border border-red-500/30 px-5 py-2.5 rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.9)] backdrop-blur-2xl flex items-center gap-3 text-white">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-white/90">
              {targetLabel ? `Loading ${targetLabel}...` : "Loading..."}
            </span>
            <span className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin ml-1" />
          </div>
        </div>
      )}

      {children}
    </NavigationLoadingContext.Provider>
  );
}
