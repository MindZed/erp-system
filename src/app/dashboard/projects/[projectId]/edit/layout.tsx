// src/dashboard/projects/[projectId]/edit/layout.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isManagerOrAdmin } from "@/lib/rbac";

export default async function ProjectEditLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = session?.user?.role;

  // TACTICAL CHECK: Only Managers and Admins have permission to modify project parameters
  if (!role || !isManagerOrAdmin(role)) {
    // Immediate extraction to the Unauthorized sector
    redirect("/unauthorized");
  }

  return <>{children}</>;
}