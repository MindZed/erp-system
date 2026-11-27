"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { encryptSecret, maskSecret } from "@/lib/crypto";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    throw new Error("Unauthorized: Admin access required.");
  }
}

// --- DEMO TYPES CRUD ---

export async function getWhatsAppDemoTypes() {
  await requireAdmin();
  const demos = await prisma.whatsAppDemoType.findMany({
    orderBy: { createdAt: "desc" },
  });
  return demos.map((d) => ({
    ...d,
    apiKey: d.apiKey ? maskSecret(d.apiKey) : null,
  }));
}

export async function createDemoType(data: { name: string; systemPrompt: string; businessData?: string; greetingMessage?: string; faqPairs?: string; modelName?: string; apiKey?: string }) {
  await requireAdmin();
  const encryptedApiKey = data.apiKey ? encryptSecret(data.apiKey.trim()) : undefined;
  const res = await prisma.whatsAppDemoType.create({
    data: {
      ...data,
      apiKey: encryptedApiKey,
    },
  });
  revalidatePath("/dashboard/admin/whatsapp/demos");
  return { ...res, apiKey: res.apiKey ? maskSecret(res.apiKey) : null };
}

export async function updateDemoType(id: string, data: any) {
  await requireAdmin();
  const updatePayload = { ...data };
  // Preserve existing encrypted key if UI submitted masked placeholder
  if (typeof updatePayload.apiKey === "string") {
    const trimmed = updatePayload.apiKey.trim();
    if (!trimmed || trimmed.includes("••••")) {
      delete updatePayload.apiKey;
    } else {
      updatePayload.apiKey = encryptSecret(trimmed);
    }
  }
  const res = await prisma.whatsAppDemoType.update({
    where: { id },
    data: updatePayload,
  });
  revalidatePath("/dashboard/admin/whatsapp/demos");
  return { ...res, apiKey: res.apiKey ? maskSecret(res.apiKey) : null };
}

export async function deleteDemoType(id: string) {
  await requireAdmin();
  const res = await prisma.whatsAppDemoType.delete({
    where: { id }
  });
  revalidatePath("/dashboard/admin/whatsapp/demos");
  return res;
}

export async function deleteDemoTypeAction(formData: FormData) {
  const id = formData.get("id") as string;
  if (id) await deleteDemoType(id);
}

export async function activateDemoType(id: string) {
  await requireAdmin();
  await prisma.$transaction([
    prisma.whatsAppDemoType.updateMany({ data: { isActive: false } }),
    prisma.whatsAppDemoType.update({ where: { id }, data: { isActive: true } })
  ]);
  revalidatePath("/dashboard/admin/whatsapp/demos");
}

// --- WHITELIST CRUD ---

export async function getWhatsAppWhitelist() {
  await requireAdmin();
  return prisma.whatsAppWhitelist.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function addToWhitelist(phoneNumber: string, label: string) {
  await requireAdmin();
  const res = await prisma.whatsAppWhitelist.create({
    data: { phoneNumber, label }
  });
  
  try {
    const waState = (globalThis as any).WAState;
    if (waState && waState.sock) {
      await waState.sock.sendMessage(`${phoneNumber}@s.whatsapp.net`, { 
        text: "✅ *Success!*\nYour number has been whitelisted for the AI Demo Gateway. You can now chat with the active AI persona." 
      });
    }
  } catch (e) {
    console.error("[WA-AI] Failed to send whitelist confirmation:", e);
  }

  revalidatePath("/dashboard/admin/whatsapp");
  return res;
}

export async function removeFromWhitelist(id: string) {
  await requireAdmin();
  const res = await prisma.whatsAppWhitelist.delete({
    where: { id }
  });
  revalidatePath("/dashboard/admin/whatsapp");
  return res;
}

export async function removeFromWhitelistAction(formData: FormData) {
  const id = formData.get("id") as string;
  if (id) await removeFromWhitelist(id);
}

export async function updateWhitelist(id: string, data: { phoneNumber: string; label: string }) {
  await requireAdmin();
  const res = await prisma.whatsAppWhitelist.update({
    where: { id },
    data
  });
  revalidatePath("/dashboard/admin/whatsapp");
  return res;
}

export async function sendTestMessage(id: string) {
  await requireAdmin();
  const entry = await prisma.whatsAppWhitelist.findUnique({ where: { id } });
  if (!entry) throw new Error("Not found");
  
  try {
    const waState = (globalThis as any).WAState;
    if (waState && waState.sock) {
      await waState.sock.sendMessage(entry.phoneNumber, { 
        text: "👋 This is a test message from the Mindzed ERP Dashboard!" 
      });
      return { success: true };
    } else {
      throw new Error("WhatsApp bot is not connected");
    }
  } catch (e: any) {
    console.error("[WA-AI] Test message failed:", e);
    throw new Error(e.message || "Failed to send test message");
  }
}
