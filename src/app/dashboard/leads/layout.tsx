import { ReactNode } from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isManagerOrAdmin } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { UserRole } from "@prisma/client";

export default async function LeadsLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const user = session?.user;
  const role = user?.role;

  if (!role || !isManagerOrAdmin(role)) {
    if (user?.id) {
      await recordAudit(
        user.id,
        (role as UserRole) || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "LEAD_CRM_SECTOR",
        `Unauthorized role attempted to access Lead Management / Campaigns sector.`
      );
    }
    redirect("/unauthorized");
  }

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {children}
    </div>
  );
}
