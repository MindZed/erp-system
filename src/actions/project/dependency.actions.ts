"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { dependencySchema } from "@/lib/validations/schemas";
import { convertCurrencyToBase, parseFxRates } from "@/lib/currency";

export async function createDependency(data: {
  projectId: string;
  name: string;
  provider?: string;
  cost: number;
  currency?: string;
  billingCycle?: "ONE_TIME" | "MONTHLY" | "YEARLY";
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

  const parsed = dependencySchema.safeParse({
    ...data,
    currency: data.currency || "USD",
    billingCycle: data.billingCycle || "ONE_TIME",
  });

  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid dependency data." };
  }

  try {
    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      parsed.data.cost,
      parsed.data.currency,
      fxRates
    );

    const dependency = await prisma.externalDependency.create({
      data: {
        projectId: parsed.data.projectId,
        name: parsed.data.name,
        provider: parsed.data.provider || null,
        cost: parsed.data.cost,
        currency: parsed.data.currency,
        exchangeRateToBase,
        baseCost: baseAmount,
        billingCycle: parsed.data.billingCycle,
        purchaseDate: parsed.data.purchaseDate ? new Date(parsed.data.purchaseDate) : null,
        nextRenewalDate: parsed.data.nextRenewalDate ? new Date(parsed.data.nextRenewalDate) : null,
        notes: parsed.data.notes || null,
      },
    });

    revalidatePath(`/dashboard/projects/${parsed.data.projectId}`);
    revalidatePath("/dashboard/billing/expenses");
    return { success: true, message: "Dependency tracked successfully", dependency };
  } catch (error) {
    console.error("CREATE_DEPENDENCY_ERROR", error);
    return { success: false, message: "Failed to track dependency" };
  }
}

/**
 * Non-destructive soft-archive of a project dependency.
 */
export async function deleteDependency(id: string, projectId: string) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Unauthorized" };

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    return { success: false, message: "Unauthorized role" };
  }

  try {
    await prisma.externalDependency.update({
      where: { id },
      data: { isArchived: true, archivedAt: new Date() },
    });
    revalidatePath(`/dashboard/projects/${projectId}`);
    revalidatePath("/dashboard/billing/expenses");
    return { success: true, message: "Dependency archived" };
  } catch (error) {
    return { success: false, message: "Failed to archive dependency" };
  }
}
