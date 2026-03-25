// src/app/loading.tsx

import { MindzedSvg } from "@/app/components/Svgs/svgs";

export default function GlobalLoading() {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-zBlack">
      <div className="relative flex flex-col items-center justify-center">
        {/* Subtle glowing aura behind the logo */}
        <div className="absolute w-32 h-32 bg-primaryRed/20 blur-3xl rounded-full animate-pulse"></div>
        
        {/* The Animated Logo */}
        <div className="relative animate-pulse flex items-center justify-center">
          <MindzedSvg className="w-24 h-24 drop-shadow-2xl" />
        </div>
        
        {/* Sleek Loading Text */}
        <div className="mt-8 flex flex-col items-center gap-2">
          <h2 className="text-[11px] font-black tracking-[0.4em] text-gray-400 uppercase animate-pulse">
            MindZed System
          </h2>
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
            <span className="w-1.5 h-1.5 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
            <span className="w-1.5 h-1.5 bg-primaryRed rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
          </div>
        </div>
      </div>
    </div>
  );
}