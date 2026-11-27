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

  const [text, setText] = useState(currentSearch);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (text === currentSearch) return;

      const params = new URLSearchParams(searchParams.toString());
      if (text.trim()) {
        params.set("query", text.trim());
      } else {
        params.delete("query");
      }
      params.set("page", "1");

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [text, pathname, router, currentSearch, searchParams]);

  const handleCategoryChange = (category: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("type", category);
    params.set("page", "1");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleActionChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value !== "ALL") {
      params.set("action", value);
    } else {
      params.delete("action");
    }
    params.set("page", "1");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleClear = () => {
    setText("");
    startTransition(() => {
      router.push(`${pathname}?type=${currentCategory}`);
    });
  };

  const isFiltered = currentAction !== "ALL" || text !== "";

  const categoryPills = [
    { label: "All Events", value: "ALL" },
    { label: "Projects & Tasks", value: "PROJECT_" },
    { label: "Clients & Contracts", value: "CLIENT_" },
    { label: "Staff & Auth", value: "USER_" },
  ];

  return (
    <div className="space-y-3 pt-1">
      {/* Category Pills & Action Select */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 scrollbar-none text-xs">
          {categoryPills.map((cat) => {
            const isActive = currentCategory === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => handleCategoryChange(cat.value)}
                className={`px-3 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
                  isActive
                    ? "bg-action-red/20 text-action-red border border-action-red/40"
                    : "bg-surface-card border border-border-subtle text-text-secondary hover:text-white hover:bg-surface-elevated"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Action Type Select & Clear */}
        <div className="flex items-center gap-2 self-end xl:self-auto shrink-0">
          <div className="relative">
            <select
              value={currentAction}
              onChange={(e) => handleActionChange(e.target.value)}
              className="appearance-none h-8 pl-3 pr-8 rounded-lg bg-[#0A0A0A] border border-border-subtle text-text-secondary hover:text-white text-xs cursor-pointer focus:outline-none focus:border-action-red"
            >
              <option value="ALL">All Action Types</option>
              <option value="CREATE">Created</option>
              <option value="UPDATE">Updated</option>
              <option value="DELETE">Deleted</option>
              <option value="ARCHIVE">Archived</option>
              <option value="RESTORE">Restored</option>
            </select>
          </div>

          {isFiltered && (
            <button
              onClick={handleClear}
              className="h-8 px-2.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs text-text-muted hover:text-white transition-colors"
            >
              Clear
            </button>
          )}

          <button
            onClick={() => startTransition(() => router.refresh())}
            className="h-8 px-2.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs text-text-secondary hover:text-white transition-colors"
            title="Refresh Ledger"
          >
            {isPending ? "Syncing..." : "Sync"}
          </button>
        </div>
      </div>

      {/* Search Input Well */}
      <div className="relative w-full">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search audit ledger by actor, target ID, event tag, or details..."
          className="w-full h-9 pl-4 pr-3 bg-[#0A0A0A] border border-border-subtle rounded-lg text-xs text-white placeholder:text-text-muted focus:outline-none focus:border-action-red transition-all"
        />
      </div>
    </div>
  );
}
