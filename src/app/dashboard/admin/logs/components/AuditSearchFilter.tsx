// src/app/dashboard/admin/logs/components/AuditSearchFilter.tsx

"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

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
  
  // Local state for the text input to keep typing snappy
  const [text, setText] = useState(currentSearch);

  // Sync local text state if the URL search param changes externally
  useEffect(() => {
    setText(currentSearch);
  }, [currentSearch]);

  const handleFilter = (actionValue: string, searchValue: string) => {
    const params = new URLSearchParams();
    
    // Always preserve the current category (Tabs)
    params.set("type", currentCategory);
    
    // Set Action Type (Create/Update/Delete)
    if (actionValue !== "ALL") {
      params.set("action", actionValue);
    } else {
      params.delete("action");
    }

    // Set Search Query
    if (searchValue.trim()) {
      params.set("query", searchValue.trim());
    } else {
      params.delete("query");
    }

    router.push(`/dashboard/admin/logs?${params.toString()}`);
  };

  const isFiltered = currentAction !== "ALL" || currentSearch !== "";

  return (
    <div className="flex flex-col md:flex-row gap-4 items-center bg-zGrey-1 p-4 rounded-xl border border-zGrey-2 shadow-sm">
      {/* 1. SEARCH INPUT */}
      <div className="relative flex-1 w-full flex gap-2">
        <input
          type="text"
          placeholder="Search details or initiator name..."
          className="w-full bg-zBlack border border-zGrey-2 rounded-lg px-4 py-2 text-sm text-white placeholder:text-gray-600 focus:border-primaryRed outline-none transition"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleFilter(currentAction, text);
          }}
        />
        <button
          onClick={() => handleFilter(currentAction, text)}
          className="bg-zGrey-2 px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-primaryRed hover:text-white transition-all shadow-md"
        >
          Search
        </button>
      </div>

      {/* 2. ACTION TYPE DROPDOWN */}
      <div className="w-full md:w-56">
        <select
          className="w-full bg-zBlack border border-zGrey-2 rounded-lg px-4 py-2 text-sm text-gray-300 outline-none focus:border-primaryRed transition cursor-pointer font-medium"
          value={currentAction}
          onChange={(e) => handleFilter(e.target.value, text)}
        >
          <option value="ALL">All Actions Types</option>
          <option value="CREATE">➕ Created</option>
          <option value="UPDATE">📝 Updated / Edited</option>
          <option value="DELETE">🗑️ Deleted</option>
          <option value="ARCHIVE">📦 Archived</option>
          <option value="RESTORE">🔄 Restored</option>
        </select>
      </div>

      {/* 3. RESET BUTTON */}
      {isFiltered && (
        <button
          onClick={() => {
            setText("");
            router.push(`/dashboard/admin/logs?type=${currentCategory}`);
          }}
          className="text-[10px] uppercase font-black tracking-tighter text-gray-500 hover:text-primaryRed transition-colors whitespace-nowrap px-2"
        >
          ✕ Clear Filters
        </button>
      )}
    </div>
  );
}