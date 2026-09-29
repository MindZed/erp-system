"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@prisma/client";
import { 
  JamMenu, 
  MaterialSymbolsDashboard2Rounded,
  RiGroupLine,
  RiBuilding4Line,
  RiFolderProjectsLine,
  RiFileList3Line,
  RiShieldCheckLine,
  RiRouteLine,
  RiWhatsappFill,
  RiSparklingFill,
  MaterialSymbolsPersonOutline,
  RiUserSearchLine,
  RiMailSendLine,
  RiRadarLine
} from "./Svgs/svgs";

interface SidebarProps {
  userRole: UserRole;
}

const sidebarItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    requiredRole: null,
    icon: <MaterialSymbolsDashboard2Rounded className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "Field Recon",
    href: "/dashboard/recon",
    requiredRole: UserRole.EMPLOYEE,
    icon: <RiRadarLine className="h-5 mr-3 text-emerald-400 shrink-0" />,
  },
  {
    name: "User Management",
    href: "/dashboard/admin/users",
    requiredRole: UserRole.ADMIN,
    icon: <RiGroupLine className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "Client Management",
    href: "/dashboard/clients",
    requiredRole: UserRole.MANAGER,
    icon: <RiBuilding4Line className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "Lead Management",
    href: "/dashboard/leads",
    requiredRole: UserRole.MANAGER,
    icon: <RiUserSearchLine className="h-5 mr-3 text-red-500 shrink-0" />,
  },
  {
    name: "Campaigns",
    href: "/dashboard/leads/campaigns",
    requiredRole: UserRole.MANAGER,
    icon: <RiMailSendLine className="h-5 mr-3 text-red-500 shrink-0" />,
  },
  {
    name: "Project Management",
    href: "/dashboard/projects",
    requiredRole: UserRole.EMPLOYEE,
    icon: <RiFolderProjectsLine className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "Audit Logs",
    href: "/dashboard/admin/logs",
    requiredRole: UserRole.ADMIN,
    icon: <RiFileList3Line className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "Billing & Invoices",
    href: "/dashboard/billing",
    requiredRole: UserRole.MANAGER,
    icon: <RiFileList3Line className="h-5 mr-3 text-emerald-400 shrink-0" />,
  },
  {
    name: "Security Logs",
    href: "/dashboard/admin/security",
    requiredRole: UserRole.ADMIN,
    icon: <RiShieldCheckLine className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "API Gateway",
    href: "/dashboard/admin/gateway",
    requiredRole: UserRole.ADMIN,
    icon: <RiRouteLine className="h-5 mr-3 shrink-0" />,
  },
  {
    name: "WhatsApp Manager",
    href: "/dashboard/admin/whatsapp",
    requiredRole: UserRole.ADMIN,
    icon: <RiWhatsappFill className="h-5 mr-3 text-emerald-400 shrink-0" />,
  },
  {
    name: "AI Demos",
    href: "/dashboard/admin/whatsapp/demos",
    requiredRole: UserRole.ADMIN,
    icon: <RiSparklingFill className="h-5 mr-3 text-amber-400 shrink-0" />,
  },
];

const isVisible = (linkRole: UserRole | null, userRole: UserRole): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

const emptySubscribe = () => () => {};

export default function Sidebar({ userRole }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Focus management, body scroll locking, outside click/touch, and escape key handling
  useEffect(() => {
    if (!isOpen) return;

    // Focus the sidebar drawer when opened
    const timer = setTimeout(() => {
      sidebarRef.current?.focus();
    }, 50);

    // Prevent background scrolling while drawer is open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (sidebarRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Helper for active link styling
  const getLinkStyles = (href: string) => {
    const isActive = pathname === href;
    return isActive 
      ? "bg-red-500 text-white shadow-lg shadow-red-500/20" 
      : "text-gray-400 hover:text-white hover:bg-white/10";
  };

  return (
    <>
      {/* Trigger Button inside Header */}
      <button 
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle navigation menu"
        aria-expanded={isOpen}
        className="border-2 rounded-2xl sm:rounded-3xl p-1.5 sm:px-3 mr-2 sm:mr-4 border-white/10 hover:border-red-500/50 hover:bg-white/10 transition-all duration-200 group cursor-pointer focus:outline-none focus:border-red-500/80 shrink-0"
      >
        <JamMenu className="h-5 sm:h-6 text-white/70 group-hover:text-white transition-colors" />
      </button>

      {/* Portal drawer and overlay to document.body to escape any parent stacking/backdrop-blur contexts */}
      {mounted && createPortal(
        <div
          className={`fixed inset-0 z-[99999] transition-all duration-300 ${
            isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
          aria-hidden={!isOpen}
        >
          {/* Full-screen Backdrop */}
          <div 
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Sliding Drawer Container */}
          <aside 
            ref={sidebarRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Main Navigation Menu"
            onBlur={(e) => {
              // If focus moves completely outside the sidebar drawer and not onto the trigger button, close it
              if (
                sidebarRef.current &&
                !sidebarRef.current.contains(e.relatedTarget as Node) &&
                !triggerRef.current?.contains(e.relatedTarget as Node)
              ) {
                setIsOpen(false);
              }
            }}
            className={`fixed top-0 left-0 h-screen w-80 max-w-[85vw] bg-[#0c0c0e] border-r border-white/10 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out outline-none z-10 ${
              isOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {/* Header with full MindZed Logo & Close Button */}
            <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-white/10 shrink-0 bg-[#121215]">
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 hover:opacity-90 transition-opacity"
              >
                <img
                  src="/logos/MindZedLogo.png"
                  alt="MindZed Technologies"
                  className="h-7 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 text-sm transition-colors cursor-pointer"
                title="Close menu"
                aria-label="Close navigation menu"
              >
                ✕
              </button>
            </div>

            {/* Operational Nav Links */}
            <nav className="flex-1 min-h-0 overflow-y-auto p-4 space-y-1.5">
              {sidebarItems.map((item) => {
                if (isVisible(item.requiredRole, userRole)) {
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      data-loading-label={item.name}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${getLinkStyles(item.href)}`}
                    >
                      {item.icon}
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                }
                return null;
              })}
            </nav>

            {/* Identity & Corporate Contact Info */}
            <div className="mt-auto p-4 pb-8 sm:pb-6 border-t border-white/10 shrink-0 bg-[#0e0e11] space-y-3">
              <Link
                href="/dashboard/profile"
                data-loading-label="My Profile"
                onClick={() => setIsOpen(false)}
                className={`flex items-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${getLinkStyles("/dashboard/profile")}`}
              >
                <MaterialSymbolsPersonOutline className="h-5 mr-3 shrink-0" />
                <span>My Profile</span>
              </Link>

              <div className="px-2 pt-2 border-t border-white/5 text-[10px] text-white/40 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase tracking-wider text-red-500">
                    MindZed Technologies
                  </span>
                  <span className="text-[8px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                    v2.4
                  </span>
                </div>
                <p className="text-white/60">hello@mindzed.tech</p>
                <p className="text-white/60">WA/Ph: +91 62905 09865</p>
                <p className="text-white/40 text-[9px] truncate">
                  35 Hara Chand Mukherjee Lane, Howrah 711101
                </p>
              </div>
            </div>
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}