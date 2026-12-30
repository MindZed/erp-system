"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@prisma/client";
import { useSidebar } from "./SidebarContext";

interface SidebarProps {
  userRole: UserRole;
}

interface NavItem {
  name: string;
  href: string;
  icon: string;
  requiredRole?: UserRole | null;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "Workspace",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: "space_dashboard" },
      { name: "Field Recon", href: "/dashboard/recon", icon: "radar", requiredRole: UserRole.EMPLOYEE },
    ],
  },
  {
    title: "Operations & CRM",
    items: [
      { name: "Projects", href: "/dashboard/projects", icon: "tactic", requiredRole: UserRole.EMPLOYEE },
      { name: "Clients", href: "/dashboard/clients", icon: "corporate_fare", requiredRole: UserRole.MANAGER },
      { name: "Leads & Pipeline", href: "/dashboard/leads", icon: "filter_alt", requiredRole: UserRole.MANAGER },
      { name: "Campaigns", href: "/dashboard/leads/campaigns", icon: "hub", requiredRole: UserRole.MANAGER },
    ],
  },
  {
    title: "Finance",
    items: [
      { name: "Hosting & Infra", href: "/dashboard/hosting", icon: "dns", requiredRole: UserRole.MANAGER },
      { name: "Invoices & Billing", href: "/dashboard/billing", icon: "receipt_long", requiredRole: UserRole.MANAGER },
      { name: "Company Expenses", href: "/dashboard/billing/expenses", icon: "account_balance_wallet", requiredRole: UserRole.ADMIN },
    ],
  },
  {
    title: "Administration",
    items: [
      { name: "Staff Directory", href: "/dashboard/admin/users", icon: "badge", requiredRole: UserRole.ADMIN },
      { name: "Audit Trail", href: "/dashboard/admin/logs", icon: "timeline", requiredRole: UserRole.ADMIN },
      { name: "Security Center", href: "/dashboard/admin/security", icon: "shield_lock", requiredRole: UserRole.ADMIN },
      { name: "AI Gateway", href: "/dashboard/admin/gateway", icon: "memory", requiredRole: UserRole.ADMIN },
    ],
  },
];

const isVisible = (linkRole: UserRole | null | undefined, userRole: UserRole): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

export default function Sidebar({ userRole }: SidebarProps) {
  const { isCollapsed, toggleCollapse } = useSidebar();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Listen for mobile open event dispatched from Header hamburger
  useEffect(() => {
    const handleToggle = () => setMobileOpen((prev) => !prev);
    const handleClose = () => setMobileOpen(false);

    window.addEventListener("toggle-mobile-sidebar", handleToggle);
    window.addEventListener("close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("toggle-mobile-sidebar", handleToggle);
      window.removeEventListener("close-mobile-sidebar", handleClose);
    };
  }, []);

  const isLinkActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent Left Rail (Dynamic Width: 248px expanded, 68px collapsed) */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-surface-panel border-r border-border-subtle z-50 flex flex-col justify-between select-none transition-all duration-300 ease-in-out ${
          mobileOpen
            ? "translate-x-0 w-[248px]"
            : `-translate-x-full lg:translate-x-0 ${isCollapsed ? "lg:w-[68px]" : "lg:w-[248px]"}`
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Brand Lockup Header */}
          <div
            className={`h-14 flex items-center border-b border-border-subtle shrink-0 ${
              isCollapsed ? "justify-center px-2" : "justify-between px-4"
            }`}
          >
            {isCollapsed ? (
              <button
                type="button"
                onClick={toggleCollapse}
                title="Expand sidebar"
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-all cursor-pointer group"
              >
                <img
                  src="/logos/mindzedStampCircular.png"
                  alt="MindZed"
                  className="w-7 h-7 object-contain group-hover:scale-110 transition-transform"
                />
              </button>
            ) : (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 overflow-hidden hover:opacity-95 transition-opacity min-w-0"
                >
                  <img
                    src="/logos/MindZedLogo.png"
                    alt="MindZed Technologies"
                    className="h-6 w-auto object-contain shrink-0"
                  />
                  <span className="font-data-mono text-[9px] px-1.5 py-0.5 rounded bg-surface-elevated text-text-muted border border-border-subtle uppercase tracking-wider shrink-0">
                    v2.0
                  </span>
                </Link>

                {/* Desktop collapse button */}
                <button
                  type="button"
                  onClick={toggleCollapse}
                  title="Collapse sidebar"
                  className="hidden lg:flex p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded-lg transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[19px]">dock_to_left</span>
                </button>
              </>
            )}

            {/* Mobile close button */}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Grouped Navigation */}
          <div className={`flex-1 overflow-y-auto space-y-6 ${isCollapsed ? "px-2 py-4" : "px-3 py-4"}`}>
            <nav className="space-y-4">
              {navSections.map((section, idx) => {
                const visibleItems = section.items.filter((item) =>
                  isVisible(item.requiredRole, userRole)
                );

                if (visibleItems.length === 0) return null;

                return (
                  <div key={section.title} className="space-y-1">
                    {isCollapsed ? (
                      idx > 0 && <div className="h-px bg-border-subtle/50 my-2 mx-1" />
                    ) : (
                      <div className="px-3 text-[10px] font-semibold text-text-muted uppercase tracking-widest pb-1 truncate">
                        {section.title}
                      </div>
                    )}

                    {visibleItems.map((item) => {
                      const active = isLinkActive(item.href);
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          title={isCollapsed ? item.name : undefined}
                          className={`flex items-center rounded-lg text-xs transition-colors relative group ${
                            isCollapsed
                              ? `justify-center h-10 w-full ${
                                  active
                                    ? "bg-surface-elevated text-action-red font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                                    : "text-text-secondary hover:text-text-primary hover:bg-surface-elevated/70"
                                }`
                              : `gap-3 px-3 py-2 ${
                                  active
                                    ? "bg-surface-elevated text-text-primary font-medium border-l-[3px] border-action-red pl-[9px] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                                    : "text-text-secondary hover:text-text-primary hover:bg-surface-elevated/70"
                                }`
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[19px] shrink-0 ${
                              active ? "text-action-red" : "text-text-muted group-hover:text-text-primary"
                            }`}
                          >
                            {item.icon}
                          </span>
                          {!isCollapsed && <span className="truncate">{item.name}</span>}

                          {/* Left accent bar for active collapsed item */}
                          {isCollapsed && active && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-action-red rounded-r" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Corporate Footer Pill */}
          <div className={`border-t border-border-subtle shrink-0 bg-surface-panel/80 ${
            isCollapsed ? "p-2" : "p-3"
          }`}>
            <Link
              href="/dashboard/profile"
              onClick={() => setMobileOpen(false)}
              title="My Profile & Security"
              className={`flex items-center rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors ${
                isCollapsed ? "justify-center h-10 w-full" : "gap-2.5 px-2.5 py-2"
              }`}
            >
              <span className="material-symbols-outlined text-[18px] text-text-muted">person</span>
              {!isCollapsed && <span className="truncate font-medium">My Profile</span>}
            </Link>

            {!isCollapsed ? (
              <div className="mt-2 pt-2 border-t border-border-subtle/50 px-2 text-[9px] text-text-muted font-mono leading-tight space-y-1">
                <div className="flex justify-between items-center text-text-secondary">
                  <div className="flex items-center gap-1.5">
                    <img
                      src="/logos/mindzedStampCircular.png"
                      alt="MindZed Stamp"
                      className="w-4 h-4 object-contain opacity-80"
                    />
                    <span className="font-semibold text-text-primary">MINDZED TECH</span>
                  </div>
                  <span className="text-[8px] px-1 py-0.2 rounded bg-status-success/10 text-status-success border border-status-success/20">
                    ONLINE
                  </span>
                </div>
                <p className="truncate text-text-muted">hello@mindzed.tech</p>
              </div>
            ) : (
              <div className="mt-2 pt-2 border-t border-border-subtle/50 flex justify-center">
                <span className="w-2 h-2 rounded-full bg-status-success animate-pulse" title="System Online" />
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
