"use client";

import { UserRole } from "@prisma/client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { signOut, useSession } from "next-auth/react";
import { pusherClient } from "@/lib/pusher";
import {
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "@/actions/project/notification.actions";
import { useSidebar } from "./SidebarContext";

interface HeaderProps {
  userId: string;
  userName: string;
  userRole: UserRole;
  userEmail?: string;
}

export default function Header({ userId, userName, userRole, userEmail }: HeaderProps) {
  const { data: session, update } = useSession();
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState(false);
  useEffect(() => {
    function syncWorkspace(event: StorageEvent) {
      if (event.key === "workspace:" + userId) window.location.replace("/dashboard");
    }
    window.addEventListener("storage", syncWorkspace);
    return () => window.removeEventListener("storage", syncWorkspace);
  }, [userId]);

  async function switchWorkspace(workspace: UserRole) {
    setSwitching(true);
    setSwitchError(false);
    try {
      const next = await update({ workspace });
      if (next?.user.role !== workspace) throw new Error("Workspace unavailable");
      try { localStorage.setItem("workspace:" + userId, String(Date.now())); }
      catch { /* Storage can be unavailable in private windows. */ }
      window.location.replace("/dashboard");
    } catch {
      setSwitchError(true);
      setSwitching(false);
    }
  }
  const { isCollapsed, toggleCollapse } = useSidebar();
  const pathname = usePathname();
  const router = useRouter();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Notification state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.length;

  // Fetch initial notifications & listen for real-time Pusher alerts
  useEffect(() => {
    getUnreadNotifications().then((res) => {
      if (res.success) setNotifications(res.data);
    });

    const channel = pusherClient.subscribe(`user-${userId}-notifications`);
    channel.bind("new-notification", (newNotif: any) => {
      setNotifications((prev) => [newNotif, ...prev]);
    });

    return () => {
      pusherClient.unsubscribe(`user-${userId}-notifications`);
    };
  }, [userId]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotif(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string, link: string | null) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await markNotificationAsRead(id);
    if (link) {
      setShowNotif(false);
      router.push(link);
    }
  };

  const handleClearAll = async () => {
    setNotifications([]);
    await markAllNotificationsAsRead();
  };

  // Compute breadcrumbs based on pathname
  const getBreadcrumbs = () => {
    if (pathname === "/dashboard") {
      return { section: "Workspace", current: "Dashboard" };
    }
    if (pathname.startsWith("/dashboard/projects")) {
      return { section: "Operations & CRM", current: "Projects" };
    }
    if (pathname.startsWith("/dashboard/clients")) {
      return { section: "Operations & CRM", current: "Clients" };
    }
    if (pathname.startsWith("/dashboard/leads")) {
      return { section: "Operations & CRM", current: "Leads & Pipeline" };
    }
    if (pathname.startsWith("/dashboard/hosting")) return { section: "Finance", current: "Hosting & Infra" };
    if (pathname.startsWith("/dashboard/billing/sla")) return { section: "Finance", current: "Hosting SLAs" };
    if (pathname.startsWith("/dashboard/billing/expenses")) {
      return { section: "Finance", current: "Company Expenses" };
    }
    if (pathname.startsWith("/dashboard/billing")) {
      return { section: "Finance", current: "Invoices & Billing" };
    }
    if (pathname.startsWith("/dashboard/admin/users")) {
      return { section: "Administration", current: "Staff Directory" };
    }
    if (pathname.startsWith("/dashboard/admin/logs")) {
      return { section: "Administration", current: "Audit Trail" };
    }
    if (pathname.startsWith("/dashboard/admin/security")) {
      return { section: "Administration", current: "Security Center" };
    }
    if (pathname.startsWith("/dashboard/admin/gateway")) {
      return { section: "Administration", current: "AI Gateway" };
    }
    if (pathname.startsWith("/dashboard/profile")) {
      return { section: "Account", current: "Profile & Security" };
    }
    return { section: "Workspace", current: "Module" };
  };

  const breadcrumbs = getBreadcrumbs();
  const initial = userName.trim().charAt(0).toUpperCase() || "M";

  return (
    <>
      {/* Log Out Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm bg-surface-card border border-border-subtle rounded-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-text-primary font-display font-semibold text-center mb-1 text-lg">
              Confirm Log Out
            </h3>
            <p className="text-xs text-text-muted text-center mb-6">
              You are about to end your current session.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex-1 py-2.5 bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Log Out
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky 56px Utility Header (Dynamic left offset matching sidebar) */}
      <header
        className={`fixed top-0 left-0 right-0 h-14 bg-[#060010]/80 backdrop-blur-xl border-b border-border-subtle z-40 flex items-center justify-between px-4 sm:px-6 transition-all duration-300 ease-in-out ${
          isCollapsed ? "lg:left-[68px]" : "lg:left-[248px]"
        }`}
      >
        {/* Left: Mobile Toggle, Desktop Collapse Toggle & Contextual Breadcrumbs */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("toggle-mobile-sidebar"))}
            aria-label="Open Navigation"
            className="lg:hidden p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">menu</span>
          </button>

          {/* Desktop Collapse / Expand Toggle */}
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:flex items-center justify-center p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded-lg transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isCollapsed ? "dock_to_right" : "dock_to_left"}
            </span>
          </button>

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="hover:text-text-secondary cursor-pointer transition-colors">
              {breadcrumbs.section}
            </span>
            <span className="text-border-strong">/</span>
            <span className="text-text-primary font-medium">{breadcrumbs.current}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-status-success/10 border border-status-success/20 ml-2">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
            <span className="font-data-mono text-[10px] text-status-success uppercase font-semibold tracking-wider">
              System Status: Online
            </span>
          </div>
        </div>

        {/* Center: Spotlight Search Pill (Ctrl + K) */}
        <div className="hidden md:flex items-center">
          <div
            onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
            className="relative flex items-center w-72 lg:w-80 h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-muted hover:border-border-strong cursor-pointer transition-colors"
            title="Press Ctrl+K to jump"
          >
            <span className="material-symbols-outlined text-[18px] mr-2 shrink-0">search</span>
            <span className="text-xs text-text-muted flex-1 truncate">
              Search modules, clients, invoices...
            </span>
            <kbd className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated border border-border-subtle text-text-secondary shrink-0">
              Ctrl + K
            </kbd>
          </div>
        </div>

        {/* Right: Notifications & User Profile */}
        <div className="flex items-center gap-3">
          {/* Real-time Alerts Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotif(!showNotif)}
              aria-label="Alerts"
              className="relative p-2 text-text-muted hover:text-text-primary hover:bg-surface-card rounded-lg border border-transparent hover:border-border-subtle transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-action-red ring-2 ring-[#060010] animate-pulse"></span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {showNotif && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-80 bg-surface-card border border-border-subtle rounded-xl shadow-2xl overflow-hidden z-50">
                <div className="p-3.5 bg-surface-panel border-b border-border-subtle flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-action-red"></span>
                    <span className="text-xs font-semibold text-text-primary">System Alerts</span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-[10px] text-text-muted hover:text-action-red font-medium transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-[360px] overflow-y-auto divide-y divide-border-subtle">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center">
                      <p className="text-xs text-text-muted italic">No unread alerts.</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3.5 hover:bg-surface-elevated/50 transition-colors group relative cursor-pointer"
                        onClick={() => handleMarkAsRead(n.id, n.link)}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          <h4 className="text-xs font-medium text-text-primary truncate pr-4">
                            {n.title}
                          </h4>
                          <span className="text-[10px] text-text-muted font-mono shrink-0">
                            {new Date(n.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-secondary line-clamp-2">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-border-subtle"></div>

          {/* User Profile Pill */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu((prev) => !prev)}
              className="flex items-center gap-2.5 pl-1 py-1 pr-2 rounded-lg hover:bg-surface-card border border-transparent hover:border-border-subtle cursor-pointer transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center shrink-0 text-white font-semibold text-xs shadow-inner">
                {initial}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-text-primary leading-tight max-w-[120px] truncate">
                    {userName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-primary-container/20 border border-border-accent text-primary text-[9px] font-mono font-semibold uppercase leading-none">
                    {userRole}
                  </span>
                </div>
                <span
                  className="text-[10px] text-text-muted truncate leading-tight mt-0.5 max-w-[140px]"
                  title={userEmail || undefined}
                >
                  {userEmail || `${userRole.toLowerCase()}@mindzed.tech`}
                </span>
              </div>
              <span className="material-symbols-outlined text-text-muted text-[16px]">
                expand_more
              </span>
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-surface-card border border-border-subtle rounded-xl shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                {session?.user.accountRole === UserRole.ADMIN && !session.user.mustChangePassword && (
                  <div className="border-b border-white/10 pb-2 mb-1">
                    <p className="px-3 py-2 text-xs text-text-muted">Switch workspace</p>
                    {Object.values(UserRole).map(role => (
                      <button key={role} type="button" aria-pressed={role === userRole}
                        disabled={switching || role === userRole}
                        onClick={() => switchWorkspace(role)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-surface-elevated aria-pressed:bg-red-500/10 aria-pressed:text-red-300">
                        {role[0] + role.slice(1).toLowerCase()}
                        {role === userRole && <span aria-hidden>✓</span>}
                      </button>
                    ))}
                    {switching && <p role="status" className="p-2 text-xs">Switching…</p>}
                    {switchError && <p role="alert" className="p-2 text-xs">Could not switch. Refresh and try again.</p>}
                  </div>
                )}
                <Link
                  href="/dashboard/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-text-muted">person</span>
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/dashboard/profile#update-password"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-text-muted">key</span>
                  <span>Update Password</span>
                </Link>
                <div className="my-1 border-t border-border-subtle"></div>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setShowLogoutModal(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-action-red hover:bg-action-red/10 transition-colors text-left cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
