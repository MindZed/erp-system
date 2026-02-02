"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

/**
 * Fetches audit logs with complex filtering:
 * 1. Category: PROJECT_, USER_, CLIENT_
 * 2. Action Type: CREATE, UPDATE, DELETE, ARCHIVE, RESTORE
 * 3. Search: String match on details or user name
 */
export async function getAuditLogs(
  category?: string,
  actionType?: string,
  search?: string
) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userRole = (session.user as any).role;
  if (userRole !== UserRole.ADMIN) redirect("/dashboard");

  try {
    const where: any = {};

    // 1. Filter by Category (e.g., "PROJECT_")
    if (category && category !== "ALL") {
      where.action = { startsWith: category };
    }

    // 2. Filter by Action Type (e.g., "UPDATE")
    if (actionType && actionType !== "ALL") {
      if (category && category !== "ALL") {
        // Combined filter: "PROJECT_UPDATE"
        where.action = category + actionType;
      } else {
        // Global type filter: Ends with "UPDATE"
        where.action = { endsWith: actionType };
      }
    }

    // 3. Search by Text (matches details OR the name of the user who did it)
    if (search) {
      where.AND = [
        ...(where.action ? [{ action: where.action }] : []),
        {
          OR: [
            { details: { contains: search, mode: "insensitive" } },
            { user: { name: { contains: search, mode: "insensitive" } } },
          ],
        },
      ];
      // Note: We move the action filter inside AND if OR is used to keep query logic clean
      delete where.action; 
    }

    return await prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: { timestamp: "desc" },
      take: 200, // Safety limit
    });
  } catch (error) {
    console.error("FETCH_AUDIT_LOGS_ERROR:", error);
    return [];
  }
}

/**
 * Wipes the audit log table.
 * Restricted to ADMIN only.
 * Leaves one final log entry to identify who cleared the history.
 */
export async function clearAllAuditLogs() {
  const session = await auth();
  const userId = session?.user?.id;
  const userRole = (session?.user as any)?.role;

  if (userRole !== UserRole.ADMIN) {
    throw new Error("Unauthorized: Only Admins can clear logs.");
  }

  try {
    // 1. Delete all existing logs
    await prisma.auditLog.deleteMany({});

    // 2. Create the "Last Witness" log so the wipe itself is tracked
    await prisma.auditLog.create({
      data: {
        userId: userId as string,
        userRole: UserRole.ADMIN,
        action: "SYSTEM_LOGS_CLEARED",
        targetId: "SYSTEM",
        details: "The administrator permanently cleared all system audit logs.",
      },
    });

    revalidatePath("/dashboard/admin/logs");
    return { success: true };
  } catch (error) {
    console.error("CLEAR_LOGS_ERROR", error);
    return { success: false };
  }
}