"use server";

import { createHash } from "node:crypto";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function completePending(projectId: string, confirmation?: string) {
  const user = (await auth())?.user;
  if (!user?.id || user.role !== "ADMIN" || typeof projectId !== "string" || !projectId)
    throw Error("Admin workspace required");
  const userId = user.id;
  const result = await prisma.$transaction(async tx => {
    await tx.user.findFirstOrThrow({
      where: { id: userId, role: "ADMIN", isActive: true, mustChangePassword: false },
      select: { id: true },
    });
    const fields = { id: true, name: true, status: true, updatedAt: true };
    const project = await tx.project.findFirstOrThrow({
      where: { id: projectId, isArchived: false, deletedAt: null, status: { notIn: ["COMPLETED", "CANCELLED"] } },
      select: {
        name: true,
        tasks: {
          where: { status: "PENDING", isArchived: false },
          orderBy: { id: "asc" },
          select: { ...fields, subtasks: {
            where: { isArchived: false, status: { not: "COMPLETED" } },
            orderBy: { id: "asc" }, select: fields,
          } },
        },
      },
    });
    const token = createHash("sha256").update(JSON.stringify([projectId, project])).digest("hex");
    const tasks = project.tasks;
    const children = tasks.flatMap(t => t.subtasks);
    const preview = { token, project, count: children.length };
    if (confirmation !== token || !tasks.length) return { ...preview, done: false };

    const data = { status: "COMPLETED" as const, statusReason: "Admin bulk completion without deliverable check" };
    const sub = await tx.subtask.updateMany({
      where: { id: { in: children.map(s => s.id) }, isArchived: false, status: { not: "COMPLETED" } }, data,
    });
    const main = await tx.task.updateMany({
      where: { projectId, id: { in: tasks.map(t => t.id) }, status: "PENDING", isArchived: false }, data,
    });
    if (sub.count !== children.length || main.count !== tasks.length) throw Error("Selection changed");
    await tx.auditLog.create({ data: {
      userId, userRole: "ADMIN", userNameAtTime: user.name, targetId: projectId,
      action: "BULK_COMPLETE_PENDING", details: JSON.stringify({ override: data.statusReason, tasks }),
    } });
    return { ...preview, done: true };
  }, { isolationLevel: "Serializable" });
  if (result.done) {
    revalidatePath("/dashboard/projects", "layout");
    revalidatePath("/dashboard/billing");
  }
  return result;
}
