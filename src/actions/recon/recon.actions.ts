// src/actions/recon/recon.actions.ts
"use server";
import { addresses, validRecipients } from "@/lib/billing/hosting";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { parseSurveyMarkdown } from "@/lib/recon/markdown-parser";
import { calculateReconScores } from "@/lib/recon/scoring-engine";
import { DEFAULT_CAFE_AUDIT_MARKDOWN } from "@/lib/recon/default-templates";
import { FieldReconSubmissionPayload } from "@/lib/recon/types";
import { recordAudit } from "@/lib/audit";
import { sendLeadOutreachEmail } from "@/lib/mail";
import { getWhatsAppSocket, getConnectionStatus } from "@/lib/whatsapp/wa-client";
import { pusherServer } from "@/lib/pusher";
import { generateReconGeminiDiagnostic } from "@/lib/recon/gemini-diagnostic";
import { ReconAiDiagnostic } from "@/lib/recon/types";

/**
 * Require any authenticated user (EMPLOYEE, MANAGER, ADMIN)
 */
async function getAuthUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized: Please log in to access Field Recon.");
  }
  return session.user as { id: string; role: string; name?: string };
}

// ==========================================
// 1. CLUSTER & AREA CRUD (Dynamic - Not Predefined)
// ==========================================

export async function getReconClusters() {
  await getAuthUser();
  try {
    if ((prisma as any).reconCluster) {
      return await (prisma as any).reconCluster.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" }
      });
    }
    // Safe fallback to raw query when local Prisma client wrapper is not yet reloaded
    const rows = await prisma.$queryRaw<any[]>`
      SELECT * FROM "ReconCluster" WHERE "isActive" = true ORDER BY name ASC
    `;
    return rows || [];
  } catch (err) {
    console.error("[Recon] Error fetching clusters:", err);
    return [];
  }
}

export async function createReconCluster(data: {
  name: string;
  description?: string;
  city?: string;
}) {
  await getAuthUser();
  const trimmedName = data.name.trim();
  if (!trimmedName) throw new Error("Cluster name cannot be empty");

  if ((prisma as any).reconCluster) {
    const cluster = await (prisma as any).reconCluster.upsert({
      where: { name: trimmedName },
      update: {
        description: data.description?.trim() || null,
        city: data.city?.trim() || "Kolkata",
        isActive: true,
      },
      create: {
        name: trimmedName,
        description: data.description?.trim() || null,
        city: data.city?.trim() || "Kolkata",
        isActive: true,
      }
    });

    revalidatePath("/dashboard/recon");
    revalidatePath("/dashboard/recon/new");
    return { success: true, cluster };
  }

  // Raw query fallback
  const id = "cl_" + Math.random().toString(36).substring(2, 10);
  const now = new Date();
  await prisma.$executeRaw`
    INSERT INTO "ReconCluster" (id, name, description, city, "isActive", "createdAt", "updatedAt")
    VALUES (${id}, ${trimmedName}, ${data.description?.trim() || null}, ${data.city?.trim() || "Kolkata"}, true, ${now}, ${now})
    ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description, city = EXCLUDED.city, "updatedAt" = ${now}
  `;
  const clusters = await prisma.$queryRaw<any[]>`SELECT * FROM "ReconCluster" WHERE name = ${trimmedName} LIMIT 1`;
  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true, cluster: clusters[0] };
}

export async function updateReconCluster(id: string, data: {
  name: string;
  description?: string;
  city?: string;
}) {
  await getAuthUser();
  const trimmedName = data.name.trim();
  if (!trimmedName) throw new Error("Cluster name cannot be empty");

  if ((prisma as any).reconCluster) {
    const cluster = await (prisma as any).reconCluster.update({
      where: { id },
      data: {
        name: trimmedName,
        description: data.description?.trim() || null,
        city: data.city?.trim() || "Kolkata",
      }
    });

    revalidatePath("/dashboard/recon");
    revalidatePath("/dashboard/recon/new");
    return { success: true, cluster };
  }

  const now = new Date();
  await prisma.$executeRaw`
    UPDATE "ReconCluster"
    SET name = ${trimmedName}, description = ${data.description?.trim() || null}, city = ${data.city?.trim() || "Kolkata"}, "updatedAt" = ${now}
    WHERE id = ${id}
  `;
  const clusters = await prisma.$queryRaw<any[]>`SELECT * FROM "ReconCluster" WHERE id = ${id} LIMIT 1`;
  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true, cluster: clusters[0] };
}

export async function deleteReconCluster(id: string) {
  await getAuthUser();
  if ((prisma as any).reconCluster) {
    await (prisma as any).reconCluster.delete({
      where: { id }
    });
  } else {
    await prisma.$executeRaw`DELETE FROM "ReconCluster" WHERE id = ${id}`;
  }

  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true };
}

// ==========================================
// 2. SURVEY TEMPLATE CRUD (.md driven)
// ==========================================

export async function getReconTemplates() {
  await getAuthUser();

  let templates = await prisma.reconTemplate.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" }
  });

  // Seed default template if none exist
  if (templates.length === 0) {
    const parsed = parseSurveyMarkdown(DEFAULT_CAFE_AUDIT_MARKDOWN);
    const defaultTemplate = await prisma.reconTemplate.create({
      data: {
        title: "Café & Restaurant Tech & Operational Audit",
        slug: "cafe-restaurant-audit",
        industry: "CAFE_RESTAURANT",
        description: "Benchmark survey for cafes covering daily billing, KOT workflows, aggregator margins, waitlist turnover, and manager wishlist.",
        rawMarkdown: DEFAULT_CAFE_AUDIT_MARKDOWN,
        parsedJson: JSON.stringify(parsed),
        isDefault: true,
        isActive: true,
      }
    });
    templates = [defaultTemplate];
  }

  return templates;
}

export async function createReconTemplate(data: {
  title: string;
  industry: string;
  rawMarkdown: string;
  description?: string;
}) {
  const user = await getAuthUser();

  const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString().slice(-4);
  const parsed = parseSurveyMarkdown(data.rawMarkdown);

  const template = await prisma.reconTemplate.create({
    data: {
      title: data.title,
      slug,
      industry: data.industry || "GENERAL",
      description: data.description || "Custom AI-generated ground audit survey",
      rawMarkdown: data.rawMarkdown,
      parsedJson: JSON.stringify(parsed),
      createdById: user.id,
      isActive: true,
    }
  });

  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true, template };
}

export async function updateReconTemplate(id: string, data: {
  title: string;
  rawMarkdown: string;
  description?: string;
  industry?: string;
}) {
  await getAuthUser();
  const parsed = parseSurveyMarkdown(data.rawMarkdown);

  const updated = await prisma.reconTemplate.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description || null,
      industry: data.industry || "CAFE_RESTAURANT",
      rawMarkdown: data.rawMarkdown,
      parsedJson: JSON.stringify(parsed),
    }
  });

  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true, template: updated };
}

export async function deleteReconTemplate(id: string) {
  await getAuthUser();
  await prisma.reconTemplate.delete({
    where: { id }
  });

  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/recon/new");
  return { success: true };
}

// ==========================================
// 3. FIELD AUDIT SUBMISSIONS & LIFECYCLE
// ==========================================

export async function submitFieldRecon(payload: FieldReconSubmissionPayload) {
  const user = await getAuthUser();

  // Run diagnostic scoring
  const calculation = calculateReconScores(payload.answers);

  // Generate Gemini AI diagnostic (cascade: 3.8 Flash -> 3.7 Flash -> 3.6 Flash -> 3.5 Flash -> deterministic)
  let aiDiagnostic: ReconAiDiagnostic | null = null;
  try {
    aiDiagnostic = await generateReconGeminiDiagnostic({
      businessName: payload.businessName,
      cluster: payload.cluster,
      businessArea: payload.businessArea,
      industry: payload.industry,
      managerName: payload.managerName,
      managerWishlist: payload.managerWishlist,
      answers: payload.answers,
      calculation,
    });
  } catch (err: any) {
    console.warn("[Recon-AI] Initial Gemini diagnostic failed:", err.message);
  }

  // Store full response tree in JSON
  const surveyJsonPayload = JSON.stringify({
    answers: payload.answers,
    calculation,
    aiDiagnostic,
    submittedAt: new Date().toISOString(),
    auditMode: payload.auditMode,
  });

  // 1. Create the FieldRecon database record
  const recon = await prisma.fieldRecon.create({
    data: {
      templateId: payload.templateId || null,
      businessName: payload.businessName,
      businessArea: payload.businessArea || null,
      cluster: payload.cluster,
      address: payload.address || null,
      managerName: payload.managerName || null,
      contactPhone: payload.contactPhone || null,
      contactWhatsapp: payload.contactWhatsapp || payload.contactPhone || null,
      contactEmail: payload.contactEmail || null,
      industry: payload.industry || "CAFE_RESTAURANT",
      latitude: payload.latitude || null,
      longitude: payload.longitude || null,
      storefrontPhoto: payload.storefrontPhoto || null,
      rawMarkdown: payload.rawMarkdown || null,
      surveyJson: surveyJsonPayload,
      techReadinessScore: calculation.techReadinessScore,
      revenueLeakScore: calculation.revenueLeakScore,
      overallOpportunity: calculation.overallOpportunity,
      estimatedMonthlyLeak: 0,
      primaryHook: calculation.primaryHook,
      recommendedServices: calculation.recommendedServices,
      managerWishlist: payload.managerWishlist || null,
      surveyorNotes: payload.surveyorNotes || null,
      followUpDate: payload.followUpDate ? new Date(payload.followUpDate) : null,
      conductedById: user.id,
      status: "SUBMITTED",
    }
  });

  // 2. Automatically Link/Create a Lead in MindZed CRM
  try {
    let category = await prisma.leadCategory.findFirst({
      where: {
        OR: [
          { name: { contains: "Cafe", mode: "insensitive" } },
          { slug: "cafe-restaurant" }
        ]
      }
    });

    if (!category) {
      category = await prisma.leadCategory.create({
        data: {
          name: "Cafe & Restaurant",
          slug: "cafe-restaurant",
          color: "#ef4444",
          description: "Cafes, Lounges, and Restaurants surveyed in-field"
        }
      });
    }

    const leadNameParts = (payload.managerName || payload.businessName).trim().split(" ");
    const firstName = leadNameParts[0] || payload.businessName;
    const lastName = leadNameParts.slice(1).join(" ") || null;

    const lead = await prisma.lead.create({
      data: {
        firstName,
        lastName,
        companyName: payload.businessName,
        phone: payload.contactWhatsapp || payload.contactPhone || null,
        email: payload.contactEmail || null,
        address: payload.address || `${payload.businessArea || ""}, ${payload.cluster}`,
        city: "Kolkata",
        categoryId: category.id,
        status: "QUALIFIED",
        priority: calculation.isHotOpportunity ? "HOT" : "HIGH",
        source: "MANUAL",
        sourceDetail: `Field Recon (${payload.cluster})`,
        score: calculation.overallOpportunity,
        tags: [
          "#field-recon",
          `#${payload.cluster.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
          calculation.isHotOpportunity ? "#hot-lead" : "#qualified-audit",
        ],
        notes: `[MindZed Field Audit Summary]\n• Tech Readiness Score: ${calculation.techReadinessScore}/100\n• Flagged Bottlenecks:\n${calculation.flaggedBottlenecks.map(b => `  - ${b}`).join("\n")}\n• Manager Wishlist: ${payload.managerWishlist || "None"}\n• Surveyor Notes: ${payload.surveyorNotes || "None"}`,
        activities: {
          create: {
            type: payload.followUpDate ? "MEETING_SCHEDULED" : "NOTE",
            title: "Ground Audit Completed",
            description: `Field audit completed by ${user.name || "Agent"}. Digital Health Score: ${calculation.techReadinessScore}/100.`,
            performedById: user.id
          }
        }
      }
    });

    // Update FieldRecon with the created leadId
    await prisma.fieldRecon.update({
      where: { id: recon.id },
      data: { leadId: lead.id }
    });
  } catch (err) {
    console.error("[Recon] Auto-lead creation error (non-fatal):", err);
  }

  // 3. Record Audit Log
  await recordAudit(
    user.id,
    user.role,
    "FIELD_RECON_SUBMITTED",
    recon.id,
    `Conducted audit for ${payload.businessName} in ${payload.cluster}. Digital Score: ${calculation.techReadinessScore}/100.`
  );

  revalidatePath("/dashboard/recon");
  revalidatePath("/dashboard/leads");

  return {
    success: true,
    reconId: recon.id,
    calculation,
    businessName: payload.businessName,
    whatsappNumber: payload.contactWhatsapp || payload.contactPhone
  };
}

export async function updateFieldRecon(id: string, payload: Partial<FieldReconSubmissionPayload>) {
  const user = await getAuthUser();

  const existing = await prisma.fieldRecon.findUnique({
    where: { id }
  });
  if (!existing) throw new Error("Audit record not found");

  const updateData: any = {};
  if (payload.businessName) updateData.businessName = payload.businessName;
  if (payload.businessArea !== undefined) updateData.businessArea = payload.businessArea;
  if (payload.cluster) updateData.cluster = payload.cluster;
  if (payload.address !== undefined) updateData.address = payload.address;
  if (payload.managerName !== undefined) updateData.managerName = payload.managerName;
  if (payload.contactPhone !== undefined) updateData.contactPhone = payload.contactPhone;
  if (payload.contactWhatsapp !== undefined) updateData.contactWhatsapp = payload.contactWhatsapp;
  if (payload.contactEmail !== undefined) updateData.contactEmail = payload.contactEmail;
  if (payload.managerWishlist !== undefined) updateData.managerWishlist = payload.managerWishlist;
  if (payload.surveyorNotes !== undefined) updateData.surveyorNotes = payload.surveyorNotes;
  if (payload.followUpDate !== undefined) {
    updateData.followUpDate = payload.followUpDate ? new Date(payload.followUpDate) : null;
  }

  // If answers updated, recalculate scores
  if (payload.answers) {
    const calculation = calculateReconScores(payload.answers);
    const surveyJsonPayload = JSON.stringify({
      answers: payload.answers,
      calculation,
      updatedAt: new Date().toISOString(),
      auditMode: payload.auditMode || "DEEP",
    });
    updateData.surveyJson = surveyJsonPayload;
    updateData.techReadinessScore = calculation.techReadinessScore;
    updateData.revenueLeakScore = calculation.revenueLeakScore;
    updateData.overallOpportunity = calculation.overallOpportunity;
    updateData.primaryHook = calculation.primaryHook;
    updateData.recommendedServices = calculation.recommendedServices;
  }

  const updated = await prisma.fieldRecon.update({
    where: { id },
    data: updateData
  });

  revalidatePath("/dashboard/recon");
  revalidatePath(`/dashboard/recon/${id}`);
  return { success: true, recon: updated };
}

export async function deleteFieldRecon(id: string) {
  const user = await getAuthUser();

  await prisma.fieldRecon.delete({
    where: { id }
  });

  await recordAudit(
    user.id,
    user.role,
    "FIELD_RECON_DELETED",
    id,
    `Deleted survey audit record ${id}`
  );

  revalidatePath("/dashboard/recon");
  return { success: true };
}

export async function getFieldRecons(filters: {
  cluster?: string;
  status?: string;
  search?: string;
  isHot?: boolean;
} = {}) {
  await getAuthUser();

  const where: any = {};
  if (filters.cluster) where.cluster = filters.cluster;
  if (filters.status) where.status = filters.status;
  if (filters.isHot) where.overallOpportunity = { gte: 68 };

  if (filters.search) {
    where.OR = [
      { businessName: { contains: filters.search, mode: "insensitive" } },
      { managerName: { contains: filters.search, mode: "insensitive" } },
      { contactPhone: { contains: filters.search, mode: "insensitive" } },
      { cluster: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  return prisma.fieldRecon.findMany({
    where,
    include: {
      conductedBy: { select: { id: true, name: true, email: true } },
      lead: { select: { id: true, status: true, priority: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });
}

export async function getFieldReconById(id: string) {
  await getAuthUser();

  return prisma.fieldRecon.findUnique({
    where: { id },
    include: {
      conductedBy: { select: { id: true, name: true, email: true } },
      template: { select: { id: true, title: true, rawMarkdown: true } },
      lead: {
        include: {
          category: true,
          activities: { orderBy: { createdAt: "desc" } }
        }
      }
    }
  });
}

/**
 * Fetches or generates a clinical psychological AI diagnostic for a Field Recon record.
 * Uses Gemini 3.8 Flash -> 3.7 Flash -> 3.6 Flash -> 3.5 Flash cascade, with deterministic fallback.
 * Automatically saves the diagnostic into the recon's surveyJson in the database.
 */
export async function getOrGenerateReconAiDiagnostic(
  reconId: string,
  forceRegenerate = false
): Promise<{ success: boolean; diagnostic: ReconAiDiagnostic }> {
  await getAuthUser();

  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });

  if (!recon) throw new Error("Recon audit record not found");

  let parsedJson: any = {};
  try {
    parsedJson = JSON.parse(recon.surveyJson || "{}");
  } catch {}

  // If already generated and not forced, return cached diagnostic
  if (!forceRegenerate && parsedJson.aiDiagnostic && parsedJson.aiDiagnostic.frictionPillars?.length > 0) {
    return { success: true, diagnostic: parsedJson.aiDiagnostic };
  }

  // Generate with Gemini
  const diagnostic = await generateReconGeminiDiagnostic({
    businessName: recon.businessName,
    cluster: recon.cluster,
    businessArea: recon.businessArea,
    industry: recon.industry,
    managerName: recon.managerName,
    managerWishlist: recon.managerWishlist,
    answers: parsedJson.answers || {},
    calculation: parsedJson.calculation,
  });

  // Persist into surveyJson
  parsedJson.aiDiagnostic = diagnostic;
  await prisma.fieldRecon.update({
    where: { id: reconId },
    data: {
      surveyJson: JSON.stringify(parsedJson),
    }
  });

  revalidatePath(`/dashboard/recon/${reconId}`);

  return { success: true, diagnostic };
}

// ==========================================
// 4. DISPATCH ENGINE (WhatsApp & Email Manager)
// ==========================================

function normalizeToIndianMobile(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  return digits;
}

/**
 * Returns current Baileys WhatsApp client status for Field Recon UI
 */
export async function getReconWhatsAppStatus() {
  await getAuthUser();
  try {
    const status = getConnectionStatus();
    return {
      connected: !!status.connected,
      phoneNumber: status.phoneNumber || null,
    };
  } catch (err) {
    return { connected: false, phoneNumber: null };
  }
}

export async function generateWhatsAppScorecard(reconId: string) {
  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });

  if (!recon) throw new Error("Recon not found");

  const phone = recon.contactWhatsapp || recon.contactPhone || "";
  const cleanPhone = normalizeToIndianMobile(phone);

  let parsedData: any = {};
  try {
    parsedData = JSON.parse(recon.surveyJson);
  } catch {}

  const calculation = parsedData.calculation || {};
  const bottlenecks: string[] = Array.from(new Set(calculation.flaggedBottlenecks || []));
  const services: string[] = Array.from(new Set(recon.recommendedServices || []));

  const message = `*MINDZED TECHNOLOGIES • HOSPITALITY BENCHMARK AUDIT*
📍 *Area/Cluster:* ${recon.cluster || "Kolkata Cluster"}
☕ *Outlet:* ${recon.businessName}
👤 *Manager:* ${recon.managerName || "Management Team"}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 *OPERATIONAL TECH HEALTH INDEX*
• *Digital Readiness Score:* ${recon.techReadinessScore}/100
• *Status:* ${recon.techReadinessScore < 50 ? "⚠️ High Operational Friction" : "🟡 Optimization Opportunities Identified"}

${bottlenecks.length > 0 ? `🔍 *KEY AREAS DIAGNOSED:*\n${bottlenecks.slice(0, 4).map((b, i) => `• ${b}`).join("\n")}\n` : ""}
💡 *RECOMMENDED SOLUTION ROADMAP:*
${services.map((s, i) => `${i + 1}. *${s}*`).join("\n")}
${recon.managerWishlist ? `\n🎯 *Manager Wishlist:* "${recon.managerWishlist}"` : ""}
━━━━━━━━━━━━━━━━━━━━━━━━━━
🌐 *MindZed Technologies*
📍 35 Hara Chand Mukherjee Lane, Howrah 711101
📞 WhatsApp / Phone: +91 62905 09865 | ✉️ hello@mindzed.tech
🔗 https://mindzed.tech
_Automated executive transmission from MindZed Ground Intelligence Engine._`;

  const encodedUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  return {
    phone: cleanPhone,
    message,
    whatsappUrl: encodedUrl
  };
}

/**
 * Dispatches the audit scorecard and attached PDF directly using MindZed's built-in Baileys WhatsApp client
 */
export async function sendReconWhatsAppDirect(reconId: string, pdfBase64?: string) {
  const user = await getAuthUser();

  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });

  if (!recon) throw new Error("Recon audit record not found");

  const rawPhone = recon.contactWhatsapp || recon.contactPhone || "";
  const cleanPhone = normalizeToIndianMobile(rawPhone);

  if (!cleanPhone || cleanPhone.length < 10) {
    throw new Error("No valid mobile phone number found for WhatsApp dispatch.");
  }

  const targetJid = `${cleanPhone}@s.whatsapp.net`;

  let parsedData: any = {};
  try {
    parsedData = JSON.parse(recon.surveyJson);
  } catch {}

  const calculation = parsedData.calculation || {};
  const bottlenecks: string[] = Array.from(new Set(calculation.flaggedBottlenecks || []));
  const services: string[] = Array.from(new Set(recon.recommendedServices || []));

  const message = `*MINDZED TECHNOLOGIES • HOSPITALITY BENCHMARK AUDIT*
📍 *Area/Cluster:* ${recon.cluster || "Kolkata Cluster"}
☕ *Outlet:* ${recon.businessName}
👤 *Manager:* ${recon.managerName || "Management Team"}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 *OPERATIONAL TECH HEALTH INDEX*
• *Digital Readiness Score:* ${recon.techReadinessScore}/100
• *Status:* ${recon.techReadinessScore < 50 ? "⚠️ High Operational Friction" : "🟡 Optimization Opportunities Identified"}

${bottlenecks.length > 0 ? `🔍 *KEY AREAS DIAGNOSED:*\n${bottlenecks.slice(0, 4).map((b, i) => `• ${b}`).join("\n")}\n` : ""}
💡 *RECOMMENDED SOLUTION ROADMAP:*
${services.map((s, i) => `${i + 1}. *${s}*`).join("\n")}
${recon.managerWishlist ? `\n🎯 *Manager Wishlist:* "${recon.managerWishlist}"` : ""}
━━━━━━━━━━━━━━━━━━━━━━━━━━
🌐 *MindZed Technologies*
📍 35 Hara Chand Mukherjee Lane, Howrah 711101
📞 WhatsApp / Phone: +91 62905 09865 | ✉️ hello@mindzed.tech
🔗 https://mindzed.tech
_Automated executive transmission from MindZed Ground Intelligence Engine._`;

  const fallbackUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  // Check Baileys socket & connection status
  const sock = getWhatsAppSocket();
  const status = getConnectionStatus();

  if (!sock || !status.connected) {
    console.warn(`[Recon-WA] Built-in WhatsApp bot is offline. Returning fallbackUrl for ${cleanPhone}`);
    return {
      success: false,
      waConnected: false,
      message: "WhatsApp Bot is currently offline on the server. Please scan QR in Admin > WhatsApp to link device.",
      phone: cleanPhone,
      fallbackUrl,
    };
  }

  try {
    console.log(`[Recon-WA] Dispatching direct WhatsApp audit to ${targetJid}...`);
    const sentResult = await sock.sendMessage(targetJid, { text: message });

    // Attach PDF document if available
    const effectivePdfBase64 = pdfBase64 || parsedData.pdfBase64;
    if (effectivePdfBase64) {
      try {
        const base64Data = effectivePdfBase64.includes(",")
          ? effectivePdfBase64.split(",")[1]
          : effectivePdfBase64;
        const pdfBuffer = Buffer.from(base64Data, "base64");
        const cleanName = recon.businessName.replace(/[^a-zA-Z0-9]/g, "_");

        await sock.sendMessage(targetJid, {
          document: pdfBuffer,
          mimetype: "application/pdf",
          fileName: `${cleanName}_MindZed_Audit_Report.pdf`,
          caption: `📄 *MindZed Executive Operational Diagnostic Audit* • ${recon.businessName}`,
        });
        console.log(`[Recon-WA] Successfully dispatched PDF document attachment to ${targetJid}`);
      } catch (pdfErr: any) {
        console.warn(`[Recon-WA] Failed to dispatch PDF attachment via WhatsApp:`, pdfErr.message);
      }
    }

    // Cache PDF in surveyJson if newly supplied
    if (pdfBase64 && !parsedData.pdfBase64) {
      try {
        parsedData.pdfBase64 = pdfBase64;
        await prisma.fieldRecon.update({
          where: { id: recon.id },
          data: { surveyJson: JSON.stringify(parsedData) },
        });
      } catch {}
    }

    // Store in CRM LeadMessage history if linked
    if (recon.leadId) {
      const leadMessage = await prisma.leadMessage.create({
        data: {
          leadId: recon.leadId,
          channel: "WHATSAPP",
          direction: "OUTBOUND",
          sender: "MindZed Field Recon Bot",
          recipient: targetJid,
          body: message,
          status: "SENT",
          metadata: JSON.stringify({
            messageId: sentResult?.key?.id,
            targetJid,
            reconId: recon.id,
            sentByUserId: user.id,
          }),
        },
      });

      // Log lead activity
      await prisma.leadActivity.create({
        data: {
          leadId: recon.leadId,
          type: "WHATSAPP_SENT",
          title: "Field Recon Scorecard Sent via WhatsApp Bot",
          description: `Dispatched operational tech scorecard to ${cleanPhone}`,
          performedById: user.id,
          scoreImpact: 5,
        },
      });

      // Trigger Pusher live event
      try {
        await pusherServer.trigger(`lead-${recon.leadId}`, "new-message", {
          id: leadMessage.id,
          leadId: recon.leadId,
          channel: "WHATSAPP",
          direction: "OUTBOUND",
          sender: leadMessage.sender,
          recipient: leadMessage.recipient,
          body: leadMessage.body,
          status: leadMessage.status,
          createdAt: leadMessage.createdAt.toISOString(),
        });
      } catch (e) {
        console.warn("[Recon-WA] Pusher trigger warning:", e);
      }
    }

    // Update FieldRecon status to CONTACTED if it was SUBMITTED
    if (recon.status === "SUBMITTED") {
      await prisma.fieldRecon.update({
        where: { id: recon.id },
        data: { status: "CONTACTED" },
      });
    }

    // Record system audit log
    await recordAudit(
      user.id,
      user.role,
      "RECON_WHATSAPP_DIRECT_SENT",
      recon.id,
      `Dispatched direct WhatsApp scorecard to ${cleanPhone} via built-in manager.`
    );

    revalidatePath(`/dashboard/recon/${recon.id}`);
    revalidatePath("/dashboard/recon");
    if (recon.leadId) {
      revalidatePath(`/dashboard/leads/${recon.leadId}`);
    }

    return {
      success: true,
      waConnected: true,
      messageId: sentResult?.key?.id,
      phone: cleanPhone,
      fallbackUrl,
    };
  } catch (err: any) {
    console.error("[Recon-WA] Failed to dispatch direct WhatsApp message:", err);
    return {
      success: false,
      waConnected: true,
      error: err.message || "Failed to dispatch WhatsApp message via Baileys socket",
      phone: cleanPhone,
      fallbackUrl,
    };
  }
}

/**
 * Dispatches executive audit report via built-in email manager (Resend) with optional PDF attachment
 */
export async function sendReconEmail(
  reconId: string,
  recipientEmail: string,
  customMessage?: string,
  pdfBase64?: string,
  cc = "",
  bcc = ""
) {
  const user = await getAuthUser();

  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });
  if (!recon) throw new Error("Audit record not found");

  const trimmedEmail = recipientEmail.trim().toLowerCase();
  if (addresses(trimmedEmail).length !== 1 || !validRecipients({to:trimmedEmail,cc,bcc})) {
    throw new Error("Invalid recipient email address.");
  }

  let parsedData: any = {};
  try {
    parsedData = JSON.parse(recon.surveyJson);
  } catch {}

  const calculation = parsedData.calculation || {};
  const bottlenecks: string[] = Array.from(new Set(calculation.flaggedBottlenecks || []));
  const services: string[] = Array.from(new Set(recon.recommendedServices || []));

  const emailBody = `
Dear ${recon.managerName || "Management Team"} (${recon.businessName}),

Thank you for participating in the MindZed Hospitality Tech & Operational Benchmark Study for ${recon.cluster || "your cluster"}.

Here is the executive summary of your ground audit:

OPERATIONAL READINESS SUMMARY:
• Digital Health Index: ${recon.techReadinessScore}/100
• Cluster: ${recon.cluster || "N/A"}
• Conducted by: ${user.name || "MindZed Field Team"}

${bottlenecks.length > 0 ? `IDENTIFIED OPERATIONAL AREAS:\n${bottlenecks.map(b => `• ${b}`).join("\n")}\n` : ""}
RECOMMENDED OPTIMIZATION ROADMAP:
${services.map((s, i) => `${i + 1}. ${s}`).join("\n")}

${recon.managerWishlist ? `MANAGER'S PRIORITY WISHLIST:\n"${recon.managerWishlist}"\n` : ""}
${customMessage ? `ADDITIONAL NOTES:\n${customMessage}\n` : ""}

We have attached your official MindZed Pageless Executive Operational Diagnostic Report as a PDF to this email for your reference.

Our solutions engineering team can demonstrate a live walkthrough of these modules at your convenience.

Best regards,
MindZed Technologies Team
35 Hara Chand Mukherjee Lane, Howrah 711101
Phone / WhatsApp: +91 62905 09865
hello@mindzed.tech | https://mindzed.tech
  `.trim();

  const subject = `[MindZed Audit Report] ${recon.businessName} - Operational Benchmark Summary`;

  // Prepare PDF attachment if available
  const effectivePdfBase64 = pdfBase64 || parsedData.pdfBase64;
  let attachments: Array<{ filename: string; content: Buffer }> | undefined = undefined;

  if (effectivePdfBase64) {
    try {
      const base64Data = effectivePdfBase64.includes(",")
        ? effectivePdfBase64.split(",")[1]
        : effectivePdfBase64;
      const pdfBuffer = Buffer.from(base64Data, "base64");
      const cleanName = recon.businessName.replace(/[^a-zA-Z0-9]/g, "_");
      attachments = [
        {
          filename: `${cleanName}_MindZed_Audit_Report.pdf`,
          content: pdfBuffer,
        },
      ];
    } catch (e: any) {
      console.warn("[Recon-Email] Failed to parse PDF attachment:", e);
    }
  }

  if (attachments?.[0]?.content.subarray(0,5).toString() !== "%PDF-") throw Error("Generate the audit PDF before sending.");
  const result = await sendLeadOutreachEmail({
    to: trimmedEmail,
    cc: addresses(cc),
    bcc: addresses(bcc),
    subject,
    body: emailBody,
    leadName: recon.managerName || recon.businessName,
    attachments,
  });

  if (result.success) {
    // Cache PDF in surveyJson if newly supplied
    if (pdfBase64 && !parsedData.pdfBase64) {
      try {
        parsedData.pdfBase64 = pdfBase64;
        await prisma.fieldRecon.update({
          where: { id: recon.id },
          data: { surveyJson: JSON.stringify(parsedData) },
        });
      } catch {}
    }

    // 1. Sync contactEmail on FieldRecon if empty or updated
    if (!recon.contactEmail || recon.contactEmail !== trimmedEmail) {
      await prisma.fieldRecon.update({
        where: { id: recon.id },
        data: { contactEmail: trimmedEmail }
      });
    }

    // 2. Record in CRM LeadMessage & LeadActivity if linked
    if (recon.leadId) {
      const leadMsg = await prisma.leadMessage.create({
        data: {
          leadId: recon.leadId,
          channel: "EMAIL",
          direction: "OUTBOUND",
          sender: "hello@mindzed.tech",
          recipient: trimmedEmail,
          subject,
          body: emailBody,
          status: "SENT",
          metadata: JSON.stringify({
            resendMessageId: result.messageId,
            reconId: recon.id,
            sentByUserId: user.id,
          }),
        },
      });

      await prisma.leadActivity.create({
        data: {
          leadId: recon.leadId,
          type: "EMAIL_SENT",
          title: "Field Recon Audit Report Dispatched via Email",
          description: `Sent operational audit summary to ${trimmedEmail}`,
          performedById: user.id,
          scoreImpact: 5,
        },
      });

      try {
        await pusherServer.trigger(`lead-${recon.leadId}`, "new-message", {
          id: leadMsg.id,
          leadId: recon.leadId,
          channel: "EMAIL",
          direction: "OUTBOUND",
          sender: leadMsg.sender,
          recipient: leadMsg.recipient,
          body: leadMsg.body,
          status: leadMsg.status,
          createdAt: leadMsg.createdAt.toISOString(),
        });
      } catch (e) {
        console.warn("[Recon-Email] Pusher trigger warning:", e);
      }
    }

    await recordAudit(
      user.id,
      user.role,
      "RECON_EMAIL_DISPATCHED",
      recon.id,
      `Sent audit report email to ${trimmedEmail}`
    );

    revalidatePath(`/dashboard/recon/${recon.id}`);
    revalidatePath("/dashboard/recon");
    if (recon.leadId) {
      revalidatePath(`/dashboard/leads/${recon.leadId}`);
    }
  }

  return result;
}

/**
 * Saves generated PDF base64 into the recon record for instant attachments
 */
export async function saveReconPdf(reconId: string, pdfBase64: string) {
  try {
    const recon = await prisma.fieldRecon.findUnique({ where: { id: reconId } });
    if (!recon) return { success: false, error: "Audit record not found" };

    let parsed: any = {};
    try {
      parsed = JSON.parse(recon.surveyJson);
    } catch {}

    parsed.pdfBase64 = pdfBase64;

    await prisma.fieldRecon.update({
      where: { id: reconId },
      data: { surveyJson: JSON.stringify(parsed) },
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

