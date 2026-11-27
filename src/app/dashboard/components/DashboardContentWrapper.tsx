"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import CommandPalette from "@/app/components/CommandPalette";

export default function DashboardContentWrapper({
  children,
  mustChangePassword = false,
  userRole,
}: {
  children: React.ReactNode;
  mustChangePassword?: boolean;
  userRole?: UserRole;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (mustChangePassword && !pathname.startsWith("/dashboard/profile")) {
      router.replace("/dashboard/profile?forcePasswordChange=1#update-password");
    }
  }, [mustChangePassword, pathname, router]);

  return (
    <div className="min-h-full">
      <CommandPalette userRole={userRole} />
      {mustChangePassword && (
        <div className="bg-red-600/20 border-b border-red-500/40 px-6 py-3 text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-red-300">
            Security Notice: Temporary password active — you must update your password below before accessing ERP modules.
          </p>
        </div>
      )}
      {children}
    </div>
  );
}
