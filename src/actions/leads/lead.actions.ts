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
