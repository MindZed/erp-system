// src/app/components/Header.tsx

"use client";

import { UserRole } from "@prisma/client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { useState, useEffect, useRef } from "react";
import Sidebar from "./Sidebar";
import { signOut } from "next-auth/react";
import { pusherClient } from "@/lib/pusher";
import {
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "@/actions/project/notification.actions";

interface HeaderProps {
  userId: string;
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
];

const isLinkVisible = (
  linkRole: UserRole | null,
  userRole: UserRole,
): boolean => {
  if (!linkRole) return true;
  const roleOrder = [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN];
  return roleOrder.indexOf(userRole) >= roleOrder.indexOf(linkRole);
};

export default function Header({ userId, userName, userRole }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // ✅ NOTIFICATION STATE
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.length;

  // ✅ FETCH & PUSHER SUBSCRIPTION
  useEffect(() => {
    // 1. Fetch initial unread notifications
    getUnreadNotifications().then((res) => {
      if (res.success) setNotifications(res.data);
    });

    // 2. Subscribe to real-time alerts for THIS specific user
    const channel = pusherClient.subscribe(`user-${userId}-notifications`);
    channel.bind("new-notification", (newNotif: any) => {
      setNotifications((prev) => [newNotif, ...prev]);
    });

    return () => {
      pusherClient.unsubscribe(`user-${userId}-notifications`);
    };
  }, [userId]);

  // ✅ CLICK OUTSIDE TO CLOSE NOTIFICATIONS
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setShowNotif(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ✅ HANDLERS
  const handleMarkAsRead = async (id: string, link: string | null) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id)); // Optimistic UI update
    await markNotificationAsRead(id);
    if (link) {
      setShowNotif(false);
      router.push(link);
    }
  };

  const handleClearAll = async () => {
    setNotifications([]); // Optimistic wipe
    await markAllNotificationsAsRead();
  };

  const dropdownItemClasses =
    "w-full flex items-center gap-5 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-white/40 hover:text-white hover:bg-white/10 rounded-xl transition-all group";

  return (
    <>
      {/* 🔒 LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-black/70 backdrop-blur-md">
          <div className="w-full max-w-sm bg-black/40 border border-red-500/30 rounded-2xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-white font-black text-center mb-2 uppercase tracking-wide text-xl">
              Confirm Log Out
            </h3>
            <p className="text-[10px] text-white/40 font-bold text-center mb-8 uppercase tracking-widest">
              You are about to end your current session.
            </p>

            <div className="flex gap-4">
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex-1 py-4 bg-red-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-500/20"
              >
                Logout
              </button>
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-4 bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white/20 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="flex items-center justify-between py-2.5 px-3 sm:py-3.5 sm:px-6 bg-black/75 backdrop-blur-md border-b border-white/5 text-white/40 shadow-sm sticky top-0 z-50 print:hidden">
        {/* LEFT - BRANDING & SIDEBAR */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div>
            <Sidebar userRole={userRole} />
          </div>

          <Link href="/dashboard" className="flex items-center gap-2 text-white hover:opacity-90 transition-opacity">
            <img
              src="/logos/MindZedLogo.png"
              alt="MindZed Technologies"
              className="h-6 sm:h-7 w-auto object-contain hidden sm:block"
            />
            <div className="flex items-center gap-1.5 sm:hidden">
              <MindzedSvg className="h-6 w-auto shrink-0" />
              <span className="font-black text-xs text-white tracking-wider">MINDZED</span>
            </div>
          </Link>
        </div>

        {/* CENTER NAV - HIDDEN ON MOBILE TO PREVENT CROWDING */}
        <div className="hidden md:flex gap-3 justify-center flex-1 px-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            if (!isLinkVisible(item.requiredRole, userRole)) {
              return null;
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                data-loading-label={item.name}
                className={`border-2 rounded-full px-4 h-10 flex items-center transition-all bg-white/5 whitespace-nowrap ${
                  isActive
                    ? "text-red-500 border-red-500/50 shadow-lg shadow-red-500/5"
                    : "border-white/10 hover:bg-white/10 hover:border-white/20"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase min-w-max">
                  {item.icon}
                  <span
                    className={isActive ? "text-red-500" : "text-white/40"}
                  >
                    {item.name}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* RIGHT - NOTIFICATIONS & USER PROFILE */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
            className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-red-500/40 text-white/55 hover:text-white text-[11px] font-mono transition-all cursor-pointer"
            title="Quick Command Palette (Ctrl+K)"
          >
            <span>Jump</span>
            <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-white/15 text-[9px] text-white/60">
              Ctrl+K
            </kbd>
          </button>

          {/* ✅ REAL-TIME NOTIFICATION BELL */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotif(!showNotif)}
              className="relative p-1.5 sm:p-2 text-white/50 hover:text-white transition-colors rounded-full hover:bg-white/10 cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-5 h-5 sm:w-6 sm:h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 border-2 border-zBlack rounded-full animate-pulse"></span>
              )}
            </button>

            {/* NOTIFICATION DROPDOWN PANEL */}
            {showNotif && (
              <div className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-sm sm:w-80 bg-black/90 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50">
                <div className="bg-white/5 p-4 border-b border-white/10 flex justify-between items-center">
                  <h3 className="text-[11px] text-white font-black uppercase tracking-widest flex items-center gap-2">
                    <span className="h-0.5 w-3 bg-red-500 rounded-full"></span>
                    System Alerts
                  </h3>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="text-[9px] text-white/40 hover:text-red-500 font-bold uppercase tracking-wider transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-[400px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="text-[10px] text-white/40 font-mono italic">
                        No active alerts detected.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-zGrey-2/50">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className="p-4 hover:bg-white/5/50 transition-colors group relative"
                        >
                          <button
                            onClick={() => handleMarkAsRead(n.id, n.link)}
                            className="w-full text-left"
                          >
                            <h4 className="text-[11px] text-white font-black uppercase tracking-wide mb-1 flex justify-between items-start">
                              {n.title}
                              <span className="text-[8px] text-red-500 font-mono lowercase tracking-normal mt-0.5">
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </h4>
                            <p className="text-[10px] text-white/40 font-medium leading-relaxed pr-6 line-clamp-2">
                              {n.message}
                            </p>
                          </button>

                          {/* Quick dismiss button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkAsRead(n.id, null);
                            }}
                            className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 text-white/40 hover:text-red-500 transition-all"
                            title="Dismiss"
                          >
                            ✖
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DropdownButton
            alignContent="right"
            label={
              <div className="flex items-center gap-2 sm:gap-3 p-1 sm:px-4 sm:py-1 border border-white/10 rounded-full hover:border-red-500/60 hover:bg-white/5 transition-all cursor-pointer">
                <div className="bg-white/10 p-1.5 rounded-full shrink-0">
                  <FluentPerson16Filled className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                </div>

                <div className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="font-semibold text-white text-xs sm:text-sm max-w-[120px] truncate">
                    {userName}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-red-500 font-semibold uppercase">
                    {userRole.toLowerCase()}
                  </span>
                </div>
              </div>
            }
            reactCompo={[
              <Link
                key="manage-identity"
                href="/dashboard/profile"
                className={dropdownItemClasses}
              >
                <MaterialSymbolsAccountCircle className="h-6 w-6 text-red-500 shrink-0 group-hover:scale-110 transition-transform" />
                <span>My Profile</span>
              </Link>,

              <Link
                key="security-protocol"
                href="/dashboard/profile#update-password"
                className={dropdownItemClasses}
              >
                <RiBuilding2Fill className="h-6 w-6 text-white opacity-40 shrink-0 group-hover:text-red-500 group-hover:opacity-100 transition-all" />
                <span>Update Password</span>
              </Link>,

              <div
                key="divider"
                className="my-2 border-t border-white/10/50 mx-4"
              />,

              <button
                key="terminate-session"
                onClick={() => setShowLogoutModal(true)}
                className="w-full flex items-center gap-5 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 rounded-xl transition-all group"
              >
                <MaterialSymbolsExitToAppRounded className="h-6 w-6 shrink-0 group-hover:translate-x-1 transition-transform" />
                <span>Log Out</span>
              </button>,
            ]}
          />
        </div>
      </nav>
    </>
  );
}
