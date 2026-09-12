// src/app/dashboard/admin/security/components/SecuritySearchFilter.tsx

"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useTransition } from "react";
import HeroSelect from "@/app/components/ui/HeroSelect";

interface SecurityToolbarProps {
  currentAction: string;
  currentSearch: string;
}

export default function SecurityToolbar({ currentAction, currentSearch }: SecurityToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState(currentSearch);

  // Sync local state if URL changes externally
  useEffect(() => {
    setSearchTerm(currentSearch);
  }, [currentSearch]);

  // Instant Search Logic (Debounced)
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm === currentSearch) return; // Prevent redundant pushes

      const params = new URLSearchParams(searchParams);
      if (searchTerm) params.set("query", searchTerm);
      else params.delete("query");

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, pathname, router, currentSearch, searchParams]);

  const handleActionChange = (value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value === "ALL") params.delete("action");
    else params.set("action", value);
    
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  // ✅ CLEAR FILTERS LOGIC
  const handleClearFilters = () => {
    setSearchTerm("");
    startTransition(() => {
      router.push(pathname); // Reset to base URL (removes all query params)
    });
  };

  const hasActiveFilters = searchTerm || currentAction !== "ALL" || searchParams.get("type");

  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6 items-center bg-[#131313]/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5 shadow-2xl transition-all hover:border-white/10">
      {/* Search Input */}
      <div className="relative flex-1 w-full">
        <svg 
          className={`absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 transition-colors ${isPending ? 'text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'text-white/40'}`} 
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Start typing to filter logs..."
          className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-sm text-white focus:border-red-500 focus:bg-white/5 outline-none transition-all placeholder:text-white/20 shadow-inner [color-scheme:dark]"
        />
      </div>

      {/* Action Type Dropdown */}
      <div className="w-full md:w-64">
        <HeroSelect
          value={currentAction}
          onChange={(val: any) => handleActionChange(typeof val === "string" ? val : val?.target?.value)}
          options={[
            { value: "ALL", label: "All Event Types" },
            { value: "SIGN_IN", label: "Sign Ins" },
            { value: "SIGN_OUT", label: "Sign Outs" },
            { value: "FAILURE", label: "Failures/Breaches" },
            { value: "UNAUTHORIZED_ACCESS", label: "Unauthorized Access" },
            { value: "UPDATE", label: "Password Updates" },
            { value: "FORGOT_RESET", label: "Password Resets" },
          ]}
        />
      </div>

      {/* ✅ REPLACED: Clear Filters Button */}
      {hasActiveFilters && (
        <button 
          onClick={handleClearFilters}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-black/40 hover:bg-white hover:text-black text-white/70 rounded-2xl transition-all text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 hover:border-white shadow-lg"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Clear Filters
        </button>
      )}
    </div>
  );
}