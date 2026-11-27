// src/app/dashboard/admin/users/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import UserTableClient from "./components/UserTableClient";

interface UsersListPageProps {
  searchParams: Promise<{
    status?: string;
    name?: string;
    message?: string;
    action?: string;
    search?: string;
    role?: string;
  }>;
}

export default async function UsersListPage({ searchParams }: UsersListPageProps) {
  const session = await auth();
  const currentUserId = session?.user?.id;
  const { search, role } = await searchParams;

  // 1. Fetch filtered users from database
  const users = await prisma.user.findMany({
    where: {
      AND: [
        role ? { role: role as UserRole } : {},
        search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {},
      ],
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      department: true,
      designation: true,
      createdAt: true,
    },
  });

  const roleOrder: Record<UserRole, number> = {
    [UserRole.ADMIN]: 1,
    [UserRole.MANAGER]: 2,
    [UserRole.EMPLOYEE]: 3,
  };

  const sortedUsers = [...users].sort((a, b) => {
    const roleA = roleOrder[a.role as UserRole] || 99;
    const roleB = roleOrder[b.role as UserRole] || 99;
    return roleA !== roleB ? roleA - roleB : a.createdAt.getTime() - b.createdAt.getTime();
  });

  // Calculate high-craft KPI metrics
  const totalPersonnel = users.length;
  const activePersonnel = users.filter((u) => u.isActive !== false).length;
  const offboardedStaff = users.filter((u) => u.isActive === false).length;
  const pendingFirstLogin = users.filter((u) => u.mustChangePassword).length;
  const activePercentage = totalPersonnel > 0 ? ((activePersonnel / totalPersonnel) * 100).toFixed(1) : "100.0";

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[10px] text-text-muted tracking-wider uppercase">
              ID: MZ-ADMIN-MOD-04
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
            <span className="font-mono text-[11px] text-status-success">AUTH_POLICY_V4 ACTIVE</span>
          </div>
          {/* Clash Display Title + Crimson Accent Line */}
          <h1 className="font-display text-[32px] font-bold text-white tracking-tight leading-tight">
            Staff Directory
          </h1>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-[14px] text-text-secondary mt-2 max-w-2xl">
            Manage internal enterprise staff credentials, role authorizations, and departmental assignments across operating clusters.
          </p>
        </div>
      </div>

      {/* UNIFIED 4-METRIC HORIZONTAL CONTAINER (#141220, 1px border, hairline dividers) */}
      <div className="bg-surface-card border border-border-subtle rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-border-subtle overflow-hidden">
        {/* Metric 1: Total Personnel */}
        <div className="p-5 flex flex-col justify-between hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between text-text-muted mb-3">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">
              Total Personnel
            </span>
            <div className="w-7 h-7 rounded-lg bg-surface-panel border border-border-subtle flex items-center justify-center text-text-secondary">
              <span className="text-sm font-bold">#</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[30px] font-bold text-white tabular-nums">
              {totalPersonnel}
            </span>
            <span className="text-[12px] text-text-secondary">Members</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-text-muted text-[12px]">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted"></span>
            <span>All provisioned accounts</span>
          </div>
        </div>

        {/* Metric 2: Active Personnel */}
        <div className="p-5 flex flex-col justify-between hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between text-text-muted mb-3">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">
              Active Personnel
            </span>
            <div className="w-7 h-7 rounded-lg bg-surface-panel border border-border-subtle flex items-center justify-center text-status-success">
              <span className="w-2 h-2 rounded-full bg-status-success"></span>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[30px] font-bold text-white tabular-nums">
              {activePersonnel}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-status-success/10 text-status-success border border-status-success/20">
              {activePercentage}% ACTIVE
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-text-muted text-[12px]">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
            <span>Full platform access</span>
          </div>
        </div>

        {/* Metric 3: Offboarded Staff */}
        <div className="p-5 flex flex-col justify-between hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between text-text-muted mb-3">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">
              Offboarded Staff
            </span>
            <div className="w-7 h-7 rounded-lg bg-surface-panel border border-border-subtle flex items-center justify-center text-status-warning">
              <span className="w-2 h-2 rounded-full bg-status-warning"></span>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[30px] font-bold text-white tabular-nums">
              {offboardedStaff}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-status-warning/10 text-status-warning border border-status-warning/20">
              ARCHIVED
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-text-muted text-[12px]">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning"></span>
            <span>Non-destructive offboard</span>
          </div>
        </div>

        {/* Metric 4: Pending First-Login */}
        <div className="p-5 flex flex-col justify-between hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between text-text-muted mb-3">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">
              Pending First-Login
            </span>
            <div className="w-7 h-7 rounded-lg bg-surface-panel border border-border-subtle flex items-center justify-center text-status-info">
              <span className="w-2 h-2 rounded-full bg-status-info"></span>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[30px] font-bold text-white tabular-nums">
              {pendingFirstLogin}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-status-info/10 text-status-info border border-status-info/20">
              AWAITING RESET
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-text-muted text-[12px] truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
            <span className="truncate">Mandatory password reset required</span>
          </div>
        </div>
      </div>

      {/* High-Density Staff Table & Drawer Container */}
      <UserTableClient users={sortedUsers} currentUserId={currentUserId} />
    </div>
  );
}
