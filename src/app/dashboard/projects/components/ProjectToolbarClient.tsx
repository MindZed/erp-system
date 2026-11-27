"use client";

import React, { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

interface ProjectToolbarClientProps {
  totalCount: number;
  filteredCount: number;
}

export default function ProjectToolbarClient({ totalCount, filteredCount }: ProjectToolbarClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get("search") || "";
  const currentStatus = searchParams.get("status") || "ALL";
  const currentPriority = searchParams.get("priority") || "ALL";
  const currentCurrency = searchParams.get("currency") || "ALL";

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

  const statusOptions = [
    { label: "All", value: "ALL" },
    { label: "In Progress", value: "ACTIVE" },
    { label: "Pending", value: "PENDING" },
    { label: "Completed", value: "COMPLETED" },
    { label: "On Hold", value: "ON_HOLD" },
    { label: "Delayed", value: "DELAYED" },
  ];

  const priorityOptions = [
    { label: "All", value: "ALL" },
    { label: "Urgent", value: "URGENT", color: "text-status-danger bg-status-danger/10 hover:bg-status-danger/20" },
    { label: "High", value: "HIGH", color: "text-status-warning bg-status-warning/10 hover:bg-status-warning/20" },
    { label: "Medium", value: "MEDIUM", color: "text-text-secondary bg-surface-panel hover:bg-surface-elevated" },
    { label: "Low", value: "LOW", color: "text-text-muted bg-surface-panel hover:bg-surface-elevated" },
  ];

  const currencyOptions = [
    { label: "ALL", value: "ALL" },
    { label: "INR (₹)", value: "INR" },
    { label: "USD ($)", value: "USD" },
    { label: "EUR (€)", value: "EUR" },
  ];

  return (
    <div className="flex flex-col gap-3 bg-surface-card p-3 rounded-xl border border-border-subtle shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search Field */}
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            value={currentSearch}
            onChange={(e) => updateParam("search", e.target.value)}
            placeholder="Search by project name, client, or team lead..."
            className="w-full h-[38px] pl-9 pr-3 rounded-lg bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-[13px] border border-border-subtle focus:border-border-accent focus:outline-none focus:bg-surface-elevated transition-all"
          />
        </div>

        <div className="flex items-center gap-3 self-end lg:self-center">
          <div className="font-data-mono text-[11px] text-text-muted px-2.5 py-1 rounded bg-surface-panel border border-border-subtle">
            Showing <span className="text-text-primary font-semibold">{filteredCount}</span> of{" "}
            <span className="text-text-primary">{totalCount}</span> Projects
          </div>
          {(currentSearch || currentStatus !== "ALL" || currentPriority !== "ALL" || currentCurrency !== "ALL") && (
            <button
              onClick={() => {
                startTransition(() => {
                  router.replace(pathname, { scroll: false });
                });
              }}
              className="inline-flex items-center gap-1 text-action-red hover:underline text-[11px] font-body-sm transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">restart_alt</span>
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Faceted Filter Pills */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-border-subtle">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold mr-1">
            Status:
          </span>
          {statusOptions.map((opt) => {
            const isActive = currentStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateParam("status", opt.value)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-surface-inverted text-text-inverted"
                    : "bg-surface-panel text-text-secondary hover:text-text-primary hover:bg-surface-elevated border border-border-subtle"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Priority Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold mr-1">
            Priority:
          </span>
          {priorityOptions.map((opt) => {
            const isActive = currentPriority === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateParam("priority", opt.value)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors border ${
                  isActive
                    ? "bg-surface-elevated text-text-primary border-border-accent"
                    : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-surface-elevated"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Currency Filters */}
        <div className="flex items-center gap-1.5 flex-wrap ml-auto">
          <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold mr-1">
            Currency:
          </span>
          <div className="inline-flex rounded-lg bg-surface-panel p-0.5 border border-border-subtle">
            {currencyOptions.map((opt) => {
              const isActive = currentCurrency === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("currency", opt.value)}
                  className={`px-2 py-0.5 rounded text-[11px] font-data-mono font-medium transition-colors ${
                    isActive
                      ? "text-text-primary bg-surface-elevated shadow-sm font-semibold"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
