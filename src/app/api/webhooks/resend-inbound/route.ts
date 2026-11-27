import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";
import { extractEmailAddresses, cleanInboundEmailBody } from "@/lib/leads/contact-parser";

/**
 * Verifies inbound webhook authenticity using either:
 * 1) Svix headers (Resend standard webhook signing: svix-id, svix-timestamp, svix-signature)
 * 2) Shared secret bearer/header/query token against INBOUND_WEBHOOK_SECRET or RESEND_WEBHOOK_SECRET
 */
function verifyWebhookRequest(req: NextRequest, rawBody: string): { valid: boolean; reason?: string } {
  const signingSecret = process.env.RESEND_WEBHOOK_SECRET;
  const sharedSecret = process.env.INBOUND_WEBHOOK_SECRET;

  // Fail closed in production if neither secret is configured
  if (!signingSecret && !sharedSecret) {
    if (process.env.NODE_ENV === "production") {
      return { valid: false, reason: "Webhook secret not configured on server." };
    }
    console.warn("[Resend-Webhook] Warning: No RESEND_WEBHOOK_SECRET or INBOUND_WEBHOOK_SECRET set in dev.");
    return { valid: true };
  }

  // Option A: Shared secret header/query check (e.g., Cloudflare Email Worker -> ERP)
  if (sharedSecret) {
    const authHeader = req.headers.get("authorization");
    const headerSecret = req.headers.get("x-webhook-secret");
    const querySecret = req.nextUrl.searchParams.get("secret");
    const provided =
      (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null) ||
      headerSecret ||
      querySecret;

    if (provided && provided.length === sharedSecret.length) {
      try {
        if (crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(sharedSecret))) {
          return { valid: true };
        }
      } catch {
        // continue to Svix check
      }
    }
  }

  // Option B: Resend / Svix HMAC-SHA256 verification
  if (signingSecret) {
    const svixId = req.headers.get("svix-id");
    const svixTimestamp = req.headers.get("svix-timestamp");
    const svixSignature = req.headers.get("svix-signature");

    if (svixId && svixTimestamp && svixSignature) {
      // Prevent replay attacks older than 5 minutes
      const tsSeconds = parseInt(svixTimestamp, 10);
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (Number.isNaN(tsSeconds) || Math.abs(nowSeconds - tsSeconds) > 300) {
        return { valid: false, reason: "Expired webhook timestamp." };
      }

      const secretBytes = Buffer.from(
        signingSecret.startsWith("whsec_") ? signingSecret.slice(6) : signingSecret,
        "base64"
      );
      const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`;
      const expectedSig = crypto
        .createHmac("sha256", secretBytes)
        .update(signedPayload)
        .digest("base64");

      const signatures = svixSignature.split(" ");
      for (const versioned of signatures) {
        const [, sig] = versioned.split(",");
        if (!sig) continue;
        try {
          const a = Buffer.from(sig);
          const b = Buffer.from(expectedSig);
          if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            return { valid: true };
          }
        } catch {
          // try next signature
        }
      }
    }
  }

  return { valid: false, reason: "Invalid or missing webhook signature." };
}

/**
 * Resend & Cloudflare Inbound Email Webhook
 * Receives incoming email replies and routes them directly to the corresponding CRM Lead.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const verification = verifyWebhookRequest(req, rawBody);

    if (!verification.valid) {
      console.warn(`[Resend-Webhook] Rejected request: ${verification.reason}`);
      return NextResponse.json({ error: verification.reason || "Unauthorized" }, { status: 401 });
    }

    const body = JSON.parse(rawBody);

    // Resend & Cloudflare inbound webhook format
    const emailData = body?.data || body;
    const rawFrom = emailData.from || "";
    const rawTo = emailData.to || "";
    const subject = emailData.subject || "No Subject";
    const textContent = emailData.text || emailData.html || "";
    const cleanBody = cleanInboundEmailBody(textContent) || textContent;

    const parsedFrom = extractEmailAddresses(rawFrom);
    const senderEmail = (
      parsedFrom.primary ||
      rawFrom.replace(/[<>"]/g, "").trim()
    ).toLowerCase();

    if (!senderEmail) {
      return NextResponse.json({ message: "No sender email detected" }, { status: 400 });
    }

    console.log(`[Resend-Webhook] Verified inbound email from ${senderEmail} with subject "${subject}"`);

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
      return NextResponse.json({ message: `No matching lead found for ${senderEmail}` }, { status: 200 });
    }

    // 1. Create LeadMessage & auto-pause active campaign sequences on reply
    const leadMessage = await prisma.$transaction(async (tx) => {
      const msg = await tx.leadMessage.create({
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

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          type: "EMAIL_REPLIED",
          title: `Inbound Email: "${subject}"`,
          description: cleanBody.length > 200 ? cleanBody.substring(0, 200) + "..." : cleanBody,
          metadata: JSON.stringify({ messageId: msg.id }),
          scoreImpact: 20,
        },
      });

      await tx.lead.update({
        where: { id: lead.id },
        data: {
          status: lead.status === "NEW" ? "CONTACTED" : lead.status,
          score: { increment: 20 },
          lastScoredAt: new Date(),
        },
      });

      await tx.campaignLead.updateMany({
        where: { leadId: lead.id, status: { in: ["PENDING", "IN_PROGRESS"] } },
        data: { status: "REPLIED" },
      });

      return msg;
    });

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
