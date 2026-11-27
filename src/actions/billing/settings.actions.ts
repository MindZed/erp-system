"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { agencySettingsSchema } from "@/lib/validations/schemas";
import { getCachedValue, invalidateAgencySettingsCache } from "@/lib/perf-cache";

export async function getAgencySettings() {
  return getCachedValue("agency:settings", 60_000, () =>
    prisma.agencySettings.findFirst()
  );
}

export async function upsertAgencySettings(data: {
  companyName: string;
  address?: string;
  taxId?: string;
  bankDetails?: string;
  intlBankDetails?: string;
  termsAndConditions?: string;
  defaultCurrency?: string;
  fxRates?: Record<string, number>;
}) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Unauthorized" };

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN) {
    return { success: false, message: "Only Admins can update Agency Settings." };
  }

  const parsed = agencySettingsSchema.safeParse({
    ...data,
    defaultCurrency: data.defaultCurrency || "INR",
  });

  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid settings payload." };
  }

  try {
    const existing = await prisma.agencySettings.findFirst();
    const payload = {
      companyName: parsed.data.companyName,
      address: parsed.data.address || null,
      taxId: parsed.data.taxId || null,
      bankDetails: parsed.data.bankDetails || null,
      intlBankDetails: parsed.data.intlBankDetails || null,
      termsAndConditions: parsed.data.termsAndConditions || null,
      defaultCurrency: parsed.data.defaultCurrency,
      fxRates: parsed.data.fxRates ? JSON.stringify(parsed.data.fxRates) : existing?.fxRates || null,
    };

    const settings = existing
      ? await prisma.agencySettings.update({
          where: { id: existing.id },
          data: payload,
        })
      : await prisma.agencySettings.create({
          data: payload,
        });

    invalidateAgencySettingsCache();
    revalidatePath("/dashboard/billing");
    revalidatePath("/dashboard/billing/expenses");
    return { success: true, message: "Settings saved successfully.", settings };
  } catch (error) {
    console.error("Failed to save agency settings:", error);
    return { success: false, message: "Database error saving settings." };
  }
}
