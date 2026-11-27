// src/app/components/SidebarContext.tsx
"use client";

import React, { createContext, useContext, useCallback, useSyncExternalStore } from "react";

interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  toggleCollapse: () => void;
}

export const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
  setIsCollapsed: () => {},
  toggleCollapse: () => {},
});

export const useSidebar = () => useContext(SidebarContext);

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidebar-toggle", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidebar-toggle", callback);
  };
}

function getSnapshot(): boolean {
  try {
    return localStorage.getItem("mz_sidebar_collapsed") === "true";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const isCollapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleCollapse = useCallback(() => {
    try {
      const current = localStorage.getItem("mz_sidebar_collapsed") === "true";
      localStorage.setItem("mz_sidebar_collapsed", String(!current));
      window.dispatchEvent(new Event("sidebar-toggle"));
    } catch {}
  }, []);

  const setIsCollapsed = useCallback((collapsed: boolean | ((prev: boolean) => boolean)) => {
    try {
      const current = localStorage.getItem("mz_sidebar_collapsed") === "true";
      const next = typeof collapsed === "function" ? collapsed(current) : collapsed;
      localStorage.setItem("mz_sidebar_collapsed", String(next));
      window.dispatchEvent(new Event("sidebar-toggle"));
    } catch {}
  }, []);

  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed, toggleCollapse }}>
      {children}
    </SidebarContext.Provider>
  );
}
