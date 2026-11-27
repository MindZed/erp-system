"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ApiKeyOwnerType, EndpointStatus } from "@prisma/client";
import { generateClientApiKey, hashApiKey } from "@/lib/generate-api-key";
import { encryptSecret, decryptSecret, maskSecret } from "@/lib/crypto";
import { recordAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { getCachedValue, invalidateCacheByPrefix } from "@/lib/perf-cache";

// --- HELPERS ---
async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    throw new Error("Unauthorized: Admin access required.");
  }
  return { userId: session.user.id!, role: (session.user as any).role as UserRole };
}

// =========================================
// MODEL PRICING ACTIONS
// =========================================

export async function getModelPricing() {
  await requireAdmin();
  return prisma.modelPricing.findMany({ orderBy: { name: "asc" } });
}

export async function upsertModelPricing(name: string, costPer1kTokens: number, costPer1kRequests: number) {
  const admin = await requireAdmin();
  const res = await prisma.modelPricing.upsert({
    where: { name },
    update: { costPer1kTokens, costPer1kRequests },
    create: { name, costPer1kTokens, costPer1kRequests }
  });
  await recordAudit(admin.userId, admin.role, "GATEWAY_PRICING_UPDATE", res.id, `Updated pricing for model "${name}"`);
  revalidatePath("/dashboard/admin/gateway/pricing");
  return res;
}

export async function deleteModelPricing(id: string) {
  const admin = await requireAdmin();
  const res = await prisma.modelPricing.delete({ where: { id } });
  await recordAudit(admin.userId, admin.role, "GATEWAY_PRICING_DELETE", id, `Deleted model pricing "${res.name}"`);
  revalidatePath("/dashboard/admin/gateway/pricing");
  return res;
}

// =========================================
// MODAL ENDPOINT ACTIONS
// =========================================

export async function getModalEndpoints() {
  await requireAdmin();
  const endpoints = await prisma.modalEndpoint.findMany({
    orderBy: { priority: "asc" },
  });
  return endpoints.map((e) => ({
    ...e,
    masterKey: maskSecret(e.masterKey),
  }));
}

export async function getDecryptedActiveEndpoints() {
  const endpoints = await prisma.modalEndpoint.findMany({
    where: { status: EndpointStatus.ACTIVE },
    orderBy: { priority: "asc" },
  });
  return endpoints.map((e) => ({
    ...e,
    masterKey: decryptSecret(e.masterKey),
  }));
}

export async function createModalEndpoint(data: {
  name: string;
  baseUrl: string;
  masterKey: string;
  priority?: number;
}) {
  const admin = await requireAdmin();
  const encryptedKey = encryptSecret(data.masterKey.trim());
  const endpoint = await prisma.modalEndpoint.create({
    data: {
      name: data.name.trim(),
      baseUrl: data.baseUrl.trim(),
      masterKey: encryptedKey,
      priority: data.priority || 1,
    },
  });
  await recordAudit(admin.userId, admin.role, "GATEWAY_ENDPOINT_CREATE", endpoint.id, `Deployed Modal endpoint "${endpoint.name}"`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return { ...endpoint, masterKey: maskSecret(endpoint.masterKey) };
}

export async function updateModalEndpointStatus(id: string, status: EndpointStatus) {
  const admin = await requireAdmin();
  const updated = await prisma.modalEndpoint.update({
    where: { id },
    data: { status },
  });
  await recordAudit(admin.userId, admin.role, "GATEWAY_ENDPOINT_STATUS", id, `Updated endpoint "${updated.name}" status to ${status}`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return { ...updated, masterKey: maskSecret(updated.masterKey) };
}

export async function deleteModalEndpoint(id: string) {
  const admin = await requireAdmin();
  const deleted = await prisma.modalEndpoint.delete({ where: { id } });
  await recordAudit(admin.userId, admin.role, "GATEWAY_ENDPOINT_DELETE", id, `Deleted endpoint "${deleted.name}"`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return deleted;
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
  const admin = await requireAdmin();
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

  await recordAudit(admin.userId, admin.role, "GATEWAY_KEY_CREATE", createdKey.id, `Provisioned API key "${data.name}" (${keyPrefix}...)`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return { ...createdKey, rawKey: apiKey };
}

export async function toggleClientApiKey(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  const updated = await prisma.clientApiKey.update({
    where: { id },
    data: { isActive },
  });
  await recordAudit(admin.userId, admin.role, "GATEWAY_KEY_TOGGLE", id, `${isActive ? "Enabled" : "Revoked"} API key "${updated.name}"`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return updated;
}

export async function deleteClientApiKey(id: string) {
  const admin = await requireAdmin();
  const deleted = await prisma.clientApiKey.delete({ where: { id } });
  await recordAudit(admin.userId, admin.role, "GATEWAY_KEY_DELETE", id, `Deleted API key "${deleted.name}"`);
  invalidateCacheByPrefix("gateway:dashboard:stats");
  return deleted;
}

// =========================================
// USAGE LOGS & DASHBOARD ACTIONS
// =========================================

export async function getGatewayDashboardStats(page: number = 1, pageSize: number = 20) {
  await requireAdmin();

  return getCachedValue(`gateway:dashboard:stats:${page}:${pageSize}`, 15_000, async () => {
    const skip = (page - 1) * pageSize;

    try {
      // Step 1: Lightweight count queries batched to prevent connection pool exhaustion
      const [totalKeys, activeKeys] = await Promise.all([
        prisma.clientApiKey.count(),
        prisma.clientApiKey.count({ where: { isActive: true } }),
      ]);

      const [totalEndpoints, activeEndpoints] = await Promise.all([
        prisma.modalEndpoint.count(),
        prisma.modalEndpoint.count({ where: { status: EndpointStatus.ACTIVE } }),
      ]);

      // Step 2: Logs and aggregate query batched separately
      const [totalLogs, usageLogs, totalCostAggr] = await Promise.all([
        prisma.gatewayUsageLog.count(),
        prisma.gatewayUsageLog.findMany({
          orderBy: { createdAt: "desc" },
          skip,
          take: pageSize,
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

      const totalPages = Math.ceil(totalLogs / pageSize) || 1;

      return {
        totalKeys,
        activeKeys,
        totalEndpoints,
        activeEndpoints,
        totalCostIncurred: totalCostAggr._sum.cost || 0,
        totalTokensUsed: totalCostAggr._sum.totalTokens || 0,
        recentLogs: usageLogs,
        totalPages,
        currentPage: page,
      };
    } catch (error) {
      console.warn("Neon transient connection error during gateway stats fetch:", error);
      return {
        totalKeys: 0,
        activeKeys: 0,
        totalEndpoints: 0,
        activeEndpoints: 0,
        totalCostIncurred: 0,
        totalTokensUsed: 0,
        recentLogs: [],
        totalPages: 1,
        currentPage: page,
      };
    }
  });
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
  const admin = await requireAdmin();

  if (amount <= 0) throw new Error("Amount must be positive.");

  const updated = await prisma.client.update({
    where: { id: clientId },
    data: {
      walletBalance: {
        increment: amount
      }
    }
  });
  await recordAudit(admin.userId, admin.role, "GATEWAY_WALLET_TOPUP", clientId, `Added ${amount} to client wallet for "${updated.name}"`);
  return updated;
}
