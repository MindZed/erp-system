"use client";

import React from "react";
import { useNavigationLoading } from "@/app/components/ui/NavigationProgressBar";

export default function DashboardContentWrapper({ children }: { children: React.ReactNode }) {
  const { isLoading } = useNavigationLoading();

  return (
    <div
      className={`min-h-full transition-all duration-200 ${
        isLoading ? "opacity-30 blur-[0.5px] pointer-events-none" : "opacity-100"
      }`}
    >
      {children}
    </div>
  );
}
