"use client";

import React, { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

interface ClientToolbarClientProps {
  activeCount: number;
  archivedCount: number;
  isArchivedView: boolean;
}

export default function ClientToolbarClient({
  activeCount,
  archivedCount,
  isArchivedView,
}: ClientToolbarClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get("search") || "";
  const currentCurrency = searchParams.get("currency") || "ALL";
  const currentStatus = searchParams.get("clientStatus") || "ALL";

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "ALL" || !value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const toggleArchived = (showArchived: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    if (showArchived) {
      params.set("archived", "true");
    } else {
      params.delete("archived");
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const currencyOptions = ["ALL", "INR", "USD", "EUR"];
  const statusOptions = [
    { label: "All", value: "ALL" },
    { label: "Active", value: "ACTIVE" },
    { label: "On Hold", value: "ON_HOLD" },
    { label: "Inactive", value: "INACTIVE" },
  ];

  return (
    <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 bg-surface-card p-3 rounded-xl border border-border-subtle shadow-sm">
      {/* Search and Segmented Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            value={currentSearch}
            onChange={(e) => updateParam("search", e.target.value)}
            placeholder="Search by client name, company, POC, email..."
            className="w-full h-[38px] pl-9 pr-3 rounded-lg bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-xs border border-border-subtle focus:border-border-accent focus:outline-none transition-all"
          />
        </div>

        {/* Segmented Toggle */}
        <div className="inline-flex p-1 bg-surface-panel border border-border-subtle rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => toggleArchived(false)}
            className={`px-3 py-1 rounded text-xs font-medium transition-all ${
              !isArchivedView
                ? "bg-surface-elevated text-text-primary shadow-sm font-semibold"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            Active Clients ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => toggleArchived(true)}
            className={`px-3 py-1 rounded text-xs font-medium transition-all ${
              isArchivedView
                ? "bg-surface-elevated text-text-primary shadow-sm font-semibold"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            Archived ({archivedCount})
          </button>
        </div>
      </div>

      {/* Faceted Filters */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1 xl:pb-0 shrink-0">
        {/* Currency Filter */}
        <div className="flex items-center gap-1.5 bg-surface-panel border border-border-subtle px-2.5 py-1 rounded-lg text-xs">
          <span className="text-text-muted font-medium">Currency:</span>
          {currencyOptions.map((curr) => {
            const isActive = currentCurrency === curr;
            return (
              <button
                key={curr}
                type="button"
                onClick={() => updateParam("currency", curr)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-data-mono transition-colors ${
                  isActive
                    ? "bg-surface-elevated text-text-primary font-semibold"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {curr}
              </button>
            );
          })}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 bg-surface-panel border border-border-subtle px-2.5 py-1 rounded-lg text-xs">
          <span className="text-text-muted font-medium">Status:</span>
          {statusOptions.map((st) => {
            const isActive = currentStatus === st.value;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => updateParam("clientStatus", st.value)}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  isActive
                    ? "bg-surface-elevated text-text-primary font-semibold"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
