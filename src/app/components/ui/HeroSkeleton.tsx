"use client";

import React from "react";
import { Skeleton } from "@heroui/react";

export interface HeroSkeletonProps {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

export function HeroSkeleton({ className = "", rounded = "xl" }: HeroSkeletonProps) {
  const roundedClass = {
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    full: "rounded-full",
  }[rounded];

  return (
    <Skeleton
      className={`bg-white/[0.04] border border-white/[0.04] relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/[0.06] before:to-transparent ${roundedClass} ${className}`}
    />
  );
}

export function HeroTableSkeleton({
  title = "Loading Records",
  subtitle = "Please wait while the system synchronizes data...",
  rowCount = 6,
  columnCount = 5,
}: {
  title?: string;
  subtitle?: string;
  rowCount?: number;
  columnCount?: number;
}) {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6 animate-pulse">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <HeroSkeleton className="h-8 w-48 mb-2" rounded="xl" />
          <HeroSkeleton className="h-4 w-72" rounded="md" />
        </div>
        <div className="flex items-center gap-3">
          <HeroSkeleton className="h-10 w-28" rounded="xl" />
          <HeroSkeleton className="h-10 w-36" rounded="xl" />
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
        <HeroSkeleton className="h-10 w-full sm:w-72" rounded="xl" />
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <HeroSkeleton className="h-10 w-32" rounded="xl" />
          <HeroSkeleton className="h-10 w-28" rounded="xl" />
        </div>
      </div>

      {/* Table Container */}
      <div className="border border-white/10 rounded-2xl overflow-hidden bg-[#111111]/80 backdrop-blur-md shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-6 py-4"><HeroSkeleton className="h-4 w-28" rounded="md" /></th>
                <th className="px-6 py-4"><HeroSkeleton className="h-4 w-24" rounded="md" /></th>
                <th className="px-6 py-4 text-center"><HeroSkeleton className="h-4 w-20 mx-auto" rounded="md" /></th>
                <th className="px-6 py-4"><HeroSkeleton className="h-4 w-24" rounded="md" /></th>
                <th className="px-6 py-4 text-right"><HeroSkeleton className="h-4 w-16 ml-auto" rounded="md" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {Array.from({ length: rowCount }).map((_, index) => (
                <tr key={index} className="hover:bg-white/[0.01] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <HeroSkeleton className="w-10 h-10 shrink-0" rounded="xl" />
                      <div className="space-y-1.5 flex-1">
                        <HeroSkeleton className="h-4 w-36" rounded="md" />
                        <HeroSkeleton className="h-3 w-24" rounded="sm" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <HeroSkeleton className="h-4 w-28" rounded="md" />
                  </td>
                  <td className="px-6 py-4 text-center">
                    <HeroSkeleton className="h-6 w-20 mx-auto" rounded="full" />
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <HeroSkeleton className="h-2 w-28" rounded="full" />
                      <HeroSkeleton className="h-3 w-12" rounded="sm" />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <HeroSkeleton className="w-8 h-8" rounded="lg" />
                      <HeroSkeleton className="w-8 h-8" rounded="lg" />
                      <HeroSkeleton className="w-8 h-8" rounded="lg" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function HeroCardGridSkeleton({
  cardCount = 6,
}: {
  cardCount?: number;
}) {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8 animate-pulse">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <HeroSkeleton className="h-8 w-56 mb-2" rounded="xl" />
          <HeroSkeleton className="h-4 w-80" rounded="md" />
        </div>
        <div className="flex items-center gap-3">
          <HeroSkeleton className="h-10 w-32" rounded="xl" />
          <HeroSkeleton className="h-10 w-40" rounded="xl" />
        </div>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: cardCount }).map((_, index) => (
          <div
            key={index}
            className="bg-[#121212] border border-white/10 rounded-2xl p-6 shadow-xl space-y-5 relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <HeroSkeleton className="w-10 h-10" rounded="xl" />
              <HeroSkeleton className="h-6 w-20" rounded="full" />
            </div>

            <div className="space-y-2">
              <HeroSkeleton className="h-5 w-44" rounded="md" />
              <HeroSkeleton className="h-3.5 w-full" rounded="sm" />
              <HeroSkeleton className="h-3.5 w-3/4" rounded="sm" />
            </div>

            <div className="pt-4 border-t border-white/5 flex items-center justify-between">
              <HeroSkeleton className="h-4 w-24" rounded="md" />
              <div className="flex items-center gap-2">
                <HeroSkeleton className="w-8 h-8" rounded="lg" />
                <HeroSkeleton className="w-8 h-8" rounded="lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HeroSkeleton;
