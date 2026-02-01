//src/app/components/Header.tsx

"use client";

import { UserRole } from "@prisma/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Fa7SolidHandBackFist,
  FluentPerson16Filled,
  MaterialSymbolsDashboard2Rounded,
  MindzedSvg,
  RiBuilding2Fill,
  MaterialSymbolsAccountCircle,
  MaterialSymbolsExitToAppRounded,
} from "./Svgs/svgs";
import DropdownButton from "./dropdown";
import { useState } from "react";
import Sidebar from "./Sidebar";
import { signOut } from "next-auth/react";

interface HeaderProps {
  userName: string;
  userRole: UserRole;
}

const navItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    requiredRole: null,
    icon: <MaterialSymbolsDashboard2Rounded className="h-7 py-1 pr-2" />,
  },
  {
    name: "User Action",
    href: "/dashboard/admin/users",
    requiredRole: UserRole.ADMIN,
    icon: <Fa7SolidHandBackFist className="h-7 py-1.5 pr-2" />,
  },
  {
    name: "Client Action",
    href: "/dashboard/clients",
    requiredRole: UserRole.MANAGER,
    icon: <RiBuilding2Fill className="h-7 py-1.5 pr-2" />,
  },
  {
    name: "Project Action",
    href: "/dashboard/projects",
    requiredRole: UserRole.EMPLOYEE,
    icon: <Fa7SolidHandBackFist className="h-7 py-1.5 pr-2" />,
  },
];

const isLinkVisible = (
  linkRole: UserRole | null,
  userRole: UserRole
): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

export default function Header({ userName, userRole }: HeaderProps) {
  const pathname = usePathname();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Optimized spacing: Increased py and gap for better symbol visibility
  const dropdownItemClasses =
    "w-full flex items-center gap-5 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-zGrey-3 hover:text-white hover:bg-zGrey-2 rounded-xl transition-all group";

  return (
    <>
      {/* 🔒 LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-md">
          <div className="w-full max-w-sm bg-zBlack border border-primaryRed/30 rounded-2xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-white font-black text-center mb-2 uppercase tracking-wide text-xl">
              Confirm Termination
            </h3>
            <p className="text-[10px] text-zGrey-3 font-bold text-center mb-8 uppercase tracking-widest">
              You are about to end your current session.
            </p>

            <div className="flex gap-4">
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex-1 py-4 bg-primaryRed text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-primaryRed/20"
              >
                Logout
              </button>
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-4 bg-zGrey-2 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-zGrey-3 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="grid grid-cols-3 items-center py-4 px-6 bg-zBlack text-zGrey-3 shadow-sm sticky top-0 z-[50]">
        {/* LEFT - UNTOUCHED BRANDING */}
        <div className="flex">
          <div className="mr-5">
            <Sidebar userRole={userRole} />
          </div>

          <h2 className="text-lg font-semibold flex gap-2 text-white items-center">
            <MindzedSvg className="h-7" />
            <span>
              <span className="block leading-none">MINDZED</span>
              <span className="block -mt-1 text-base font-light opacity-70">
                INFINITY
              </span>
            </span>
          </h2>
        </div>

        {/* CENTER NAV */}
        <div className="flex gap-3 justify-center">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            if (!isLinkVisible(item.requiredRole, userRole)) {
              return null;
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`border-2 rounded-full px-4 h-10 flex items-center transition-all bg-zGrey-1 ${
                  isActive
                    ? "text-primaryRed border-primaryRed/50 shadow-lg shadow-primaryRed/5"
                    : "border-zGrey-2 hover:bg-zGrey-2 hover:border-zGrey-3"
                }`}
              >
                <div className="flex items-center text-xs font-bold uppercase">
                  {item.icon}
                  <span className={isActive ? "text-primaryRed" : "text-zGrey-3"}>
                    {item.name}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* RIGHT DROPDOWN - CLEANED UP */}
        <div className="justify-self-end">
          <DropdownButton
            alignContent="right"
            label={
              <div className="flex items-center gap-3 px-4 py-1 border border-zGrey-2 rounded-full hover:border-primaryRed/60 hover:bg-zGrey-1 transition-all cursor-pointer">
                <div className="bg-zGrey-2 p-1.5 rounded-full">
                  <FluentPerson16Filled className="h-5 w-5 text-primaryRed" />
                </div>

                <div className="flex flex-col items-start leading-tight">
                  <span className="font-semibold text-white text-sm">
                    {userName}
                  </span>
                  <span className="text-[10px] text-primaryRed font-semibold uppercase">
                    {userRole.toLowerCase()}
                  </span>
                </div>
              </div>
            }
            reactCompo={[
              // Removed the "dropdown-wrapper" div. The DropdownButton component now handles the panel.
              <Link
                key="manage-identity"
                href="/dashboard/profile"
                className={dropdownItemClasses}
              >
                <MaterialSymbolsAccountCircle className="h-6 w-6 text-primaryRed shrink-0 group-hover:scale-110 transition-transform" />
                <span>Manage Identity</span>
              </Link>,

              <Link
                key="security-protocol"
                href="/dashboard/profile"
                className={dropdownItemClasses}
              >
                <RiBuilding2Fill className="h-6 w-6 text-white opacity-40 shrink-0 group-hover:text-primaryRed group-hover:opacity-100 transition-all" />
                <span>Security Protocol</span>
              </Link>,

              <div key="divider" className="my-2 border-t border-zGrey-2/50 mx-4" />,

              <button
                key="terminate-session"
                onClick={() => setShowLogoutModal(true)}
                className="w-full flex items-center gap-5 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-primaryRed hover:bg-primaryRed/10 rounded-xl transition-all group"
              >
                <MaterialSymbolsExitToAppRounded className="h-6 w-6 shrink-0 group-hover:translate-x-1 transition-transform" />
                <span>Terminate Session</span>
              </button>,
            ]}
          />
        </div>
      </nav>
    </>
  );
}
