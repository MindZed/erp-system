// src/app/dashboard/layout.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { UserRole } from "@prisma/client";
import prisma from "@/lib/prisma";
import DashboardContentWrapper from "./components/DashboardContentWrapper";
import { getCachedValue } from "@/lib/perf-cache";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Server-side Protection & Cached Live Session Status Check
  const session = await auth();
  if (!session || !session.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  let dbUser: { isActive: boolean; mustChangePassword: boolean; role: string; name: string | null; email: string | null } | null = null;

  try {
    dbUser = await getCachedValue(
      `user:sec:${userId}`,
      20_000,
      () =>
        prisma.user.findUnique({
          where: { id: userId },
          select: { isActive: true, mustChangePassword: true, role: true, name: true, email: true },
        })
    );
  } catch (err) {
    console.warn("Neon transient connection wake-up during layout auth check:", err);
  }

  if (dbUser && !dbUser.isActive) {
    redirect("/login?error=deactivated");
  }

  const userName = dbUser?.name || session.user.name || session.user.email || "";
  const userRole = (dbUser?.role || (session.user as any).role || UserRole.ADMIN) as UserRole;
  const mustChangePassword = dbUser?.mustChangePassword ?? false;

  // 2. Persistent App Shell Architecture
  return (
    <div className="min-h-screen bg-[#060010] text-text-primary flex">
      {/* 248px Left Sidebar */}
      <Sidebar userRole={userRole} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[248px]">
        {/* 56px Sticky Top Utility Header */}
        <Header userName={userName} userRole={userRole} userId={session.user.id} />

        {/* Content View Container */}
        <main className="flex-1 pt-14 bg-[#060010] min-h-screen">
          <DashboardContentWrapper mustChangePassword={mustChangePassword} userRole={userRole}>
            {children}
          </DashboardContentWrapper>
        </main>
      </div>
    </div>
  );
}
