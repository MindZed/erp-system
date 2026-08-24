"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    throw new Error("Unauthorized: Admin access required.");
  }
}

// --- DEMO TYPES CRUD ---

export async function getWhatsAppDemoTypes() {
  await requireAdmin();
  return prisma.whatsAppDemoType.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function createDemoType(data: { name: string; systemPrompt: string; businessData?: string; greetingMessage?: string; faqPairs?: string; modelName?: string; apiKey?: string }) {
  await requireAdmin();
  const res = await prisma.whatsAppDemoType.create({
    data
  });
  revalidatePath("/dashboard/admin/whatsapp/demos");
  return res;
}

export async function updateDemoType(id: string, data: any) {
  await requireAdmin();
  const res = await prisma.whatsAppDemoType.update({
    where: { id },
    data
  });
  revalidatePath("/dashboard/admin/whatsapp/demos");
  return res;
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
      console.log(`[WA-AI] Sent whitelist confirmation to ${phoneNumber}`);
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
