// src/app/dashboard/admin/security/components/SecuritySearchFilter.tsx
"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useTransition } from "react";

interface SecurityToolbarProps {
  currentAction: string;
  currentSearch: string;
  currentType?: string;
}

export default function SecurityToolbar({
  currentAction,
  currentSearch,
  currentType = "ALL",
}: SecurityToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState(currentSearch);

  useEffect(() => {
    setSearchTerm(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm === currentSearch) return;

      const params = new URLSearchParams(searchParams.toString());
      if (searchTerm) params.set("query", searchTerm);
      else params.delete("query");
      params.set("page", "1");

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, pathname, router, currentSearch, searchParams]);

  const handleTypeChange = (type: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("type", type);
    params.set("page", "1");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleActionChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "ALL") params.delete("action");
    else params.set("action", value);
    params.set("page", "1");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const hasActiveFilters = searchTerm || currentAction !== "ALL" || currentType !== "ALL";

  const typePills = [
    { label: "Full Perimeter", value: "ALL" },
    { label: "Auth Logs", value: "AUTH_" },
    { label: "Access Alerts", value: "SECURITY_" },
    { label: "Credentials", value: "PASSWORD_" },
  ];

  return (
    <div className="space-y-3 pt-1">
      {/* Type Pills & Action Dropdown */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        {/* Sub-Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 scrollbar-none text-xs">
          {typePills.map((p) => {
            const isActive = currentType === p.value;
            return (
              <button
                key={p.value}
                onClick={() => handleTypeChange(p.value)}
                className={`px-3 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
                  isActive
                    ? "bg-action-red/20 text-action-red border border-action-red/40"
                    : "bg-surface-card border border-border-subtle text-text-secondary hover:text-white hover:bg-surface-elevated"
                }`}
              >
                {p.label}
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
              <option value="ALL">All Event Types</option>
              <option value="SIGN_IN">Sign Ins</option>
              <option value="SIGN_OUT">Sign Outs</option>
              <option value="FAILURE">Failures/Breaches</option>
              <option value="UNAUTHORIZED_ACCESS">Unauthorized Access</option>
              <option value="UPDATE">Password Updates</option>
              <option value="FORGOT_RESET">Password Resets</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="h-8 px-2.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs text-text-muted hover:text-white transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Search Input Well */}
      <div className="relative w-full">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search security ledger by identity, IP, or event type..."
          className="w-full h-9 pl-4 pr-3 bg-[#0A0A0A] border border-border-subtle rounded-lg text-xs text-white placeholder:text-text-muted focus:outline-none focus:border-action-red transition-all"
        />
      </div>
    </div>
  );
}
