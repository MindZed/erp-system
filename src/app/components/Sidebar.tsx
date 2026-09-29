"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@prisma/client";
import { 
  JamMenu, 
  MindzedSvg,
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
    icon: <MaterialSymbolsDashboard2Rounded className="h-5 mr-3" />,
  },
  {
    name: "Field Recon",
    href: "/dashboard/recon",
    requiredRole: UserRole.EMPLOYEE,
    icon: <RiRadarLine className="h-5 mr-3 text-emerald-400" />,
  },
  {
    name: "User Management",
    href: "/dashboard/admin/users",
    requiredRole: UserRole.ADMIN,
    icon: <RiGroupLine className="h-5 mr-3" />,
  },
  {
    name: "Client Management",
    href: "/dashboard/clients",
    requiredRole: UserRole.MANAGER,
    icon: <RiBuilding4Line className="h-5 mr-3" />,
  },
  {
    name: "Lead Management",
    href: "/dashboard/leads",
    requiredRole: UserRole.MANAGER,
    icon: <RiUserSearchLine className="h-5 mr-3 text-red-500" />,
  },
  {
    name: "Campaigns",
    href: "/dashboard/leads/campaigns",
    requiredRole: UserRole.MANAGER,
    icon: <RiMailSendLine className="h-5 mr-3 text-red-500" />,
  },
  {
    name: "Project Management",
    href: "/dashboard/projects",
    requiredRole: UserRole.EMPLOYEE,
    icon: <RiFolderProjectsLine className="h-5 mr-3" />,
  },
  {
    name: "Audit Logs",
    href: "/dashboard/admin/logs",
    requiredRole: UserRole.ADMIN,
    icon: <RiFileList3Line className="h-5 mr-3" />,
  },
  {
    name: "Billing & Invoices",
    href: "/dashboard/billing",
    requiredRole: UserRole.MANAGER,
    icon: <RiFileList3Line className="h-5 mr-3 text-emerald-400" />,
  },
  {
    name: "Security Logs",
    href: "/dashboard/admin/security",
    requiredRole: UserRole.ADMIN,
    icon: <RiShieldCheckLine className="h-5 mr-3" />,
  },
  {
    name: "API Gateway",
    href: "/dashboard/admin/gateway",
    requiredRole: UserRole.ADMIN,
    icon: <RiRouteLine className="h-5 mr-3" />,
  },
  {
    name: "WhatsApp Manager",
    href: "/dashboard/admin/whatsapp",
    requiredRole: UserRole.ADMIN,
    icon: <RiWhatsappFill className="h-5 mr-3 text-emerald-400" />,
  },
  {
    name: "AI Demos",
    href: "/dashboard/admin/whatsapp/demos",
    requiredRole: UserRole.ADMIN,
    icon: <RiSparklingFill className="h-5 mr-3 text-amber-400" />,
  },
];

const isVisible = (linkRole: UserRole | null, userRole: UserRole): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

export default function Sidebar({ userRole }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);



  // Focus management and outside click/touch/blur/escape handling
  useEffect(() => {
    if (!isOpen) return;

    // Focus the sidebar drawer when opened
    const timer = setTimeout(() => {
      sidebarRef.current?.focus();
    }, 50);

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      // If clicked inside sidebar drawer or clicked on trigger button, stay open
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
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Helper for active link styling to reduce repetition
  const getLinkStyles = (href: string) => {
    const isActive = pathname === href;
    return isActive 
      ? "bg-red-500 text-white shadow-lg shadow-red-500/20" 
      : "text-gray-400 hover:text-white hover:bg-white/10";
  };

  return (
    <>
      <button 
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle navigation menu"
        aria-expanded={isOpen}
        className="border-2 rounded-2xl sm:rounded-3xl p-1.5 sm:px-3 mr-2 sm:mr-5 border-white/10 hover:bg-white/10 transition-all duration-200 group cursor-pointer focus:outline-none focus:border-red-500/60 shrink-0"
      >
        <JamMenu className="h-6 sm:h-7 text-white/50 group-hover:text-white transition-colors" />
      </button>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99] animate-in fade-in duration-200" 
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <div 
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
        className={`fixed top-0 left-0 h-full w-72 max-w-[85vw] bg-[#0e0e0e]/98 backdrop-blur-2xl border-r border-white/10 z-[100] transform transition-transform duration-300 ease-in-out outline-none shadow-2xl ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="p-5 sm:p-6 flex flex-col h-full">
          
          {/* LOGO & CLOSE BUTTON */}
          <div className="flex items-center justify-between gap-3 mb-5 pb-5 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <MindzedSvg className="h-7 sm:h-8 shrink-0" />
              <div className="flex flex-col">
                <span className="text-white font-black tracking-tight leading-none uppercase text-sm sm:text-base">MINDZED</span>
                <span className="text-[9px] sm:text-[10px] text-white/60 font-bold tracking-[0.2em]">INFINITY</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 text-xs transition-colors"
              title="Close sidebar"
            >
              ✕
            </button>
          </div>

          {/* OPERATIONAL NAV */}
          <nav className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-2 -mr-2">
            {sidebarItems.map((item) => {
              if (isVisible(item.requiredRole, userRole)) {
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    data-loading-label={item.name}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center px-4 py-3 rounded-xl text-sm font-bold transition-all ${getLinkStyles(item.href)}`}
                  >
                    {item.icon}
                    {item.name}
                  </Link>
                );
              }
              return null;
            })}
          </nav>

          {/* IDENTITY & ACCOUNT SECTION */}
          <div className="mt-auto pt-4 border-t border-white/10 shrink-0">
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/40 italic mb-3 ml-2">
              Identity System
            </p>
            
            <Link
              href="/dashboard/profile"
              data-loading-label="My Profile"
              onClick={() => setIsOpen(false)}
              className={`flex items-center px-4 py-3 rounded-xl text-sm font-bold transition-all ${getLinkStyles("/dashboard/profile")}`}
            >
              <MaterialSymbolsPersonOutline className="h-5 mr-3" />
              My Profile
            </Link>

            <div className="mt-4 text-center">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/40 italic">
                Authorized Access Only
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}