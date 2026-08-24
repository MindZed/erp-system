"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ApiKeyOwnerType, EndpointStatus } from "@prisma/client";
import { generateClientApiKey, hashApiKey } from "@/lib/generate-api-key";
import { revalidatePath } from "next/cache";

// --- HELPERS ---
async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    throw new Error("Unauthorized: Admin access required.");
  }
}

// =========================================
// GPU PRICING ACTIONS
// =========================================

export async function getGpuPricing() {
  await requireAdmin();
  return prisma.gpuPricing.findMany({ orderBy: { name: "asc" } });
}

export async function createGpuPricing(data: { name: string; costPer1kTokens: number }) {
  await requireAdmin();
  const res = await prisma.gpuPricing.create({ data });
  revalidatePath("/dashboard/admin/gateway/pricing");
  revalidatePath("/dashboard/admin/gateway/endpoints");
  return res;
}

export async function updateGpuPricing(id: string, data: { name: string; costPer1kTokens: number }) {
  await requireAdmin();
  return prisma.gpuPricing.update({ where: { id }, data });
}

export async function deleteGpuPricing(id: string) {
  await requireAdmin();
  const res = await prisma.gpuPricing.delete({ where: { id } });
  revalidatePath("/dashboard/admin/gateway/pricing");
  revalidatePath("/dashboard/admin/gateway/endpoints");
  return res;
}

// =========================================
// MODAL ENDPOINT ACTIONS
// =========================================

export async function getModalEndpoints() {
  await requireAdmin();
  return prisma.modalEndpoint.findMany({
    include: { gpuPricing: true },
    orderBy: { priority: "asc" },
  });
}

export async function createModalEndpoint(data: {
  name: string;
  baseUrl: string;
  masterKey: string;
  gpuPricingId?: string | null;
  priority?: number;
}) {
  await requireAdmin();
  return prisma.modalEndpoint.create({
    data: {
      name: data.name,
      baseUrl: data.baseUrl,
      masterKey: data.masterKey,
      gpuPricingId: data.gpuPricingId || null,
      priority: data.priority || 1,
    },
  });
}

export async function updateModalEndpointStatus(id: string, status: EndpointStatus) {
  await requireAdmin();
  return prisma.modalEndpoint.update({
    where: { id },
    data: { status },
  });
}

export async function deleteModalEndpoint(id: string) {
  await requireAdmin();
  return prisma.modalEndpoint.delete({ where: { id } });
}

// =========================================
// CLIENT API KEY ACTIONS
// =========================================

export async function getClientApiKeys() {
  await requireAdmin();
  return prisma.clientApiKey.findMany({
    include: { client: { select: { name: true, companyName: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function createClientApiKey(data: {
  name: string;
  ownerType: ApiKeyOwnerType;
  clientId?: string;
  ownerName?: string;
  rateLimitRpm: number;
}) {
  await requireAdmin();
  const apiKey = generateClientApiKey();
  const keyHash = hashApiKey(apiKey);
  const keyPrefix = apiKey.substring(0, 12);
  
  const createdKey = await prisma.clientApiKey.create({
    data: {
      name: data.name,
      keyHash,
      keyPrefix,
      ownerType: data.ownerType,
      clientId: data.ownerType === ApiKeyOwnerType.CLIENT ? data.clientId : null,
      ownerName: data.ownerType !== ApiKeyOwnerType.CLIENT ? data.ownerName : null,
      rateLimitRpm: data.rateLimitRpm,
    },
  });
  
  // Return the raw key ONCE so the UI can display it
  return { ...createdKey, rawKey: apiKey };
}

export async function toggleClientApiKey(id: string, isActive: boolean) {
  await requireAdmin();
  return prisma.clientApiKey.update({
    where: { id },
    data: { isActive },
  });
}

export async function deleteClientApiKey(id: string) {
  await requireAdmin();
  return prisma.clientApiKey.delete({ where: { id } });
}

// =========================================
// USAGE LOGS & DASHBOARD ACTIONS
// =========================================

export async function getGatewayDashboardStats() {
  await requireAdmin();
  const [totalKeys, activeKeys, totalEndpoints, activeEndpoints, usageLogs, totalCostAggr] = await Promise.all([
    prisma.clientApiKey.count(),
    prisma.clientApiKey.count({ where: { isActive: true } }),
    prisma.modalEndpoint.count(),
    prisma.modalEndpoint.count({ where: { status: EndpointStatus.ACTIVE } }),
    prisma.gatewayUsageLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50, // Recent logs
      include: {
        clientApiKey: {
          select: { name: true, ownerType: true, client: { select: { companyName: true } }, ownerName: true },
        },
      },
    }),
    prisma.gatewayUsageLog.aggregate({
      _sum: { cost: true, totalTokens: true },
    }),
  ]);

  return {
    totalKeys,
    activeKeys,
    totalEndpoints,
    activeEndpoints,
    totalCostIncurred: totalCostAggr._sum.cost || 0,
    totalTokensUsed: totalCostAggr._sum.totalTokens || 0,
    recentLogs: usageLogs,
  };
}

export async function getGatewayUsageLogs(limit = 100) {
  await requireAdmin();
  return prisma.gatewayUsageLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      clientApiKey: {
        select: { name: true, ownerType: true, client: { select: { companyName: true } }, ownerName: true },
      },
    },
  });
}

// =========================================
// WALLET MANAGEMENT (Manual Top Up)
// =========================================

export async function topUpClientWallet(clientId: string, amount: number) {
  await requireAdmin();
  
  if (amount <= 0) throw new Error("Amount must be positive.");

  return prisma.client.update({
    where: { id: clientId },
    data: {
      walletBalance: {
        increment: amount
      }
    }
  });
}
