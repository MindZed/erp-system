"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import { globalErpSearch, GlobalSearchResult } from "@/actions/search.actions";

interface QuickNavItem {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  roles?: UserRole[];
}

const QUICK_ROUTES: QuickNavItem[] = [
  { id: "nav-dash", label: "Dashboard", subtitle: "Overview & Metrics", href: "/dashboard" },
  {
    id: "nav-projects",
    label: "Active Projects",
    subtitle: "Operations & Delivery",
    href: "/dashboard/projects",
  },
  {
    id: "nav-clients",
    label: "Client Directory",
    subtitle: "Accounts & Multi-Currency",
    href: "/dashboard/clients",
    roles: [UserRole.ADMIN, UserRole.MANAGER],
  },
  {
    id: "nav-billing",
    label: "Invoices & Billing",
    subtitle: "Multi-Currency Invoicing",
    href: "/dashboard/billing",
    roles: [UserRole.ADMIN, UserRole.MANAGER],
  },
  {
    id: "nav-expenses",
    label: "Company Expenses & Renewals",
    subtitle: "Infrastructure, Domains, SaaS",
    href: "/dashboard/billing/expenses",
    roles: [UserRole.ADMIN],
  },
  {
    id: "nav-leads",
    label: "CRM Lead Pipeline",
    subtitle: "Verticals & Kanban Board",
    href: "/dashboard/leads",
    roles: [UserRole.ADMIN, UserRole.MANAGER],
  },
  {
    id: "nav-campaigns",
    label: "Outreach Campaigns",
    subtitle: "Cold Email & Lead Sequences",
    href: "/dashboard/leads/campaigns",
    roles: [UserRole.ADMIN, UserRole.MANAGER],
  },
  {
    id: "nav-gateway",
    label: "AI Gateway & Model Routing",
    subtitle: "GPU Pricing & API Keys",
    href: "/dashboard/admin/gateway",
    roles: [UserRole.ADMIN],
  },
  {
    id: "nav-users",
    label: "Staff Directory",
    subtitle: "Roles & Access Control",
    href: "/dashboard/admin/users",
    roles: [UserRole.ADMIN],
  },
  {
    id: "nav-logs",
    label: "Immutable Audit Logs",
    subtitle: "System Security Events",
    href: "/dashboard/admin/logs",
    roles: [UserRole.ADMIN],
  },
  {
    id: "nav-profile",
    label: "My Profile & Password",
    subtitle: "Update Security Credentials",
    href: "/dashboard/profile#update-password",
  },
];

export default function CommandPalette({ userRole }: { userRole?: UserRole }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const onOpenCustom = () => setIsOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-palette", onOpenCustom);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-palette", onOpenCustom);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
      setActiveIndex(0);
    } else {
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await globalErpSearch(trimmed);
        setResults(res);
        setActiveIndex(0);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const visibleNav = QUICK_ROUTES.filter((item) => {
    if (item.roles && (!userRole || !item.roles.includes(userRole))) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q)
    );
  });

  const combinedItems = [
    ...results.map((r) => ({
      id: r.id,
      badge: r.category,
      title: r.title,
      subtitle: r.subtitle,
      href: r.href,
    })),
    ...visibleNav.map((n) => ({
      id: n.id,
      badge: "Module",
      title: n.label,
      subtitle: n.subtitle,
      href: n.href,
    })),
  ];

  const handleSelect = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        combinedItems.length ? (prev + 1) % combinedItems.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        combinedItems.length
          ? (prev - 1 + combinedItems.length) % combinedItems.length
          : 0
      );
    } else if (e.key === "Enter" && combinedItems[activeIndex]) {
      e.preventDefault();
      handleSelect(combinedItems[activeIndex].href);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[#111111] border border-white/15 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-red-500 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to Projects, Clients, Invoices, Leads, or ERP Modules..."
            className="w-full bg-transparent text-white text-sm placeholder:text-white/30 outline-none"
          />
          {isSearching && (
            <span className="text-[10px] font-mono uppercase text-red-400 animate-pulse shrink-0">
              Searching
            </span>
          )}
          <kbd className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] font-mono text-white/50">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {combinedItems.length === 0 ? (
            <p className="py-10 text-center text-xs font-mono uppercase tracking-widest text-white/35">
              No matching records or modules
            </p>
          ) : (
            combinedItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(item.href)}
                className={`w-full flex items-center justify-between gap-4 px-4 py-3 rounded-2xl text-left transition-all ${
                  idx === activeIndex
                    ? "bg-red-500/15 border border-red-500/35 text-white"
                    : "border border-transparent hover:bg-white/5 text-white/80"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{item.title}</p>
                  <p className="text-[11px] text-white/45 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[9px] font-black uppercase tracking-widest text-red-400 shrink-0">
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-5 py-2.5 border-t border-white/10 bg-black/40 flex items-center justify-between text-[10px] font-mono text-white/40">
          <span>↑↓ Navigate &bull; Enter to Open</span>
          <span>Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}
