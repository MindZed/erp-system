import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { recordAudit } from "@/lib/audit";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const user = session?.user;

  // TACTICAL CHECK: Verify ADMIN clearance
  if (user?.role !== UserRole.ADMIN) {
    // 2. TACTICAL LOG: Record the breach attempt if a user ID exists
    if (user?.id) {
      await recordAudit(
        user.id,
        user.role || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "ADMIN_SECTOR",
        `User attempted to breach the Admin Layout Perimeter.`
      );
    }
    // Immediate extraction to Unauthorized sector
    redirect("/unauthorized");
  }

  return <>{children}</>;
}