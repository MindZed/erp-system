// src/actions/recon/recon.actions.ts
"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { parseSurveyMarkdown } from "@/lib/recon/markdown-parser";
import { calculateReconScores } from "@/lib/recon/scoring-engine";
import { DEFAULT_CAFE_AUDIT_MARKDOWN } from "@/lib/recon/default-templates";
import { FieldReconSubmissionPayload } from "@/lib/recon/types";
import { recordAudit } from "@/lib/audit";
import { sendLeadOutreachEmail } from "@/lib/mail";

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

  // Store full response tree in JSON
  const surveyJsonPayload = JSON.stringify({
    answers: payload.answers,
    calculation,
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

// ==========================================
// 4. DISPATCH ENGINE (WhatsApp & Email)
// ==========================================

export async function generateWhatsAppScorecard(reconId: string) {
  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });

  if (!recon) throw new Error("Recon not found");

  const phone = recon.contactWhatsapp || recon.contactPhone || "";
  const cleanedPhone = phone.replace(/[^0-9]/g, "");
  const formattedPhone = cleanedPhone.startsWith("91") ? cleanedPhone : `91${cleanedPhone}`;

  let parsedData: any = {};
  try {
    parsedData = JSON.parse(recon.surveyJson);
  } catch {}

  const calculation = parsedData.calculation || {};
  const bottlenecks: string[] = calculation.flaggedBottlenecks || [];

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
${(recon.recommendedServices || []).map((s, i) => `${i + 1}. *${s}*`).join("\n")}
${recon.managerWishlist ? `\n🎯 *Manager Wishlist:* "${recon.managerWishlist}"` : ""}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Thank you for participating in the MindZed Kolkata F&B Ground Audit._`;

  const encodedUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;

  return {
    phone: formattedPhone,
    message,
    whatsappUrl: encodedUrl
  };
}

export async function sendReconEmail(reconId: string, recipientEmail: string, customMessage?: string) {
  const user = await getAuthUser();

  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });
  if (!recon) throw new Error("Audit record not found");

  let parsedData: any = {};
  try {
    parsedData = JSON.parse(recon.surveyJson);
  } catch {}

  const calculation = parsedData.calculation || {};
  const bottlenecks: string[] = calculation.flaggedBottlenecks || [];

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
${(recon.recommendedServices || []).map((s, i) => `${i + 1}. ${s}`).join("\n")}

${recon.managerWishlist ? `MANAGER'S PRIORITY WISHLIST:\n"${recon.managerWishlist}"\n` : ""}
${customMessage ? `ADDITIONAL NOTES:\n${customMessage}\n` : ""}

Our solutions engineering team can demonstrate a live walkthrough of these modules at your convenience.

Best regards,
MindZed Technologies Team
hello@mindzed.tech | https://mindzed.tech
  `.trim();

  const result = await sendLeadOutreachEmail({
    to: recipientEmail,
    subject: `[MindZed Audit Report] ${recon.businessName} - Operational Benchmark Summary`,
    body: emailBody,
    leadName: recon.managerName || recon.businessName,
  });

  if (result.success) {
    await recordAudit(
      user.id,
      user.role,
      "RECON_EMAIL_DISPATCHED",
      recon.id,
      `Sent audit report email to ${recipientEmail}`
    );
  }

  return result;
}

