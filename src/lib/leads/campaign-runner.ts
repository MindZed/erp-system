import prisma from "@/lib/prisma";
import {
  CampaignLeadStatus,
  CampaignStatus,
  ConsentStatus,
  LeadActivityType,
  LeadStatus,
} from "@prisma/client";
import { getWhatsAppSocket } from "@/lib/whatsapp/wa-client";
import { sendLeadOutreachEmail } from "@/lib/mail";
import { getLeadTargetContacts } from "@/lib/leads/contact-parser";
import { pusherServer } from "@/lib/pusher";

const DAILY_HARD_CAP = 20;

export interface CampaignRunnerResult {
  processed: number;
  sent: number;
  completed: number;
  unsubscribed: number;
  skippedQuota: number;
  skippedUnavailable: number;
  errors: Array<{ campaignLeadId: string; leadId: string; reason: string }>;
  remainingQuota: {
    email: number;
    whatsapp: number;
  };
}

function getTodayUtcDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function renderTemplateVariables(
  template: string,
  lead: {
    firstName: string;
    lastName: string | null;
    email: string | null;
    companyName: string | null;
    designation: string | null;
    category?: { name: string } | null;
  }
): string {
  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(" ").trim();
  const replacements: Record<string, string> = {
    firstName: lead.firstName || "there",
    lastName: lead.lastName || "",
    fullName: fullName || lead.firstName || "there",
    companyName: lead.companyName || "your organization",
    designation: lead.designation || "",
    email: lead.email || "",
    category: lead.category?.name || "",
  };

  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    return key in replacements ? replacements[key]! : match;
  });
}

async function incrementCounter(channel: "WHATSAPP" | "EMAIL") {
  const today = getTodayUtcDate();
  await prisma.dailyOutreachCounter.upsert({
    where: { date_channel: { date: today, channel } },
    update: { count: { increment: 1 } },
    create: { date: today, channel, count: 1 },
  });
}

/**
 * Processes due CampaignLead steps across all ACTIVE campaigns while enforcing
 * daily hard caps (20/day per channel), opt-out suppression, and 2-way CRM logging.
 */
export async function processPendingCampaignSteps(
  triggeredByUserId?: string | null
): Promise<CampaignRunnerResult> {
  const now = new Date();
  const today = getTodayUtcDate();

  const [waCounter, emailCounter] = await Promise.all([
    prisma.dailyOutreachCounter.findUnique({
      where: { date_channel: { date: today, channel: "WHATSAPP" } },
    }),
    prisma.dailyOutreachCounter.findUnique({
      where: { date_channel: { date: today, channel: "EMAIL" } },
    }),
  ]);

  let waRemaining = Math.max(0, DAILY_HARD_CAP - (waCounter?.count || 0));
  let emailRemaining = Math.max(0, DAILY_HARD_CAP - (emailCounter?.count || 0));

  // Suppress opted-out leads still queued in active campaigns
  const unsubResult = await prisma.campaignLead.updateMany({
    where: {
      status: { in: [CampaignLeadStatus.PENDING, CampaignLeadStatus.IN_PROGRESS] },
      lead: {
        OR: [
          { consentStatus: ConsentStatus.OPTED_OUT },
          { status: LeadStatus.ARCHIVED },
        ],
      },
    },
    data: { status: CampaignLeadStatus.UNSUBSCRIBED, nextSendAt: null },
  });

  const dueQueue = await prisma.campaignLead.findMany({
    where: {
      campaign: {
        status: CampaignStatus.ACTIVE,
        steps: { some: {} },
      },
      status: { in: [CampaignLeadStatus.PENDING, CampaignLeadStatus.IN_PROGRESS] },
      OR: [{ nextSendAt: null }, { nextSendAt: { lte: now } }],
      lead: {
        consentStatus: { not: ConsentStatus.OPTED_OUT },
        status: { notIn: [LeadStatus.ARCHIVED, LeadStatus.LOST] },
      },
    },
    include: {
      campaign: {
        include: {
          steps: { orderBy: { stepOrder: "asc" } },
        },
      },
      lead: {
        include: { category: true },
      },
    },
    orderBy: [{ nextSendAt: "asc" }, { createdAt: "asc" }],
    take: 40,
  });

  const result: CampaignRunnerResult = {
    processed: dueQueue.length,
    sent: 0,
    completed: 0,
    unsubscribed: unsubResult.count,
    skippedQuota: 0,
    skippedUnavailable: 0,
    errors: [],
    remainingQuota: {
      email: emailRemaining,
      whatsapp: waRemaining,
    },
  };

  for (const item of dueQueue) {
    const steps = item.campaign.steps;
    const nextStep = steps.find((s) => s.stepOrder > item.currentStepOrder);

    if (!nextStep) {
      await prisma.campaignLead.update({
        where: { id: item.id },
        data: { status: CampaignLeadStatus.COMPLETED, nextSendAt: null },
      });
      result.completed++;
      continue;
    }

    const channel = nextStep.channel.toUpperCase();
    const contacts = getLeadTargetContacts(item.lead);
    const fullName = `${item.lead.firstName} ${item.lead.lastName || ""}`.trim();

    if (channel === "EMAIL") {
      if (emailRemaining <= 0) {
        result.skippedQuota++;
        continue;
      }
      if (!contacts.primaryEmail) {
        result.skippedUnavailable++;
        result.errors.push({
          campaignLeadId: item.id,
          leadId: item.leadId,
          reason: "Missing valid lead email address",
        });
        continue;
      }

      const rawBody =
        nextStep.useLeadContent && item.lead.emailContent?.trim()
          ? item.lead.emailContent.trim()
          : nextStep.body;
      const body = renderTemplateVariables(rawBody, item.lead);
      const subject = renderTemplateVariables(
        nextStep.subject?.trim() ||
          `${item.campaign.name} — Opportunity for ${item.lead.companyName || item.lead.firstName}`,
        item.lead
      );

      const mailRes = await sendLeadOutreachEmail({
        to: contacts.primaryEmail,
        cc: contacts.alternateEmails.length > 0 ? contacts.alternateEmails : undefined,
        subject,
        body,
        leadName: fullName,
      });

      if (!mailRes.success) {
        result.errors.push({
          campaignLeadId: item.id,
          leadId: item.leadId,
          reason: mailRes.error || "Email dispatch failed",
        });
        continue;
      }

      emailRemaining--;

      const followingStep = steps.find((s) => s.stepOrder > nextStep.stepOrder);
      const nextSendAt = followingStep
        ? new Date(
            Date.now() +
              (followingStep.delayDays * 24 + followingStep.delayHours) * 60 * 60 * 1000
          )
        : null;

      const leadMsg = await prisma.$transaction(async (tx) => {
        const msg = await tx.leadMessage.create({
          data: {
            leadId: item.leadId,
            channel: "EMAIL",
            direction: "OUTBOUND",
            sender: "hello@mindzed.tech",
            recipient: contacts.allEmails.join(", "),
            subject,
            body,
            status: "SENT",
            metadata: JSON.stringify({
              campaignId: item.campaignId,
              stepOrder: nextStep.stepOrder,
              resendMessageId: mailRes.messageId,
              automated: true,
              triggeredByUserId: triggeredByUserId || null,
            }),
          },
        });

        await tx.leadActivity.create({
          data: {
            leadId: item.leadId,
            type: LeadActivityType.EMAIL_SENT,
            title: `Campaign "${item.campaign.name}" Step ${nextStep.stepOrder} (Email)`,
            description: body.length > 150 ? body.slice(0, 150) + "..." : body,
            performedById: triggeredByUserId || null,
            scoreImpact: 5,
          },
        });

        await tx.lead.update({
          where: { id: item.leadId },
          data: {
            status: item.lead.status === LeadStatus.NEW ? LeadStatus.CONTACTED : item.lead.status,
            score: { increment: 5 },
            lastScoredAt: new Date(),
          },
        });

        await tx.campaign.update({
          where: { id: item.campaignId },
          data: { totalSent: { increment: 1 } },
        });

        await tx.campaignLead.update({
          where: { id: item.id },
          data: {
            currentStepOrder: nextStep.stepOrder,
            lastSentAt: new Date(),
            nextSendAt,
            status: followingStep
              ? CampaignLeadStatus.IN_PROGRESS
              : CampaignLeadStatus.COMPLETED,
          },
        });

        return msg;
      });

      await incrementCounter("EMAIL");
      result.sent++;
      if (!followingStep) result.completed++;

      try {
        await pusherServer.trigger(`lead-${item.leadId}`, "new-message", {
          id: leadMsg.id,
          leadId: item.leadId,
          channel: "EMAIL",
          direction: "OUTBOUND",
          sender: leadMsg.sender,
          recipient: leadMsg.recipient,
          subject: leadMsg.subject,
          body: leadMsg.body,
          status: leadMsg.status,
          createdAt: leadMsg.createdAt.toISOString(),
        });
      } catch {
        // Non-blocking realtime broadcast
      }
    } else if (channel === "WHATSAPP") {
      if (waRemaining <= 0) {
        result.skippedQuota++;
        continue;
      }

      const sock = getWhatsAppSocket();
      const targetJid = contacts.whatsAppJid;
      if (!sock || !targetJid) {
        result.skippedUnavailable++;
        result.errors.push({
          campaignLeadId: item.id,
          leadId: item.leadId,
          reason: !sock
            ? "WhatsApp socket disconnected"
            : "Missing valid mobile WhatsApp number",
        });
        continue;
      }

      const rawBody =
        nextStep.useLeadContent && item.lead.whatsappMessage?.trim()
          ? item.lead.whatsappMessage.trim()
          : nextStep.body;
      const body = renderTemplateVariables(rawBody, item.lead);

      try {
        const sentWa = await sock.sendMessage(targetJid, { text: body });
        waRemaining--;

        const followingStep = steps.find((s) => s.stepOrder > nextStep.stepOrder);
        const nextSendAt = followingStep
          ? new Date(
              Date.now() +
                (followingStep.delayDays * 24 + followingStep.delayHours) * 60 * 60 * 1000
            )
          : null;

        const leadMsg = await prisma.$transaction(async (tx) => {
          const msg = await tx.leadMessage.create({
            data: {
              leadId: item.leadId,
              channel: "WHATSAPP",
              direction: "OUTBOUND",
              sender: "MindZed Outbound",
              recipient: targetJid,
              body,
              status: "SENT",
              metadata: JSON.stringify({
                campaignId: item.campaignId,
                stepOrder: nextStep.stepOrder,
                messageId: sentWa?.key?.id,
                automated: true,
                triggeredByUserId: triggeredByUserId || null,
              }),
            },
          });

          await tx.leadActivity.create({
            data: {
              leadId: item.leadId,
              type: LeadActivityType.WHATSAPP_SENT,
              title: `Campaign "${item.campaign.name}" Step ${nextStep.stepOrder} (WhatsApp)`,
              description: body.length > 150 ? body.slice(0, 150) + "..." : body,
              performedById: triggeredByUserId || null,
              scoreImpact: 5,
            },
          });

          await tx.lead.update({
            where: { id: item.leadId },
            data: {
              status: item.lead.status === LeadStatus.NEW ? LeadStatus.CONTACTED : item.lead.status,
              score: { increment: 5 },
              lastScoredAt: new Date(),
            },
          });

          await tx.campaign.update({
            where: { id: item.campaignId },
            data: { totalSent: { increment: 1 } },
          });

          await tx.campaignLead.update({
            where: { id: item.id },
            data: {
              currentStepOrder: nextStep.stepOrder,
              lastSentAt: new Date(),
              nextSendAt,
              status: followingStep
                ? CampaignLeadStatus.IN_PROGRESS
                : CampaignLeadStatus.COMPLETED,
            },
          });

          return msg;
        });

        await incrementCounter("WHATSAPP");
        result.sent++;
        if (!followingStep) result.completed++;

        try {
          await pusherServer.trigger(`lead-${item.leadId}`, "new-message", {
            id: leadMsg.id,
            leadId: item.leadId,
            channel: "WHATSAPP",
            direction: "OUTBOUND",
            sender: leadMsg.sender,
            recipient: leadMsg.recipient,
            body: leadMsg.body,
            status: leadMsg.status,
            createdAt: leadMsg.createdAt.toISOString(),
          });
        } catch {
          // Non-blocking realtime broadcast
        }
      } catch (err: any) {
        result.errors.push({
          campaignLeadId: item.id,
          leadId: item.leadId,
          reason: err?.message || "WhatsApp socket error",
        });
      }
    } else {
      result.skippedUnavailable++;
    }
  }

  result.remainingQuota = {
    email: emailRemaining,
    whatsapp: waRemaining,
  };

  return result;
}
