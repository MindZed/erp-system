// src/app/dashboard/admin/users/page.tsx

import prisma from "@/lib/prisma";
import Link from "next/link";
import ClientNotificationBar from "@/app/components/ClientNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import { BasilAdd } from "@/app/components/Svgs/svgs";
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
  const { status, name, message, action, search, role } = await searchParams;

  // 1. Fetch filtered users from database based on URL params
  const users = await prisma.user.findMany({
    where: {
      AND: [
        // Role Filter (matching the string from URL to the Enum)
        role ? { role: role as UserRole } : {},
        // Search Filter (checking Name or Email)
        search
          ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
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

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black selection:bg-red-500/30">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="inline-flex gap-3 text-5xl md:text-6xl font-black uppercase tracking-tighter items-center">
            User <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Action</span>
            <span className="text-2xl text-white/30 ml-2 font-bold tracking-widest">({users.length})</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            System Access & Hierarchy Control
          </p>
        </div>
        <Link
          href="/dashboard/admin/users/new"
          className="bg-gradient-to-r from-red-600 to-rose-600 text-xs text-white py-3 px-6 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1"
        >
          <BasilAdd className="h-6 w-6" /> New Member
        </Link>
      </div>

      <div className="mb-8">
        <MindzedTableControls
          placeholder="Search identity directory..."
          filterKey="role"
          showReset={true}
          options={[
            { label: "Admin", value: "ADMIN", colorClass: "text-red-400 bg-red-500/10 border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)]" },
            { label: "Manager", value: "MANAGER", colorClass: "text-blue-400 bg-blue-500/10 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]" },
            { label: "Employee", value: "EMPLOYEE", colorClass: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]" },
          ]}
        />
      </div>

      <ClientNotificationBar status={status} name={name} message={message} action={action} />

      <div className="bg-[#131313]/80 backdrop-blur-xl shadow-2xl overflow-hidden rounded-[2rem] border border-white/5 transition-all duration-300 hover:border-white/10">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="bg-black/40 text-white/40 uppercase tracking-[0.2em] text-[10px] font-black border-b border-white/10">
            <tr>
              <th className="px-6 py-5 text-left">Internal Identity</th>
              <th className="px-6 py-5 text-left">Role</th>
              <th className="px-6 py-5 text-left">Joined On</th>
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <UserTableClient users={sortedUsers} currentUserId={currentUserId} />
        </table>
      </div>
    </div>
  );
}