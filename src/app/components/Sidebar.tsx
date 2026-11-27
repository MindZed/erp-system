"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@prisma/client";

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
      { name: "WhatsApp Manager", href: "/dashboard/admin/whatsapp", icon: "chat", requiredRole: UserRole.ADMIN },
    ],
  },
];

const isVisible = (linkRole: UserRole | null | undefined, userRole: UserRole): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

export default function Sidebar({ userRole }: SidebarProps) {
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

      {/* Persistent 248px Left Rail */}
      <aside
        className={`fixed left-0 top-0 h-screen w-[248px] bg-surface-panel border-r border-border-subtle z-50 flex flex-col justify-between select-none transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Brand Lockup */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-border-subtle shrink-0">
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 overflow-hidden hover:opacity-95 transition-opacity"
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
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            <nav className="space-y-4">
              {navSections.map((section) => {
                const visibleItems = section.items.filter((item) =>
                  isVisible(item.requiredRole, userRole)
                );

                if (visibleItems.length === 0) return null;

                return (
                  <div key={section.title} className="space-y-1">
                    <div className="px-3 text-[10px] font-semibold text-text-muted uppercase tracking-widest pb-1">
                      {section.title}
                    </div>

                    {visibleItems.map((item) => {
                      const active = isLinkActive(item.href);
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition-colors ${
                            active
                              ? "bg-surface-elevated text-text-primary font-medium border-l-[3px] border-action-red pl-[9px] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                              : "text-text-secondary hover:text-text-primary hover:bg-surface-elevated/70"
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] shrink-0 ${
                              active ? "text-action-red" : "text-text-muted"
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span className="truncate">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Corporate Footer Pill */}
          <div className="p-3 border-t border-border-subtle shrink-0 bg-surface-panel/80">
            <Link
              href="/dashboard/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-text-muted">person</span>
              <span className="truncate font-medium">My Profile</span>
            </Link>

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
          </div>
        </div>
      </aside>
    </>
  );
}
