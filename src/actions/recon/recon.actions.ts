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

/**
 * 1. Fetch all available survey templates, auto-seeding the Cafe default if empty
 */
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
        description: "Benchmark survey for cafes on Swiggy commissions, waitlist turnaways, paper KOT lags, and day-end reconciliation.",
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

/**
 * 2. Create or Upload a new AI-generated Markdown survey template
 */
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
  return { success: true, template };
}

/**
 * 3. Submit a completed in-field survey
 */
export async function submitFieldRecon(payload: FieldReconSubmissionPayload) {
  const user = await getAuthUser();

  // Run calculation engine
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
      estimatedMonthlyLeak: calculation.estimatedMonthlyLeak,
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
          `#leak-₹${Math.round(calculation.estimatedMonthlyLeak / 1000)}k`
        ],
        notes: `[MindZed Field Audit Scorecard]\n• Health Score: ${calculation.techReadinessScore}/100\n• Est. Monthly Leakage: ₹${calculation.estimatedMonthlyLeak.toLocaleString("en-IN")}\n• Primary Hook: ${calculation.primaryHook}\n• Manager Wishlist: ${payload.managerWishlist || "None"}\n• Surveyor Notes: ${payload.surveyorNotes || "None"}`,
        activities: {
          create: {
            type: payload.followUpDate ? "MEETING_SCHEDULED" : "NOTE",
            title: "Ground Audit Completed",
            description: `Field audit completed by ${user.name || "Agent"}. Health Score: ${calculation.techReadinessScore}/100. Est. Monthly Leak: ₹${calculation.estimatedMonthlyLeak.toLocaleString("en-IN")}.`,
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
    `Conducted audit for ${payload.businessName} in ${payload.cluster}. Score: ${calculation.techReadinessScore}/100. Leak: ₹${calculation.estimatedMonthlyLeak}.`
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

/**
 * 4. List all submitted Field Recons with filtering
 */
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

/**
 * 5. Get detailed Field Recon by ID
 */
export async function getFieldReconById(id: string) {
  await getAuthUser();

  return prisma.fieldRecon.findUnique({
    where: { id },
    include: {
      conductedBy: { select: { id: true, name: true, email: true } },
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
 * 6. Generate WhatsApp Share Text & wa.me URL
 */
export async function generateWhatsAppScorecard(reconId: string) {
  const recon = await prisma.fieldRecon.findUnique({
    where: { id: reconId }
  });

  if (!recon) throw new Error("Recon not found");

  const phone = recon.contactWhatsapp || recon.contactPhone || "";
  const cleanedPhone = phone.replace(/[^0-9]/g, "");
  const formattedPhone = cleanedPhone.startsWith("91") ? cleanedPhone : `91${cleanedPhone}`;

  const message = `*MINDZED TECHNOLOGIES • HOSPITALITY BENCHMARK REPORT*
📍 *Cluster:* ${recon.cluster || "Kolkata F&B Cluster"}
☕ *Outlet:* ${recon.businessName}
👤 *Manager:* ${recon.managerName || "Management Team"}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 *OPERATIONAL TECH HEALTH SCORECARD*
• *Digital Health Index:* ${recon.techReadinessScore}/100
• *Cluster Benchmark Avg:* 64/100
• *Status:* ${recon.techReadinessScore < 50 ? "⚠️ At High Risk of Margin Erosion" : "🟡 Moderate Optimization Needed"}

💸 *ESTIMATED MONTHLY REVENUE LEAKAGE:*
👉 *₹${recon.estimatedMonthlyLeak.toLocaleString("en-IN")} / month*
(Across Swiggy 3rd-party commissions, weekend waitlist turnaways & manual KOT lags)

💡 *RECOMMENDED 1-STEP FIX:*
${recon.recommendedServices.map((s, i) => `${i + 1}. *${s}*`).join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📄 *View Confidential Digital Audit Card:*
https://erp.mindzed.com/dashboard/recon/${recon.id}

_Thank you for participating in the MindZed Kolkata F&B Operational Efficiency Study._`;

  const encodedUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;

  return {
    phone: formattedPhone,
    message,
    whatsappUrl: encodedUrl
  };
}
