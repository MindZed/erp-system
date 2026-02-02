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
    <div className="flex flex-col md:flex-row gap-4 items-center bg-zGrey-1 p-4 rounded-xl border border-zGrey-2 shadow-2xl transition-all">
      
      {/* 1. INSTANT SEARCH INPUT */}
      <div className="relative flex-1 w-full">
        <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isPending ? 'text-primaryRed' : 'text-gray-600'}`}>
          <svg className={`h-4 w-4 ${isPending ? 'animate-pulse' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Start typing to filter audit trail..."
          className="w-full bg-zBlack border border-zGrey-2 rounded-lg pl-12 pr-4 py-3 text-sm text-white placeholder:text-gray-600 focus:border-primaryRed outline-none transition shadow-inner"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {/* 2. ACTION TYPE DROPDOWN */}
      <div className="w-full md:w-48 relative">
        <select
          className="w-full bg-zBlack border border-zGrey-2 rounded-lg px-4 py-3 text-[10px] text-gray-300 outline-none focus:border-primaryRed transition cursor-pointer font-black uppercase tracking-[0.15em] appearance-none pr-10"
          value={currentAction}
          onChange={(e) => handleActionChange(e.target.value)}
        >
          <option value="ALL">All Action Types</option>
          <option value="CREATE">➕ Created</option>
          <option value="UPDATE">📝 Updated</option>
          <option value="DELETE">🗑️ Deleted</option>
          <option value="ARCHIVE">📦 Archived</option>
          <option value="RESTORE">🔄 Restored</option>
        </select>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600">
           <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
        </div>
      </div>

      {/* 3. RESET & SYNC CONTROLS */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => startTransition(() => router.refresh())}
          className="p-3 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-zGrey-2 transition-all text-gray-400 hover:text-white"
          title="Manual Sync"
        >
          <svg className={`h-4 w-4 ${isPending ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        {isFiltered && (
          <button
            onClick={handleClear}
            className="bg-zGrey-2 text-white hover:bg-white hover:text-zBlack px-4 py-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shadow-md border border-zGrey-3"
          >
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}