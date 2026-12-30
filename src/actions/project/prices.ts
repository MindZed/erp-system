"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { billablePrice } from "@/lib/planner/plan";

const input = z.array(z.object({
  id: z.string().min(1),
  updatedAt: z.iso.datetime(),
  price: billablePrice,
})).min(1).max(500);

export async function saveTaskPrices(projectId: string, changes: z.infer<typeof input>) {
  const user = (await auth())?.user;
  if (!user?.id || !["MANAGER", "ADMIN"].includes(user.role) || !projectId || typeof projectId !== "string")
    return "Admin or project manager required.";
  const userId = user.id;
  const parsed = input.safeParse(changes);
  if (!parsed.success || new Set(changes.map(c => c.id)).size !== changes.length)
    return "Check prices and save up to 500 changes at once.";
  try {
    await prisma.$transaction(async tx => {
      const admin = user.role === "ADMIN";
      await tx.user.findFirstOrThrow({
        where: { id: userId, isActive: true, mustChangePassword: false,
          role: admin ? "ADMIN" : { in: ["MANAGER", "ADMIN"] } },
        select: { id: true },
      });
      const project = await tx.project.findFirstOrThrow({
        where: { id: projectId, isArchived: false, deletedAt: null, status: { not: "CANCELLED" },
          ...(!admin && { managerId: userId }) },
        select: { currency: true },
      });
      const tasks = await tx.task.findMany({
        where: { projectId, id: { in: changes.map(c => c.id) }, isArchived: false, invoiceId: null },
        select: { id: true, price: true, updatedAt: true },
      });
      const edits = parsed.data.map(c => {
        const old = tasks.find(t => t.id === c.id);
        if (!old || old.updatedAt.toISOString() !== c.updatedAt) throw Error("Stale task");
        return { ...c, previous: old.price };
      });
      for (const edit of edits) {
        await tx.task.update({
          where: { id: edit.id, projectId, invoiceId: null, isArchived: false, updatedAt: edit.updatedAt },
          data: { price: edit.price },
        });
      }
      await tx.auditLog.create({ data: {
        userId, userNameAtTime: user.name, userRole: user.role, action: "SET_TASK_PRICES",
        targetId: projectId, details: JSON.stringify({ currency: project.currency, edits }),
      } });
    }, { isolationLevel: "Serializable", timeout: 20000 });
  } catch {
    return "No prices saved. Refresh to check task changes, billing status and permissions.";
  }
  revalidatePath("/dashboard/projects/" + projectId);
  revalidatePath("/dashboard/billing", "layout");
  return null;
}
