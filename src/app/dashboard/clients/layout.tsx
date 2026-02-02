// src/app/dashboard/clients/layout.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isManagerOrAdmin } from "@/lib/rbac";
import React from "react";
import { recordAudit } from "@/lib/audit";
import { UserRole } from "@prisma/client";

const Clientslayout = async ({ children }: { children: React.ReactNode }) => {
  const session = await auth();
  const user = session?.user;
  const role = user?.role;

  // TACTICAL CHECK: Verify clearance level
  if (!role || !isManagerOrAdmin(role)) {
    // 🛡️ TACTICAL LOG: Record the unauthorized attempt
    if (user?.id) {
      await recordAudit(
        user.id,
        (role as UserRole) || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "CLIENT_SECTOR",
        `Unauthorized role attempted to access Client Management sector.`
      );
    }

    // Immediate extraction
    redirect("/unauthorized");
  }

  return <>{children}</>;
};

export default Clientslayout;