"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

export async function getAgencySettings() {
  const settings = await prisma.agencySettings.findFirst();
  return settings;
}

export async function upsertAgencySettings(data: {
  companyName: string;
  address?: string;
  taxId?: string;
  bankDetails?: string;
  termsAndConditions?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Unauthorized" };

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN) {
    return { success: false, message: "Only Admins can update Agency Settings." };
  }

  try {
    const existing = await prisma.agencySettings.findFirst();
    let settings;
    if (existing) {
      settings = await prisma.agencySettings.update({
        where: { id: existing.id },
        data,
      });
    } else {
      settings = await prisma.agencySettings.create({
        data,
      });
    }
    return { success: true, message: "Settings saved successfully.", settings };
  } catch (error) {
    console.error("Failed to save agency settings:", error);
    return { success: false, message: "Database error saving settings." };
  }
}
