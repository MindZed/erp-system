"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { pusherServer } from "@/lib/pusher";
import { sendLeadOutreachEmail } from "@/lib/mail";
import { getWhatsAppSocket } from "@/lib/whatsapp/wa-client";
import { getLeadTargetContacts, cleanInboundEmailBody } from "@/lib/leads/contact-parser";
import { revalidatePath } from "next/cache";

const DAILY_HARD_CAP = 20;

const checkManagerAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    throw new Error("Unauthorized: Lead management requires Manager or Admin access.");
  }
  return user;
};

/**
 * Returns today's UTC midnight date for DailyOutreachCounter
 */
function getTodayDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Fetches daily outreach count and remaining quota for WhatsApp and Email
 */
export async function getDailyOutreachStats() {
  await checkManagerAuth();
  const today = getTodayDate();

  const [waRecord, emailRecord] = await Promise.all([
    prisma.dailyOutreachCounter.findUnique({
      where: { date_channel: { date: today, channel: "WHATSAPP" } },
    }),
    prisma.dailyOutreachCounter.findUnique({
      where: { date_channel: { date: today, channel: "EMAIL" } },
    }),
  ]);

  const waCount = waRecord?.count || 0;
  const emailCount = emailRecord?.count || 0;

  return {
    whatsapp: {
      count: waCount,
      limit: DAILY_HARD_CAP,
      remaining: Math.max(0, DAILY_HARD_CAP - waCount),
    },
    email: {
      count: emailCount,
      limit: DAILY_HARD_CAP,
      remaining: Math.max(0, DAILY_HARD_CAP - emailCount),
    },
  };
}

/**
 * Increments daily counter
 */
async function incrementDailyOutreach(channel: "WHATSAPP" | "EMAIL", amount = 1) {
  const today = getTodayDate();

  await prisma.dailyOutreachCounter.upsert({
    where: { date_channel: { date: today, channel } },
    update: { count: { increment: amount } },
    create: { date: today, channel, count: amount },
  });
}

/**
 * Fetches 2-way conversation message history for a lead
 */
export async function getLeadMessages(leadId: string) {
  await checkManagerAuth();

  return prisma.leadMessage.findMany({
    where: { leadId },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Sends a 1-on-1 WhatsApp message to a Lead
 */
export async function sendLeadWhatsAppMessage(leadId: string, customText?: string) {
  const user = await checkManagerAuth();

  // 1. Check daily cap
  const stats = await getDailyOutreachStats();
  if (stats.whatsapp.remaining <= 0) {
    throw new Error(
      `Daily WhatsApp outreach limit of ${DAILY_HARD_CAP} messages has been reached for today. Reset occurs at midnight.`
    );
  }

  // 2. Fetch Lead
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { category: true },
  });

  if (!lead) throw new Error("Lead not found");
  if (!lead.phone && !lead.whatsappLid) {
    throw new Error("Lead does not have a phone number or WhatsApp ID.");
  }

  let messageText = customText?.trim() || lead.whatsappMessage?.trim();
  if (!messageText && lead.customFields) {
    try {
      const cf = JSON.parse(lead.customFields);
      messageText = (
        cf["Custom WhatsApp Outreach Message"] ||
        cf["Custom WhatsApp"] ||
        cf["WhatsApp Message"] ||
        cf["whatsappMessage"] ||
        ""
      ).trim();
    } catch {}
  }

  if (!messageText) {
    throw new Error("No WhatsApp message body provided for this lead.");
  }

  // 3. Obtain WhatsApp socket
  const sock = getWhatsAppSocket();
  if (!sock) {
    throw new Error(
      "WhatsApp Client is not currently connected to the server. Please visit WhatsApp settings to scan or initialize the session."
    );
  }

  // 4. Resolve destination JID using Smart Contact Parser
  const contacts = getLeadTargetContacts(lead);
  const targetJid = contacts.whatsAppJid;

  if (!targetJid) {
    if (contacts.landlines.length > 0) {
      throw new Error(
        `Lead only has landline/STD numbers (${contacts.landlines.join(", ")}). WhatsApp requires a mobile number.`
      );
    }
    throw new Error("Lead does not have a valid mobile phone number or WhatsApp ID.");
  }

  console.log(`[Outbound-WA] Dispatching WhatsApp message to ${targetJid} (Mobile: ${contacts.displayPhone}) for lead ${lead.firstName}...`);

  try {
    const sentResult = await sock.sendMessage(targetJid, { text: messageText });

    // 5. Store in LeadMessage history
    const leadMessage = await prisma.leadMessage.create({
      data: {
        leadId: lead.id,
        channel: "WHATSAPP",
        direction: "OUTBOUND",
        sender: "MindZed Outbound",
        recipient: targetJid,
        body: messageText,
        status: "SENT",
        metadata: JSON.stringify({
          messageId: sentResult?.key?.id,
          targetJid,
          sentByUserId: user.id,
        }),
      },
    });

    // 6. Log activity & increment counter
    await Promise.all([
      incrementDailyOutreach("WHATSAPP", 1),
      prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          type: "WHATSAPP_SENT",
          title: "Outbound WhatsApp Message Sent",
          description: messageText.length > 150 ? messageText.substring(0, 150) + "..." : messageText,
          performedById: user.id,
          scoreImpact: 5,
        },
      }),
      prisma.lead.update({
        where: { id: lead.id },
        data: {
          status: lead.status === "NEW" ? "CONTACTED" : lead.status,
          score: { increment: 5 },
          lastScoredAt: new Date(),
        },
      }),
    ]);

    // 7. Trigger Pusher live event
    try {
      await pusherServer.trigger(`lead-${lead.id}`, "new-message", {
        id: leadMessage.id,
        leadId: lead.id,
        channel: "WHATSAPP",
        direction: "OUTBOUND",
        sender: leadMessage.sender,
        recipient: leadMessage.recipient,
        body: leadMessage.body,
        status: leadMessage.status,
        createdAt: leadMessage.createdAt.toISOString(),
      });
    } catch (e) {
      console.warn("[Outbound-WA] Pusher trigger warning:", e);
    }

    revalidatePath(`/dashboard/leads/${lead.id}`);
    revalidatePath("/dashboard/leads");
    return { success: true, message: leadMessage };
  } catch (err: any) {
    console.error("[Outbound-WA] Failed to send WhatsApp message:", err);
    throw new Error(`WhatsApp send failed: ${err.message || err}`);
  }
}

/**
 * Sends a 1-on-1 Outbound Email to a Lead
 */
export async function sendLeadEmailMessage(
  leadId: string,
  customSubject?: string,
  customBody?: string
) {
  const user = await checkManagerAuth();

  // 1. Check daily cap
  const stats = await getDailyOutreachStats();
  if (stats.email.remaining <= 0) {
    throw new Error(
      `Daily Email outreach limit of ${DAILY_HARD_CAP} emails has been reached for today. Reset occurs at midnight.`
    );
  }

  // 2. Fetch Lead
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { category: true },
  });

  if (!lead) throw new Error("Lead not found");

  const contacts = getLeadTargetContacts(lead);
  if (!contacts.primaryEmail) {
    throw new Error("Lead does not have a valid email address configured.");
  }

  let rawBody = customBody?.trim() || lead.emailContent?.trim();
  if (!rawBody && lead.customFields) {
    try {
      const cf = JSON.parse(lead.customFields);
      rawBody = (
        cf["Custom Outreach Email"] ||
        cf["Custom Email"] ||
        cf["Email Content"] ||
        cf["emailContent"] ||
        ""
      ).trim();
    } catch {}
  }

  if (!rawBody) {
    throw new Error("Email body content is required.");
  }

  let subject = customSubject?.trim();
  let body = rawBody;

  // If body starts with "Subject: ...", extract the subject line cleanly
  if (body.startsWith("Subject:")) {
    const parts = body.split(/\r?\n\r?\n/);
    if (!subject) {
      subject = parts[0].replace(/^Subject:\s*/i, "").trim();
    }
    body = parts.slice(1).join("\n\n").trim();
  }

  if (!subject) {
    subject = `MindZed Technologies - Opportunity for ${lead.companyName || lead.firstName}`;
  }

  console.log(
    `[Outbound-Email] Sending outreach email to ${contacts.primaryEmail} (CC: ${
      contacts.alternateEmails.join(", ") || "none"
    })...`
  );

  const mailResult = await sendLeadOutreachEmail({
    to: contacts.primaryEmail,
    cc: contacts.alternateEmails.length > 0 ? contacts.alternateEmails : undefined,
    subject,
    body,
    leadName: `${lead.firstName} ${lead.lastName || ""}`.trim(),
  });

  if (!mailResult.success) {
    throw new Error(`Email sending failed: ${mailResult.error || "Unknown Resend error"}`);
  }

  // 3. Store in LeadMessage history
  const leadMessage = await prisma.leadMessage.create({
    data: {
      leadId: lead.id,
      channel: "EMAIL",
      direction: "OUTBOUND",
      sender: "hello@mindzed.tech",
      recipient: contacts.allEmails.join(", "),
      subject,
      body,
      status: "SENT",
      metadata: JSON.stringify({
        resendMessageId: mailResult.messageId,
        sentByUserId: user.id,
      }),
    },
  });

  // 4. Log activity & increment counter
  await Promise.all([
    incrementDailyOutreach("EMAIL", 1),
    prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: "EMAIL_SENT",
        title: `Outbound Email: "${subject}"`,
        description: body.length > 150 ? body.substring(0, 150) + "..." : body,
        performedById: user.id,
        scoreImpact: 5,
      },
    }),
    prisma.lead.update({
      where: { id: lead.id },
      data: {
        status: lead.status === "NEW" ? "CONTACTED" : lead.status,
        score: { increment: 5 },
        lastScoredAt: new Date(),
      },
    }),
  ]);

  // 5. Trigger Pusher live event
  try {
    await pusherServer.trigger(`lead-${lead.id}`, "new-message", {
      id: leadMessage.id,
      leadId: lead.id,
      channel: "EMAIL",
      direction: "OUTBOUND",
      sender: leadMessage.sender,
      recipient: leadMessage.recipient,
      subject: leadMessage.subject,
      body: leadMessage.body,
      status: leadMessage.status,
      createdAt: leadMessage.createdAt.toISOString(),
    });
  } catch (e) {
    console.warn("[Outbound-Email] Pusher trigger warning:", e);
  }

  revalidatePath(`/dashboard/leads/${lead.id}`);
  revalidatePath("/dashboard/leads");
  return { success: true, message: leadMessage };
}

/**
 * Manually logs an incoming email reply (useful before production inbound webhook DNS is pointed)
 */
export async function logInboundEmailReply(
  leadId: string,
  senderEmail: string,
  subject: string,
  body: string
) {
  const user = await checkManagerAuth();

  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new Error("Lead not found");

  const cleanBody = cleanInboundEmailBody(body.trim()) || body.trim();

  const leadMessage = await prisma.leadMessage.create({
    data: {
      leadId: lead.id,
      channel: "EMAIL",
      direction: "INBOUND",
      sender: senderEmail.trim(),
      recipient: "hello@mindzed.tech",
      subject: subject.trim(),
      body: cleanBody,
      status: "RECEIVED",
      metadata: JSON.stringify({ loggedByUserId: user.id, loggedManually: true }),
    },
  });

  await Promise.all([
    prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: "EMAIL_REPLIED",
        title: `Email Reply Received: "${subject}"`,
        description: cleanBody.length > 150 ? cleanBody.substring(0, 150) + "..." : cleanBody,
        performedById: user.id,
        scoreImpact: 20,
      },
    }),
    prisma.lead.update({
      where: { id: lead.id },
      data: {
        status: "QUALIFIED",
        score: { increment: 20 },
        lastScoredAt: new Date(),
      },
    }),
  ]);

  try {
    await pusherServer.trigger(`lead-${lead.id}`, "new-message", {
      id: leadMessage.id,
      leadId: lead.id,
      channel: "EMAIL",
      direction: "INBOUND",
      sender: leadMessage.sender,
      recipient: leadMessage.recipient,
      subject: leadMessage.subject,
      body: leadMessage.body,
      status: leadMessage.status,
      createdAt: leadMessage.createdAt.toISOString(),
    });
  } catch (e) {
    console.warn("[Inbound-Email] Pusher trigger warning:", e);
  }

  revalidatePath(`/dashboard/leads/${lead.id}`);
  return { success: true, message: leadMessage };
}

/**
 * Bulk Outbound Dispatcher (capped at ≤ 20 leads per day)
 */
export async function sendBulkOutbound(
  leadIds: string[],
  channel: "WHATSAPP" | "EMAIL",
  templateOverride?: {
    subject?: string;
    body?: string;
  }
): Promise<{ sentCount: number; failedCount: number; errors: string[] }> {
  await checkManagerAuth();

  if (leadIds.length === 0) {
    throw new Error("No leads selected for outreach.");
  }
  if (leadIds.length > DAILY_HARD_CAP) {
    throw new Error(
      `Cannot select more than ${DAILY_HARD_CAP} leads at once. Your daily outreach cap is ${DAILY_HARD_CAP}.`
    );
  }

  const stats = await getDailyOutreachStats();
  const remaining = channel === "WHATSAPP" ? stats.whatsapp.remaining : stats.email.remaining;

  if (remaining <= 0) {
    throw new Error(
      `Daily ${channel} outreach limit of ${DAILY_HARD_CAP} has been reached for today.`
    );
  }

  if (leadIds.length > remaining) {
    throw new Error(
      `Only ${remaining} ${channel} message(s) left in today's daily quota. Please select up to ${remaining} leads.`
    );
  }

  let sentCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < leadIds.length; i++) {
    const leadId = leadIds[i];
    try {
      let customText: string | undefined;
      let customSubject: string | undefined;

      if (templateOverride?.body?.trim()) {
        const lead = await prisma.lead.findUnique({ where: { id: leadId } });
        if (lead) {
          customText = templateOverride.body
            .replace(/\{firstName\}/gi, lead.firstName || "")
            .replace(/\{lastName\}/gi, lead.lastName || "")
            .replace(/\{name\}/gi, `${lead.firstName} ${lead.lastName || ""}`.trim())
            .replace(/\{companyName\}/gi, lead.companyName || "your organization");

          if (templateOverride.subject?.trim()) {
            customSubject = templateOverride.subject
              .replace(/\{firstName\}/gi, lead.firstName || "")
              .replace(/\{companyName\}/gi, lead.companyName || "your organization");
          }
        }
      }

      if (channel === "WHATSAPP") {
        await sendLeadWhatsAppMessage(leadId, customText);
        // Add 1.5s delay between WhatsApp sends to prevent anti-spam account locks
        if (i < leadIds.length - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      } else {
        await sendLeadEmailMessage(leadId, customSubject, customText);
        if (i < leadIds.length - 1) {
          await new Promise((r) => setTimeout(r, 500));
        }
      }
      sentCount++;
    } catch (err: any) {
      failedCount++;
      errors.push(`Lead ID ${leadId}: ${err.message || err}`);
    }
  }

  revalidatePath("/dashboard/leads");
  return { sentCount, failedCount, errors };
}
