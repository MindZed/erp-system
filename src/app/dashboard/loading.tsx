// src/app/dashboard/loading.tsx
"use client";

import { MindzedSvg } from "@/app/components/Svgs/svgs";

export default function DashboardLoading() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[75vh] bg-transparent">
      <div className="relative flex flex-col items-center justify-center">
        {/* Subtle glowing aura behind the logo */}
        <div className="absolute w-32 h-32 bg-primaryRed/10 blur-3xl rounded-full animate-pulse"></div>
        
        {/* The Animated Logo */}
        <div className="relative animate-pulse flex items-center justify-center">
          <MindzedSvg className="w-20 h-20 drop-shadow-2xl opacity-80" />
        </div>
        
        {/* Sleek Loading Text */}
        <div className="mt-6 flex flex-col items-center gap-2">
          <h2 className="text-[10px] font-black tracking-[0.4em] text-gray-500 uppercase animate-pulse">
            Fetching Data
          </h2>
          <div className="flex gap-1">
            <span className="w-1 h-1 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
            <span className="w-1 h-1 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
            <span className="w-1 h-1 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
          </div>
        </div>
      </div>
    </div>
  );
}