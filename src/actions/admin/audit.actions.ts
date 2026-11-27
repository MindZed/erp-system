// src/actions/admin/audit.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";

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

export async function getAuditLogs(
  category?: string,
  actionType?: string,
  search?: string,
  page: number = 1,
  pageSize: number = 50
) {
  await checkAdminAuth();
  try {
    const where: any = {
      NOT: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SECURITY_LOGS_CLEARED" },
      ],
    };
    if (category && category !== "ALL") where.action = { ...where.action, startsWith: category };
    if (actionType && actionType !== "ALL") {
      if (category && category !== "ALL") where.action = category + actionType;
      else where.action = { ...where.action, endsWith: actionType };
    }
    if (search) {
      where.AND = [
        {
          OR: [
            { details: { contains: search, mode: "insensitive" } },
            { user: { name: { contains: search, mode: "insensitive" } } },
          ],
        },
      ];
    }

    const skip = Math.max(0, (page - 1) * pageSize);
    return await prisma.auditLog.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { timestamp: "desc" },
      skip,
      take: pageSize,
    });
  } catch (error) {
    console.error("FETCH_AUDIT_LOGS_ERROR:", error);
    return [];
  }
}

export async function getAuditLogsCount(category?: string, actionType?: string, search?: string) {
  await checkAdminAuth();
  try {
    const where: any = {
      NOT: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SECURITY_LOGS_CLEARED" },
      ],
    };
    if (category && category !== "ALL") where.action = { ...where.action, startsWith: category };
    if (actionType && actionType !== "ALL") {
      if (category && category !== "ALL") where.action = category + actionType;
      else where.action = { ...where.action, endsWith: actionType };
    }
    if (search) {
      where.AND = [
        {
          OR: [
            { details: { contains: search, mode: "insensitive" } },
            { user: { name: { contains: search, mode: "insensitive" } } },
          ],
        },
      ];
    }
    return await prisma.auditLog.count({ where });
  } catch {
    return 0;
  }
}

export async function getSecurityTrails(
  type: string = "ALL",
  action: string = "ALL",
  query: string = "",
  page: number = 1,
  pageSize: number = 50
) {
  await checkAdminAuth();
  try {
    const baseSecurityFilter = {
      OR: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SYSTEM_LOGS_CLEARED" },
        { action: "SECURITY_LOGS_CLEARED" },
      ],
    };

    const where: any = { AND: [baseSecurityFilter] };

    if (type !== "ALL") {
      where.AND.push({ action: { startsWith: type } });
    }

    if (action !== "ALL") {
      if (type !== "ALL") where.AND.push({ action: type + action });
      else where.AND.push({ action: { contains: action } });
    }

    if (query) {
      where.AND.push({
        OR: [
          { details: { contains: query, mode: "insensitive" } },
          { user: { name: { contains: query, mode: "insensitive" } } },
          { user: { email: { contains: query, mode: "insensitive" } } },
        ],
      });
    }

    const skip = Math.max(0, (page - 1) * pageSize);
    return await prisma.auditLog.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { timestamp: "desc" },
      skip,
      take: pageSize,
    });
  } catch (error) {
    console.error("FETCH_SECURITY_TRAILS_ERROR:", error);
    return [];
  }
}

export async function getSecurityTrailsCount(type: string = "ALL", action: string = "ALL", query: string = "") {
  await checkAdminAuth();
  try {
    const baseSecurityFilter = {
      OR: [
        { action: { startsWith: "AUTH_" } },
        { action: { startsWith: "SECURITY_" } },
        { action: { startsWith: "PASSWORD_" } },
        { action: "SYSTEM_LOGS_CLEARED" },
        { action: "SECURITY_LOGS_CLEARED" },
      ],
    };
    const where: any = { AND: [baseSecurityFilter] };
    if (type !== "ALL") where.AND.push({ action: { startsWith: type } });
    if (action !== "ALL") {
      if (type !== "ALL") where.AND.push({ action: type + action });
      else where.AND.push({ action: { contains: action } });
    }
    if (query) {
      where.AND.push({
        OR: [
          { details: { contains: query, mode: "insensitive" } },
          { user: { name: { contains: query, mode: "insensitive" } } },
          { user: { email: { contains: query, mode: "insensitive" } } },
        ],
      });
    }
    return await prisma.auditLog.count({ where });
  } catch {
    return 0;
  }
}

export async function exportAuditLogsCsv(logType: "AUDIT" | "SECURITY" = "AUDIT"): Promise<string> {
  await checkAdminAuth();
  const securityFilter = {
    OR: [
      { action: { startsWith: "AUTH_" } },
      { action: { startsWith: "SECURITY_" } },
      { action: { startsWith: "PASSWORD_" } },
      { action: "SYSTEM_LOGS_CLEARED" },
      { action: "SECURITY_LOGS_CLEARED" },
    ],
  };

  const logs = await prisma.auditLog.findMany({
    where: logType === "SECURITY" ? securityFilter : { NOT: securityFilter },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { timestamp: "desc" },
    take: 2000,
  });

  const escapeCsv = (val: string | null | undefined) => {
    const str = (val ?? "").replace(/"/g, '""');
    return `"${str}"`;
  };

  const header = ["Timestamp", "Actor", "Email", "Role", "Action", "TargetId", "Details"].join(",");
  const rows = logs.map((l) =>
    [
      escapeCsv(new Date(l.timestamp).toISOString()),
      escapeCsv(l.user?.name || l.userNameAtTime || "SYSTEM"),
      escapeCsv(l.user?.email || ""),
      escapeCsv(l.userRole),
      escapeCsv(l.action),
      escapeCsv(l.targetId),
      escapeCsv(l.details),
    ].join(",")
  );

  return [header, ...rows].join("\n");
}
