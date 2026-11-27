"use server";

import prisma from "@/lib/prisma";
import { UserRole, CampaignType, CampaignStatus, CampaignLeadStatus, ConsentStatus, LeadStatus } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { processPendingCampaignSteps } from "@/lib/leads/campaign-runner";
import { recordAudit } from "@/lib/audit";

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

export async function addCampaignStep(data: {
  campaignId: string;
  channel: "EMAIL" | "WHATSAPP";
  delayDays?: number;
  delayHours?: number;
  subject?: string;
  body: string;
  useLeadContent?: boolean;
}) {
  await checkManagerAuth();

  const existing = await prisma.campaignStep.findMany({
    where: { campaignId: data.campaignId },
    orderBy: { stepOrder: "desc" },
    take: 1,
  });

  const nextOrder = (existing[0]?.stepOrder || 0) + 1;

  const step = await prisma.campaignStep.create({
    data: {
      campaignId: data.campaignId,
      stepOrder: nextOrder,
      channel: data.channel,
      delayDays: Math.max(0, Number(data.delayDays || 0)),
      delayHours: Math.max(0, Number(data.delayHours || 0)),
      subject: data.subject?.trim() || null,
      body: data.body.trim(),
      useLeadContent: Boolean(data.useLeadContent),
    },
  });

  revalidatePath("/dashboard/leads/campaigns");
  return step;
}

export async function enrollCategoryInCampaign(campaignId: string, categoryId?: string | null) {
  const user = await checkManagerAuth();

  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found");

  const targetCategoryId = categoryId ?? campaign.categoryId;

  const eligibleLeads = await prisma.lead.findMany({
    where: {
      ...(targetCategoryId ? { categoryId: targetCategoryId } : {}),
      consentStatus: { not: ConsentStatus.OPTED_OUT },
      status: { notIn: [LeadStatus.ARCHIVED, LeadStatus.LOST, LeadStatus.WON] },
    },
    select: { id: true },
  });

  if (eligibleLeads.length === 0) {
    return { enrolled: 0 };
  }

  const created = await prisma.campaignLead.createMany({
    data: eligibleLeads.map((l) => ({
      campaignId,
      leadId: l.id,
      currentStepOrder: 0,
      status: CampaignLeadStatus.PENDING,
      nextSendAt: new Date(),
    })),
    skipDuplicates: true,
  });

  if (created.count > 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { totalLeads: { increment: created.count } },
    });
  }

  await recordAudit(
    user.id,
    user.role,
    "CAMPAIGN_ENROLL",
    campaignId,
    `Enrolled ${created.count} eligible leads into campaign "${campaign.name}".`
  );

  revalidatePath("/dashboard/leads/campaigns");
  return { enrolled: created.count };
}

export async function runDueCampaignStepsNow() {
  const user = await checkManagerAuth();
  const summary = await processPendingCampaignSteps(user.id);

  await recordAudit(
    user.id,
    user.role,
    "CAMPAIGN_RUNNER_MANUAL",
    "campaign-runner",
    `Manual trigger: processed ${summary.processed}, sent ${summary.sent}, completed ${summary.completed}, skippedQuota ${summary.skippedQuota}.`
  );

  revalidatePath("/dashboard/leads/campaigns");
  revalidatePath("/dashboard/leads");
  return summary;
}
