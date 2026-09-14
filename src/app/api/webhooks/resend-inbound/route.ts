import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";
import { extractEmailAddresses, cleanInboundEmailBody } from "@/lib/leads/contact-parser";

/**
 * Resend & Cloudflare Inbound Email Webhook
 * Receives incoming email replies and routes them directly to the corresponding CRM Lead.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Resend & Cloudflare inbound webhook format
    const emailData = body?.data || body;
    const rawFrom = emailData.from || "";
    const rawTo = emailData.to || "";
    const subject = emailData.subject || "No Subject";
    const textContent = emailData.text || emailData.html || "";
    const cleanBody = cleanInboundEmailBody(textContent) || textContent;

    // Extract pure email address using smart parser
    const parsedFrom = extractEmailAddresses(rawFrom);
    const senderEmail = (
      parsedFrom.primary ||
      rawFrom.replace(/[<>"]/g, "").trim()
    ).toLowerCase();

    if (!senderEmail) {
      return NextResponse.json({ message: "No sender email detected" }, { status: 400 });
    }

    console.log(`[Resend-Webhook] Inbound email from ${senderEmail} with subject "${subject}"`);

    // Match Lead in database by email (checks primary email, slash strings, or alternateEmails in customFields)
    const lead = await prisma.lead.findFirst({
      where: {
        OR: [
          { email: { equals: senderEmail, mode: "insensitive" } },
          { email: { contains: senderEmail, mode: "insensitive" } },
          { customFields: { contains: senderEmail, mode: "insensitive" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
    });

    if (!lead) {
      console.log(`[Resend-Webhook] No matching lead found for sender "${senderEmail}" (raw: "${rawFrom}")`);
      return NextResponse.json({ message: `No matching lead found for ${senderEmail}` }, { status: 200 });
    }

    // 1. Create LeadMessage
    const leadMessage = await prisma.leadMessage.create({
      data: {
        leadId: lead.id,
        channel: "EMAIL",
        direction: "INBOUND",
        sender: rawFrom,
        recipient: typeof rawTo === "string" ? rawTo : JSON.stringify(rawTo),
        subject,
        body: cleanBody,
        status: "RECEIVED",
        metadata: JSON.stringify({
          webhookPayload: emailData,
          receivedAt: new Date().toISOString(),
        }),
      },
    });

    // 2. Log LeadActivity
    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: "EMAIL_REPLIED",
        title: `Inbound Email: "${subject}"`,
        description: cleanBody.length > 200 ? cleanBody.substring(0, 200) + "..." : cleanBody,
        metadata: JSON.stringify({ messageId: leadMessage.id }),
        scoreImpact: 20,
      },
    });

    // 3. Update Lead status and score
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        status: lead.status === "NEW" ? "CONTACTED" : lead.status,
        score: { increment: 20 },
        lastScoredAt: new Date(),
      },
    });

    // 4. Trigger Real-time Pusher Event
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

      await pusherServer.trigger("leads-global", "lead-updated", {
        leadId: lead.id,
        channel: "EMAIL",
        snippet: cleanBody ? (cleanBody.length > 60 ? cleanBody.slice(0, 60) + "..." : cleanBody) : subject,
      });
    } catch (pushErr) {
      console.warn("[Resend-Webhook] Pusher trigger failed:", pushErr);
    }

    return NextResponse.json({ success: true, leadId: lead.id, messageId: leadMessage.id });
  } catch (error: any) {
    console.error("[Resend-Webhook] Webhook handling error:", error);
    return NextResponse.json({ error: error.message || "Webhook processing failed" }, { status: 500 });
  }
}
