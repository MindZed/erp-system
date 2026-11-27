// src/app/dashboard/components/DashboardShell.tsx
"use client";

import React from "react";
import Sidebar from "@/app/components/Sidebar";
import Header from "@/app/components/Header";
import DashboardContentWrapper from "./DashboardContentWrapper";
import { SidebarProvider, useSidebar } from "@/app/components/SidebarContext";
import { UserRole } from "@prisma/client";

function DashboardShellContent({
  children,
  userRole,
  userName,
  userEmail,
  userId,
  mustChangePassword,
}: {
  children: React.ReactNode;
  userRole: UserRole;
  userName: string;
  userEmail?: string;
  userId: string;
  mustChangePassword: boolean;
}) {
  const { isCollapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-[#060010] text-text-primary flex">
      {/* Dynamic 248px / 68px Left Rail */}
      <Sidebar userRole={userRole} />

      {/* Main Content Area with dynamic left padding and smooth transition */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "lg:pl-[68px]" : "lg:pl-[248px]"
        }`}
      >
        {/* 56px Sticky Top Utility Header */}
        <Header userName={userName} userEmail={userEmail} userRole={userRole} userId={userId} />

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

export default function DashboardShell(props: {
  children: React.ReactNode;
  userRole: UserRole;
  userName: string;
  userEmail?: string;
  userId: string;
  mustChangePassword: boolean;
}) {
  return (
    <SidebarProvider>
      <DashboardShellContent {...props} />
    </SidebarProvider>
  );
}
