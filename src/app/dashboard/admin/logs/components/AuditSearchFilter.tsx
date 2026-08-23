// src/app/dashboard/admin/logs/components/AuditSearchFilter.tsx

"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useTransition } from "react";

interface AuditSearchFilterProps {
  currentAction: string;
  currentSearch: string;
  currentCategory: string;
}

export default function AuditSearchFilter({
  currentAction,
  currentSearch,
  currentCategory,
}: AuditSearchFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  
  // Local state for the text input
  const [text, setText] = useState(currentSearch);

  // ✅ DEBOUNCE LOGIC: Syncs URL 300ms after user stops typing
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      // Prevent redundant navigation if text hasn't changed from URL
      if (text === currentSearch) return;

      const params = new URLSearchParams(searchParams.toString());
      
      // Update Search Query
      if (text.trim()) {
        params.set("query", text.trim());
      } else {
        params.delete("query");
      }

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [text, pathname, router, currentSearch, searchParams]);

  // Handle Dropdown Change
  const handleActionChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value !== "ALL") {
      params.set("action", value);
    } else {
      params.delete("action");
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  // ✅ CLEAR FILTERS LOGIC
  const handleClear = () => {
    setText("");
    startTransition(() => {
      // Reset back to current category tab with no query or action params
      router.push(`${pathname}?type=${currentCategory}`);
    });
  };

  const isFiltered = currentAction !== "ALL" || text !== "";

  return (
    <div className="flex flex-col md:flex-row gap-4 items-center bg-[#131313]/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5 shadow-2xl transition-all hover:border-white/10">
      
      {/* 1. INSTANT SEARCH INPUT */}
      <div className="relative flex-1 w-full">
        <div className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors ${isPending ? 'text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'text-white/40'}`}>
          <svg className={`h-5 w-5 ${isPending ? 'animate-pulse' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Start typing to filter audit trail..."
          className="w-full bg-black/40 border border-white/10 rounded-2xl pl-14 pr-4 py-4 text-sm text-white placeholder:text-white/20 focus:border-red-500 focus:bg-white/5 outline-none transition-all shadow-inner [color-scheme:dark]"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {/* 2. ACTION TYPE DROPDOWN */}
      <div className="w-full md:w-56 relative">
        <select
          className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-[10px] text-white/70 outline-none focus:border-red-500 transition-all cursor-pointer font-black uppercase tracking-[0.15em] appearance-none pr-10 hover:border-white/30 [color-scheme:dark]"
          value={currentAction}
          onChange={(e) => handleActionChange(e.target.value)}
        >
          <option value="ALL" className="bg-black text-white">All Action Types</option>
          <option value="CREATE" className="bg-black text-white">➕ Created</option>
          <option value="UPDATE" className="bg-black text-white">📝 Updated</option>
          <option value="DELETE" className="bg-black text-white">🗑️ Deleted</option>
          <option value="ARCHIVE" className="bg-black text-white">📦 Archived</option>
          <option value="RESTORE" className="bg-black text-white">🔄 Restored</option>
        </select>
        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
           <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
        </div>
      </div>

      {/* 3. RESET & SYNC CONTROLS */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => startTransition(() => router.refresh())}
          className="p-4 bg-black/40 border border-white/10 rounded-2xl hover:bg-white/10 hover:border-white/30 transition-all text-white/40 hover:text-white hover:shadow-[0_0_15px_rgba(255,255,255,0.1)]"
          title="Manual Sync"
        >
          <svg className={`h-5 w-5 ${isPending ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        {isFiltered && (
          <button
            onClick={handleClear}
            className="px-6 py-4 bg-black/40 border border-white/10 rounded-2xl hover:bg-white hover:text-black hover:border-white transition-all text-white/70 text-[10px] font-black uppercase tracking-[0.2em] shadow-lg"
          >
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}