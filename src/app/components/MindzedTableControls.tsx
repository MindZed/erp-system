//src/app/components/MindzedTableControls.tsx

"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { MaterialSymbolsSearchRounded, BasilRefreshOutline } from "./Svgs/svgs";

interface FilterOption {
  label: string;
  value: string;
  colorClass: string;
}

interface TableControlsProps {
  placeholder?: string;
  filterKey: string;
  options: FilterOption[];
  hideSearch?: boolean;
  searchWidth?: string;
  showReset?: boolean;
}

export default function MindzedTableControls({
  placeholder = "",
  filterKey,
  options,
  hideSearch = false,
  searchWidth = "w-full md:w-1/3",
  showReset = false,
}: TableControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentFilter = searchParams.get(filterKey) || "ALL";

  const hasAnyActiveFilter = searchParams.size > 0;

  function handleSearch(term: string) {
    const params = new URLSearchParams(searchParams);
    if (term) params.set("search", term);
    else params.delete("search");

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function handleFilter(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value === "ALL") params.delete(filterKey);
    else params.set(filterKey, value);

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function clearAllFilters() {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  return (
    <div className={`flex flex-col gap-6 ${hideSearch ? "justify-start" : "justify-between"}`}>
      {/* SEARCH BAR */}
      {!hideSearch && (
        <div className={`relative group shrink-0 ${searchWidth}`}>
          <MaterialSymbolsSearchRounded
            className={`absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 transition-colors ${
              isPending ? "text-red-500 animate-pulse" : "text-white/30 group-focus-within:text-red-500"
            }`}
          />
          <input
            key={searchParams.get("search") || "reset"}
            type="text"
            placeholder={placeholder}
            defaultValue={searchParams.get("search")?.toString() || ""}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/30 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] italic"
          />
        </div>
      )}

      {/* FILTER PILLS */}
      <div className="flex flex-wrap gap-3 items-center">
        {options.length > 0 && (
          <>
            <button
              onClick={() => handleFilter("ALL")}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer hover:-translate-y-0.5 ${
                currentFilter === "ALL"
                  ? "bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]"
                  : "bg-black/40 text-white/50 border-white/10 hover:border-white/30 hover:text-white"
              }`}
            >
              All
            </button>
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleFilter(opt.value)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer hover:-translate-y-0.5 ${
                  currentFilter === opt.value
                    ? `${opt.colorClass}` 
                    : "bg-black/40 text-white/50 border-white/10 hover:border-white/30 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </>
        )}

        {/* UNIVERSAL RESET BUTTON */}
        {showReset && hasAnyActiveFilter && (
          <button
            onClick={clearAllFilters}
            className="mt-8 md:mt-0 ml-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-red-500 hover:text-red-400 transition-all group/reset cursor-pointer relative z-50 py-2 hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]"
          >
            <BasilRefreshOutline className="h-4 w-4 group-hover/reset:rotate-180 transition-transform duration-500 ease-in-out" />
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}