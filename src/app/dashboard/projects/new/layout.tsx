// src/app/dashboard/projects/new/layout.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isManagerOrAdmin } from "@/lib/rbac";

export default async function NewProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = session?.user?.role;

  // TACTICAL CHECK: Only Managers and Admins can access the creation chamber
  if (!role || !isManagerOrAdmin(role)) {
    redirect("/unauthorized");
  }

  return <>{children}</>;
}