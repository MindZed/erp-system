// src/app/dashboard/admin/security/components/SecuritySearchFilter.tsx

"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useTransition } from "react";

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
      <select
        value={currentAction}
        onChange={(e) => handleActionChange(e.target.value)}
        className="w-full md:w-auto bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none cursor-pointer hover:border-white/30 transition-all appearance-none pr-10 font-black uppercase tracking-[0.15em] text-[10px] [color-scheme:dark]"
        style={{ 
          backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23999%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E")', 
          backgroundRepeat: 'no-repeat', 
          backgroundPosition: 'right 1.25rem center', 
          backgroundSize: '1.2em' 
        }}
      >
        <option value="ALL" className="bg-black text-white">All Event Types</option>
        <option value="SIGN_IN" className="bg-black text-white">Sign Ins</option>
        <option value="SIGN_OUT" className="bg-black text-white">Sign Outs</option>
        <option value="FAILURE" className="bg-black text-white">Failures/Breaches</option>
        <option value="UNAUTHORIZED_ACCESS" className="bg-black text-white">Unauthorized Access</option>
        <option value="UPDATE" className="bg-black text-white">Password Updates</option>
        <option value="FORGOT_RESET" className="bg-black text-white">Password Resets</option>
      </select>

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