"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createDependency(data: {
  projectId: string;
  name: string;
  provider?: string;
  cost: number;
  purchaseDate?: string;
  nextRenewalDate?: string;
  notes?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Unauthorized" };

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    return { success: false, message: "Unauthorized role" };
  }

  try {
    const dependency = await prisma.externalDependency.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        provider: data.provider,
        cost: data.cost,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        nextRenewalDate: data.nextRenewalDate ? new Date(data.nextRenewalDate) : null,
        notes: data.notes,
      },
    });
    
    revalidatePath(`/dashboard/projects/${data.projectId}`);
    return { success: true, message: "Dependency tracked successfully", dependency };
  } catch (error) {
    return { success: false, message: "Failed to track dependency" };
  }
}

export async function deleteDependency(id: string, projectId: string) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Unauthorized" };

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    return { success: false, message: "Unauthorized role" };
  }

  try {
    await prisma.externalDependency.delete({ where: { id } });
    revalidatePath(`/dashboard/projects/${projectId}`);
    return { success: true, message: "Dependency removed" };
  } catch (error) {
    return { success: false, message: "Failed to remove dependency" };
  }
}
