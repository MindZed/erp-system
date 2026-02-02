// src/app/dashboard/admin/users/page.tsx

import prisma from "@/lib/prisma";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import ClientNotificationBar from "@/app/components/ClientNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls"; // We will create this next
import { AkarIconsEdit, BasilAdd, RiUser3Fill } from "@/app/components/Svgs/svgs";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

interface UsersListPageProps {
  searchParams: Promise<{
    status?: string;
    name?: string;
    message?: string;
    action?: string;
    search?: string; // Added for search input
    role?: string;   // Added for role filter
  }>;
}

export default async function UsersListPage({ searchParams }: UsersListPageProps) {
  const session = await auth();
  const user = session?.user;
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
    <div className="p-8 text-white bg-zBlack min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="inline-flex gap-3 text-3xl font-bold uppercase tracking-wide leading-none">
            User <span className="text-primaryRed">Action</span> ({users.length})
          </h1>
          <p className="text-zGrey-3 text-[12px] font-black uppercase tracking-widest mt-2">
            System Access & Hierarchy Control
          </p>
        </div>
        <Link
          href="/dashboard/admin/users/new"
          className="bg-primaryRed text-xs text-white py-3 px-6 rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-widest shadow-lg shadow-primaryRed/20"
        >
          <BasilAdd className="h-6 w-6" /> New Member
        </Link>
      </div>

      {/* 2. INSERT THE CONTROL BAR HERE */}
      <div className="mb-6">
        <MindzedTableControls
          placeholder="Search identity directory..."
          filterKey="role"
          showReset={true}
          options={[
            { label: "Admin", value: "ADMIN", colorClass: "bg-primaryRed" },
            { label: "Manager", value: "MANAGER", colorClass: "bg-blue-600" },
            { label: "Employee", value: "EMPLOYEE", colorClass: "bg-green-600" }, // Fixed: added value and colorClass
          ]}
        />
      </div>

      <ClientNotificationBar status={status} name={name} message={message} action={action} />

      <div className="bg-zGrey-1 shadow-2xl overflow-hidden rounded-2xl border border-zGrey-2">
        <table className="min-w-full divide-y divide-zGrey-2">
          {/* ... Table Header and Body remain the same as your code ... */}
          <thead className="bg-zBlack/50 text-zGrey-3 uppercase tracking-widest text-[10px] font-black">
            <tr>
              <th className="px-6 py-4 text-left">Internal Identity</th>
              <th className="px-6 py-4 text-left">Role</th>
              <th className="px-6 py-4 text-left">Joined On</th>
              <th className="px-6 py-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zGrey-2/30">
            {sortedUsers.length > 0 ? (
              sortedUsers.map((user) => {
                const isOtherAdmin = user.role === UserRole.ADMIN && user.id !== currentUserId;
                const isSelf = user.id === currentUserId;

                return (
                  <tr key={user.id} className="hover:bg-zBlack/20 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zBlack rounded-full border border-zGrey-2 flex items-center justify-center text-primaryRed font-black text-sm uppercase">
                          {user.name?.charAt(0) || "U"}
                        </div>
                        <div className="flex flex-col">
                          <span
                            className="inline-flex items-center gap-12 text-sm font-black text-white uppercase tracking-wide"
                            style={{ wordSpacing: "0.2em" }}
                          >
                            {user.name}
                            {isSelf && (
                              <span className="text-[12px] bg-primaryRed/20 text-primaryRed px-1 rounded border border-primaryRed/30">
                                YOU
                              </span>
                            )}
                          </span>


                          <span className="text-[12px] text-zGrey-3 font-bold lowercase italic">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase ${user.role === UserRole.ADMIN ? "border-primaryRed text-primaryRed text-center bg-primaryRed/5" :
                        user.role === UserRole.MANAGER ? "border-blue-500 text-blue-500 bg-blue-500/5" : "border-green-500 text-green-500 bg-green-500/5"
                        }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-zGrey-3 font-mono">
                      {new Date(user.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex justify-center items-center gap-2">
                        <Link href={`/dashboard/admin/users/${user.id}`} title="View User Profile" className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-primaryRed text-white transition-all">
                          <RiUser3Fill className="h-4 w-4" />
                        </Link>
                        <Link href={`/dashboard/admin/users/${user.id}/edit`} title="Edit Role" className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-white hover:text-zBlack transition-all">
                          <AkarIconsEdit className="h-4 w-4" />
                        </Link>
                        {!isOtherAdmin && (
                          <DeleteTargetButton targetId={user.id} currentUserId={currentUserId} className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-red-900/50 transition-all" target="user" />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center text-zGrey-3 text-xs font-black uppercase tracking-widest italic">
                  No personnel found matching these criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}