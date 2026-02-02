"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@prisma/client";
import { 
  JamMenu, 
  MindzedSvg,
  MaterialSymbolsDashboard2Rounded,
  Fa7SolidHandBackFist,
  RiBuilding2Fill,
  MaterialSymbolsPersonOutline 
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
    name: "User Management",
    href: "/dashboard/admin/users",
    requiredRole: UserRole.ADMIN,
    icon: <Fa7SolidHandBackFist className="h-5 mr-3" />,
  },
  {
    name: "Client Management",
    href: "/dashboard/clients",
    requiredRole: UserRole.MANAGER,
    icon: <RiBuilding2Fill className="h-5 mr-3" />,
  },
  {
    name: "Project Management",
    href: "/dashboard/projects",
    requiredRole: UserRole.EMPLOYEE,
    icon: <Fa7SolidHandBackFist className="h-5 mr-3" />,
  },
  {
    name: "Audit Logs",
    href: "/dashboard/admin/logs",
    requiredRole: UserRole.ADMIN,
    icon: <JamMenu className="h-5 mr-3" />,
  },
  {
    name: "Security Logs",
    href: "/dashboard/admin/security",
    requiredRole: UserRole.ADMIN,
    icon: <JamMenu className="h-5 mr-3" />,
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

  // Helper for active link styling to reduce repetition
  const getLinkStyles = (href: string) => {
    const isActive = pathname === href;
    return isActive 
      ? "bg-primaryRed text-white shadow-lg shadow-primaryRed/20" 
      : "text-gray-400 hover:text-white hover:bg-zGrey-2";
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="border-2 rounded-3xl px-3 mr-5 border-zGrey-2 hover:bg-zGrey-2 transition-all duration-200 group"
      >
        <JamMenu className="h-7 text-zGrey-3 group-hover:text-white transition-colors" />
      </button>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[99]" 
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className={`fixed top-0 left-0 h-full w-72 bg-zGrey-1 border-r border-zGrey-2 z-[100] transform transition-transform duration-300 ease-in-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-6 flex flex-col h-full">
          
          {/* LOGO */}
          <div className="flex items-center gap-3 mb-10 pb-6 border-b border-zGrey-2">
            <MindzedSvg className="h-8" />
            <div className="flex flex-col">
              <span className="text-white font-black tracking-tighter leading-none tracking-wide uppercase">MINDZED</span>
              <span className="text-[10px] text-base font-bold tracking-[0.2em]">INFINITY</span>
            </div>
          </div>

          {/* OPERATIONAL NAV */}
          <nav className="flex-1 space-y-2">
            {sidebarItems.map((item) => {
              if (isVisible(item.requiredRole, userRole)) {
                return (
                  <Link
                    key={item.name}
                    href={item.href}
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
          <div className="mt-auto pt-6 border-t border-zGrey-2">
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zGrey-3 italic mb-4 ml-2">
              Identity System
            </p>
            
            <Link
              href="/dashboard/profile"
              onClick={() => setIsOpen(false)}
              className={`flex items-center px-4 py-3 rounded-xl text-sm font-bold transition-all ${getLinkStyles("/dashboard/profile")}`}
            >
              <MaterialSymbolsPersonOutline className="h-5 mr-3" />
              My Profile
            </Link>

            <div className="mt-6 text-center">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zGrey-3 italic">
                Authorized Access Only
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}