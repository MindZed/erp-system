// src/actions/admin/audit.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit";

const checkAdminAuth = async () => {
  const session = await auth();
  const user = session?.user;
  const role = (user as any)?.role;

  if (!user || role !== UserRole.ADMIN) {
    if (!user) redirect("/login");
    redirect("/unauthorized");
  }
  return { id: user.id!, role: role as UserRole };
};

export async function getAuditLogs(category?: string, actionType?: string, search?: string) {
  await checkAdminAuth();
  try {
    const where: any = {
      NOT: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SECURITY_LOGS_CLEARED" },
      ]
    };
    if (category && category !== "ALL") where.action = { ...where.action, startsWith: category };
    if (actionType && actionType !== "ALL") {
      if (category && category !== "ALL") where.action = category + actionType;
      else where.action = { ...where.action, endsWith: actionType };
    }
    if (search) {
      where.AND = [{
        OR: [
          { details: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } },
        ],
      }];
    }
    return await prisma.auditLog.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { timestamp: "desc" },
      take: 200, 
    });
  } catch (error) {
    console.error("FETCH_AUDIT_LOGS_ERROR:", error);
    return [];
  }
}

export async function getSecurityTrails(type: string = "ALL", action: string = "ALL", query: string = "") {
  await checkAdminAuth();
  try {
    // 1. Always restrict to security-related actions
    const baseSecurityFilter = {
      OR: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SYSTEM_LOGS_CLEARED" },
        { action: "SECURITY_LOGS_CLEARED" }
      ]
    };

    const where: any = { AND: [baseSecurityFilter] };

    // 2. Add Tab Filter
    if (type !== "ALL") {
      where.AND.push({ action: { startsWith: type } });
    }

    // 3. Add Dropdown Action Filter
    if (action !== "ALL") {
       if (type !== "ALL") where.AND.push({ action: type + action });
       else where.AND.push({ action: { contains: action } });
    }

    // 4. Add Search Query
    if (query) {
      where.AND.push({
        OR: [
          { details: { contains: query, mode: "insensitive" } },
          { user: { name: { contains: query, mode: "insensitive" } } },
          { user: { email: { contains: query, mode: "insensitive" } } },
        ],
      });
    }

    return await prisma.auditLog.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { timestamp: "desc" },
      take: 200,
    });
  } catch (error) {
    console.error("FETCH_SECURITY_TRAILS_ERROR:", error);
    return [];
  }
}

export async function clearAllAuditLogs(logType: "AUDIT" | "SECURITY" | "ALL" = "ALL") {
  try {
    const currentAdmin = await checkAdminAuth();
    
    let deleteWhere: any = {};
    const securityPrefixes = [
      { action: { startsWith: "AUTH_" } },
      { action: { startsWith: "SECURITY_" } },
      { action: { startsWith: "PASSWORD_" } },
      { action: "SECURITY_LOGS_CLEARED" }
    ];

    if (logType === "SECURITY") {
      deleteWhere = { OR: securityPrefixes };
    } else if (logType === "AUDIT") {
      deleteWhere = { NOT: { OR: securityPrefixes } };
    }

    await prisma.auditLog.deleteMany({ where: deleteWhere });
    
    const actionName = logType === "SECURITY" ? "SECURITY_LOGS_CLEARED" : "SYSTEM_LOGS_CLEARED";
    const detailsText = logType === "SECURITY" 
      ? "The administrator permanently cleared all security logs."
      : "The administrator permanently cleared all system audit logs.";

    await recordAudit(currentAdmin.id, currentAdmin.role, actionName, "SYSTEM", detailsText);
    
    revalidatePath("/dashboard/admin/logs");
    revalidatePath("/dashboard/admin/security");
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    return { success: false };
  }
}