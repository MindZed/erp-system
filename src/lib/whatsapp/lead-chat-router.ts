import prisma from "../prisma";
import { pusherServer } from "../pusher";
import { extractPhoneNumbers } from "../leads/contact-parser";

/**
 * Normalizes phone numbers to pure digits.
 * If multiple numbers or mixed landlines are passed (e.g. "+91 9434391404 / 0342-2662664"),
 * it extracts the valid mobile number.
 */
export function normalizePhoneNumber(phone: string | null | undefined): string {
  if (!phone) return "";
  const parsed = extractPhoneNumbers(phone);
  if (parsed.primaryWhatsApp) {
    return parsed.primaryWhatsApp;
  }
  return phone.replace(/[^0-9]/g, "");
}

/**
 * 4-Tier Resolution for incoming WhatsApp messages:
 * Solves the WhatsApp @lid masking issue to associate incoming messages
 * with the correct CRM Lead and real mobile number.
 */
export async function resolveSenderIdentity(
  sock: any,
  msg: any
): Promise<{
  cleanPhone: string | null;
  remoteJid: string;
  isLid: boolean;
  pushName: string | null;
  matchedLead: any | null;
}> {
  const remoteJid: string = msg.key?.remoteJid || "";
  const pushName: string | null = msg.pushName || null;
  const isLid = remoteJid.endsWith("@lid");

  let candidatePhone: string | null = null;

  // Tier 1: Check if remoteJid is already a standard phone number JID (@s.whatsapp.net)
  if (remoteJid.endsWith("@s.whatsapp.net")) {
    candidatePhone = normalizePhoneNumber(remoteJid.split("@")[0].split(":")[0]);
  }

  // Tier 2: Check envelope alternative JID provided by WhatsApp protocol (remoteJidAlt)
  if (!candidatePhone && msg.key?.remoteJidAlt) {
    const altJid: string = msg.key.remoteJidAlt;
    if (altJid.endsWith("@s.whatsapp.net")) {
      candidatePhone = normalizePhoneNumber(altJid.split("@")[0].split(":")[0]);
      console.log(`[WA-Router] Resolved phone from envelope remoteJidAlt: ${candidatePhone}`);
    }
  }

  // Tier 3: Query Baileys built-in LIDMappingStore cache/persistence
  if (!candidatePhone && isLid && sock?.signalRepository?.lidMapping?.getPNForLID) {
    try {
      const mappedPn: string | null = await sock.signalRepository.lidMapping.getPNForLID(remoteJid);
      if (mappedPn && mappedPn.endsWith("@s.whatsapp.net")) {
        candidatePhone = normalizePhoneNumber(mappedPn.split("@")[0].split(":")[0]);
        console.log(`[WA-Router] Resolved phone from Baileys LID store: ${candidatePhone}`);
      }
    } catch (e) {
      console.warn("[WA-Router] Error querying Baileys LID mapping store:", e);
    }
  }

  // Tier 4: Query Database Lead matching
  let matchedLead: any = null;

  // 1. Prioritize active outbound conversation:
  // If an outbound WhatsApp message was sent to this phone or LID, route reply directly to that active lead!
  if (candidatePhone || isLid) {
    const last10 = candidatePhone ? candidatePhone.slice(-10) : "";
    const recentOutbound = await prisma.leadMessage.findFirst({
      where: {
        channel: "WHATSAPP",
        direction: "OUTBOUND",
        OR: [
          ...(last10 ? [{ recipient: { contains: last10 } }] : []),
          { recipient: remoteJid },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: { lead: { include: { category: true } } },
    });

    if (recentOutbound?.lead) {
      matchedLead = recentOutbound.lead;
      console.log(`[WA-Router] Matched active conversation from recent outbound to Lead: ${matchedLead.firstName} (${matchedLead.id})`);
    }
  }

  // 2. Match by exact whatsappLid if not found via recent outbound
  if (!matchedLead && isLid) {
    matchedLead = await prisma.lead.findUnique({
      where: { whatsappLid: remoteJid },
      include: { category: true },
    });
  }

  // 3. Match by phone number, ordered by most recently updated
  if (!matchedLead && candidatePhone) {
    const last10 = candidatePhone.slice(-10);
    matchedLead = await prisma.lead.findFirst({
      where: {
        OR: [
          { phone: candidatePhone },
          { phone: `+${candidatePhone}` },
          { phone: { endsWith: last10 } },
          { phone: { contains: last10 } },
          { customFields: { contains: last10 } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      include: { category: true },
    });
  }

  // 4. Update/transfer whatsappLid to the active lead
  if (matchedLead && isLid && matchedLead.whatsappLid !== remoteJid) {
    try {
      // Clear this whatsappLid from any other lead first to satisfy unique constraint
      await prisma.lead.updateMany({
        where: { whatsappLid: remoteJid, NOT: { id: matchedLead.id } },
        data: { whatsappLid: null },
      });

      matchedLead = await prisma.lead.update({
        where: { id: matchedLead.id },
        data: { whatsappLid: remoteJid, updatedAt: new Date() },
        include: { category: true },
      });
      console.log(`[WA-Router] Successfully linked whatsappLid ${remoteJid} to Lead ${matchedLead.firstName} (${matchedLead.id})`);
    } catch (err) {
      console.warn("[WA-Router] Failed to update lead whatsappLid:", err);
    }
  }

  return {
    cleanPhone: candidatePhone || (matchedLead?.phone ? normalizePhoneNumber(matchedLead.phone) : null),
    remoteJid,
    isLid,
    pushName,
    matchedLead,
  };
}

/**
 * Routes an incoming WhatsApp message to the CRM Lead Conversation if matched.
 * Returns true if handled as a Lead message, false if it should fall through to AI Demo.
 */
export async function routeIncomingMessageToLead(
  sock: any,
  msg: any,
  incomingText: string
): Promise<boolean> {
  try {
    const { cleanPhone, remoteJid, pushName, matchedLead } = await resolveSenderIdentity(sock, msg);

    if (!matchedLead) {
      // Not a CRM lead - let standard AI demo handle it if configured
      return false;
    }

    console.log(`[WA-Router] 📩 Incoming WhatsApp reply from Lead: ${matchedLead.firstName} ${matchedLead.lastName || ""} (ID: ${matchedLead.id})`);

    // 1. Create LeadMessage record
    const leadMessage = await prisma.leadMessage.create({
      data: {
        leadId: matchedLead.id,
        channel: "WHATSAPP",
        direction: "INBOUND",
        sender: pushName || matchedLead.firstName || cleanPhone || remoteJid,
        recipient: "MindZed Outbound",
        body: incomingText,
        status: "RECEIVED",
        metadata: JSON.stringify({
          remoteJid,
          remoteJidAlt: msg.key?.remoteJidAlt || null,
          messageId: msg.key?.id || null,
          pushName,
        }),
      },
    });

    // 2. Log LeadActivity
    await prisma.leadActivity.create({
      data: {
        leadId: matchedLead.id,
        type: "WHATSAPP_RECEIVED",
        title: "WhatsApp Reply Received",
        description: incomingText.length > 200 ? incomingText.substring(0, 200) + "..." : incomingText,
        metadata: JSON.stringify({ messageId: leadMessage.id, remoteJid }),
        scoreImpact: 15, // Positive score impact for replying
      },
    });

    // 3. Update Lead status and score
    await prisma.lead.update({
      where: { id: matchedLead.id },
      data: {
        status: matchedLead.status === "NEW" ? "CONTACTED" : matchedLead.status,
        score: { increment: 15 },
        lastScoredAt: new Date(),
      },
    });

    // 4. Trigger Real-time Pusher Event for live chat UI
    try {
      await pusherServer.trigger(`lead-${matchedLead.id}`, "new-message", {
        id: leadMessage.id,
        leadId: matchedLead.id,
        channel: "WHATSAPP",
        direction: "INBOUND",
        sender: leadMessage.sender,
        recipient: leadMessage.recipient,
        body: leadMessage.body,
        status: leadMessage.status,
        createdAt: leadMessage.createdAt.toISOString(),
      });

      // Global update for lead lists / badges
      await pusherServer.trigger("leads-global", "lead-updated", {
        leadId: matchedLead.id,
        channel: "WHATSAPP",
        snippet: incomingText.substring(0, 80),
      });
    } catch (pusherErr) {
      console.warn("[WA-Router] Pusher notification failed:", pusherErr);
    }

    return true;
  } catch (error) {
    console.error("[WA-Router] Error routing incoming message to lead:", error);
    return false;
  }
}
