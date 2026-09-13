"use client";

import React from "react";
import { useNavigationLoading } from "@/app/components/ui/NavigationProgressBar";

export default function DashboardContentWrapper({ children }: { children: React.ReactNode }) {
  const { isLoading } = useNavigationLoading();

  return (
    <div
      className={`min-h-full transition-opacity duration-150 ${
        isLoading ? "opacity-75" : "opacity-100"
      }`}
    >
      {children}
    </div>
  );
}
