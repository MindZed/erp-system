"use server";

import prisma from "@/lib/prisma";
import { LeadStatus, UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

const checkManagerAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    throw new Error("Unauthorized: Lead management requires Manager or Admin access.");
  }
  return user;
};

export async function getLeads(filters: any = {}) {
  await checkManagerAuth();
  
  const where: any = {};
  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.status) where.status = filters.status;
  if (filters.assignedToId) where.assignedToId = filters.assignedToId;
  
  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: 'insensitive' } },
      { lastName: { contains: filters.search, mode: 'insensitive' } },
      { email: { contains: filters.search, mode: 'insensitive' } },
      { companyName: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  return prisma.lead.findMany({
    where,
    include: {
      category: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      _count: { select: { activities: true } }
    },
    orderBy: { createdAt: "desc" }
  });
}

export async function getLeadById(id: string) {
  await checkManagerAuth();
  return prisma.lead.findUnique({
    where: { id },
    include: {
      category: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      activities: {
        include: { performedBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' }
      },
      messages: {
        orderBy: { createdAt: 'asc' }
      },
      campaignLeads: {
        include: { campaign: true }
      }
    }
  });
}

export async function createLead(data: any) {
  const user = await checkManagerAuth();
  
  const lead = await prisma.lead.create({
    data: {
      ...data,
      source: data.source || 'MANUAL',
      activities: {
        create: {
          type: 'NOTE',
          title: 'Lead Created',
          description: 'Lead was created manually.',
          performedById: user.id
        }
      }
    }
  });
  
  revalidatePath("/dashboard/leads");
  return lead;
}

export async function updateLead(id: string, data: any) {
  await checkManagerAuth();
  
  const lead = await prisma.lead.update({
    where: { id },
    data
  });
  
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  return lead;
}

export async function deleteLead(id: string) {
  const user = await checkManagerAuth();
  
  await prisma.lead.update({
    where: { id },
    data: { 
      status: 'ARCHIVED',
      activities: {
        create: {
          type: 'STATUS_CHANGE',
          title: 'Lead Archived',
          performedById: user.id
        }
      }
    }
  });
  
  revalidatePath("/dashboard/leads");
}

export async function updateLeadStatus(id: string, status: LeadStatus) {
  const user = await checkManagerAuth();
  
  const lead = await prisma.lead.update({
    where: { id },
    data: { 
      status,
      activities: {
        create: {
          type: 'STATUS_CHANGE',
          title: `Status changed to ${status}`,
          scoreImpact: 10,
          performedById: user.id
        }
      },
      score: { increment: 10 }
    }
  });
  
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  return lead;
}

export async function assignLead(id: string, assignedToId: string | null) {
  const user = await checkManagerAuth();
  
  const lead = await prisma.lead.update({
    where: { id },
    data: {
      assignedToId,
      activities: {
        create: {
          type: 'NOTE',
          title: assignedToId ? 'Lead Assigned' : 'Lead Unassigned',
          performedById: user.id
        }
      }
    }
  });
  
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  return lead;
}

export async function convertLeadToClient(id: string) {
  const user = await checkManagerAuth();
  
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: { category: true }
  });
  
  if (!lead) throw new Error("Lead not found");
  if (lead.convertedToClientId) throw new Error("Lead already converted");
  
  const clientName = [lead.firstName, lead.lastName].filter(Boolean).join(" ");
  
  const result = await prisma.$transaction(async (tx) => {
    const client = await tx.client.create({
      data: {
        name: clientName,
        companyName: lead.companyName,
        contactEmail: lead.email,
        phone: lead.phone,
        industry: lead.category?.name,
        address: lead.address,
        website: lead.website
      }
    });
    
    await tx.lead.update({
      where: { id },
      data: {
        status: 'WON',
        convertedToClientId: client.id,
        convertedAt: new Date(),
        activities: {
          create: {
            type: 'CONVERTED',
            title: 'Converted to Client',
            description: `Client ID: ${client.id}`,
            performedById: user.id,
            scoreImpact: 50
          }
        },
        score: { increment: 50 }
      }
    });
    
    return client;
  });
  
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/clients");
  
  return result;
}

export async function updateLeadStage(id: string, status: LeadStatus) {
  const user = await checkManagerAuth();

  const existing = await prisma.lead.findUnique({
    where: { id },
    select: { status: true, firstName: true, lastName: true, categoryId: true },
  });
  if (!existing) throw new Error("Lead not found");

  if (existing.status === status) {
    return existing;
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      status,
      activities: {
        create: {
          type: "STATUS_CHANGE",
          title: `Pipeline moved: ${existing.status} -> ${status}`,
          scoreImpact: status === LeadStatus.WON ? 30 : status === LeadStatus.LOST ? -10 : 5,
          performedById: user.id,
        },
      },
      ...(status === LeadStatus.WON ? { score: { increment: 30 } } : status !== LeadStatus.LOST ? { score: { increment: 5 } } : {}),
    },
  });

  if (existing.categoryId) {
    revalidatePath(`/dashboard/leads/categories/${existing.categoryId}`);
  }
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  return updated;
}

export async function convertWonLeadWithProject(
  id: string,
  options?: {
    preferredCurrency?: string;
    createProject?: boolean;
    projectName?: string;
    budgetAmount?: number;
  }
) {
  const user = await checkManagerAuth();

  const lead = await prisma.lead.findUnique({
    where: { id },
    include: { category: true },
  });

  if (!lead) throw new Error("Lead not found");
  if (lead.convertedToClientId) {
    throw new Error("Lead already converted to a Client.");
  }

  const clientName = [lead.firstName, lead.lastName].filter(Boolean).join(" ").trim() || lead.companyName || "New Client";
  const currency = options?.preferredCurrency || "INR";

  const result = await prisma.$transaction(async (tx) => {
    const client = await tx.client.create({
      data: {
        name: clientName,
        companyName: lead.companyName,
        contactEmail: lead.email,
        phone: lead.phone,
        industry: lead.category?.name,
        address: lead.address,
        website: lead.website,
        preferredCurrency: currency,
      },
    });

    let project = null;
    if (options?.createProject) {
      const baseProjectName =
        options.projectName?.trim() || `${lead.companyName || clientName} - Onboarding`;
      project = await tx.project.create({
        data: {
          name: baseProjectName,
          description: `Initialized from CRM Won Lead (${clientName})`,
          clientId: client.id,
          managerId: user.id,
          createdById: user.id,
          currency,
          budgetAmount:
            typeof options.budgetAmount === "number" && Number.isFinite(options.budgetAmount)
              ? options.budgetAmount
              : lead.estimatedValue || null,
        },
      });
    }

    await tx.lead.update({
      where: { id },
      data: {
        status: LeadStatus.WON,
        convertedToClientId: client.id,
        convertedAt: new Date(),
        activities: {
          create: {
            type: "CONVERTED",
            title: project ? "Converted to Client & Project" : "Converted to Client",
            description: project
              ? `Client: ${client.id} | Project: ${project.name}`
              : `Client ID: ${client.id}`,
            performedById: user.id,
            scoreImpact: 50,
          },
        },
        score: { increment: 50 },
      },
    });

    return { client, project };
  });

  if (lead.categoryId) {
    revalidatePath(`/dashboard/leads/categories/${lead.categoryId}`);
  }
  revalidatePath(`/dashboard/leads/${id}`);
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/projects");

  return result;
}
