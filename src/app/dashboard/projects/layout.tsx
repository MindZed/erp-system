// src/app/dashboard/projects/layout.tsx

import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import React from "react";

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // TACTICAL CHECK: Verify session and role existence
  const role = session?.user?.role;

  // In this sector, all authenticated roles are currently permitted.
  // We check for !role to catch unauthenticated or corrupted sessions.
  if (!session || !role) {
    // Immediate extraction to the Unauthorized sector
    redirect("/unauthorized");
  }

  return <>{children}</>;
}