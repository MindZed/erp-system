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
  showReset?: boolean; // NEW PROP
}

export default function MindzedTableControls({
  placeholder = "",
  filterKey,
  options,
  hideSearch = false,
  searchWidth = "w-full md:w-1/3",
  showReset = false, // Defaulted to false
}: TableControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentFilter = searchParams.get(filterKey) || "ALL";

  // UNIVERSAL LOGIC: Show Reset if any query parameters exist at all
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
    <div className={`flex items-center w-full gap-6 ${hideSearch ? "justify-start" : "justify-between"}`}>
      {/* SEARCH BAR */}
      {!hideSearch && (
        <div className={`relative group shrink-0 ${searchWidth}`}>
          <MaterialSymbolsSearchRounded
            className={`absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 transition-colors ${
              isPending ? "text-primaryRed animate-pulse" : "text-zGrey-3 group-focus-within:text-primaryRed"
            }`}
          />
          <input
            key={searchParams.get("search") || "reset"}
            type="text"
            placeholder={placeholder}
            defaultValue={searchParams.get("search")?.toString() || ""}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-zBlack border border-zGrey-2 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 italic"
          />
        </div>
      )}

      {/* FILTER PILLS */}
      <div className="flex flex-wrap gap-2 items-center">
        {options.length > 0 && (
          <>
            <button
              onClick={() => handleFilter("ALL")}
              className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
                currentFilter === "ALL"
                  ? "bg-white text-zBlack border-white shadow-lg"
                  : "bg-zGrey-1 text-zGrey-3 border-zGrey-2 hover:border-white"
              }`}
            >
              All
            </button>
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleFilter(opt.value)}
                className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
                  currentFilter === opt.value
                    ? `${opt.colorClass} text-white border-transparent shadow-lg shadow-current/20`
                    : "bg-zGrey-1 text-zGrey-3 border-zGrey-2 hover:border-zGrey-3"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </>
        )}

        {/* UNIVERSAL RESET BUTTON - Now controlled by showReset prop */}
        {showReset && hasAnyActiveFilter && (
          <button
            onClick={clearAllFilters}
            className="ml-4 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-primaryRed hover:text-white transition-all group/reset cursor-pointer relative z-50 py-2"
          >
            <BasilRefreshOutline className="h-4 w-4 group-hover/reset:rotate-[360deg] transition-transform duration-700 ease-in-out" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}