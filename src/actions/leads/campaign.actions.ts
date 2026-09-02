"use server";

import prisma from "@/lib/prisma";
import { UserRole, CampaignType, CampaignStatus } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

const checkManagerAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    throw new Error("Unauthorized: Campaign management requires Manager or Admin access.");
  }
  return user;
};

export async function getCampaigns() {
  await checkManagerAuth();
  return prisma.campaign.findMany({
    include: {
      steps: { orderBy: { stepOrder: "asc" } },
      _count: { select: { campaignLeads: true } }
    },
    orderBy: { createdAt: "desc" }
  });
}

export async function createCampaign(data: {
  name: string;
  description?: string;
  type: CampaignType;
  categoryId?: string;
}) {
  const user = await checkManagerAuth();

  const campaign = await prisma.campaign.create({
    data: {
      name: data.name,
      description: data.description || null,
      type: data.type,
      categoryId: data.categoryId || null,
      status: CampaignStatus.DRAFT,
      createdById: user.id,
    }
  });

  revalidatePath("/dashboard/leads/campaigns");
  return campaign;
}

export async function updateCampaignStatus(id: string, status: CampaignStatus) {
  await checkManagerAuth();

  const campaign = await prisma.campaign.update({
    where: { id },
    data: { status }
  });

  revalidatePath("/dashboard/leads/campaigns");
  return campaign;
}

export async function deleteCampaign(id: string) {
  await checkManagerAuth();

  await prisma.campaign.delete({ where: { id } });
  revalidatePath("/dashboard/leads/campaigns");
  return { success: true };
}
