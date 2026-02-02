// src/actions/client.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { ClientStatus, UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit"; // 1. TACTICAL IMPORT

interface ClientFormState {
  message: string;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

/**
 * TACTICAL RBAC CHECK (CLIENT SECTOR)
 * Now records breach attempts and extracts to /unauthorized.
 */
const checkAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  const allowedAuth: UserRole[] = [UserRole.ADMIN, UserRole.MANAGER];

  if (!session || !user || !allowedAuth.includes(user.role)) {
    // 2. TACTICAL LOG: Record the unauthorized breach attempt
    if (user?.id) {
      await recordAudit(
        user.id,
        user.role || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "CLIENT_GATE",
        `User attempted to access restricted Client management sector.`
      );
    }
    
    redirect("/unauthorized");
  }

  return { id: user.id, role: user.role };
};

/**
 * CREATE CLIENT
 */
export async function createClient(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  let newClientId: string | null = null;

  try {
    const currentUser = await checkAuth();

    const name = formData.get("name") as string;
    const companyName = formData.get("companyName") as string;
    const contactEmail = formData.get("contactEmail") as string;
    const phone = formData.get("phone") as string;
    const status = formData.get("status") as ClientStatus;

    if (!name || name.trim().length === 0) {
      return { message: "Error: Person name is required." };
    }

    await prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          name: name.trim(),
          companyName: companyName?.trim() || null,
          contactEmail: contactEmail?.trim() || null,
          phone: phone?.trim() || null,
          status: status,
        },
      });

      newClientId = client.id;

      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentUser.id,
        currentUser.role,
        "CLIENT_CREATE",
        client.id,
        `Registered contact: "${name.trim()}" representing "${companyName || "N/A"}"`
      );
    });

    revalidatePath("/dashboard/clients");
    
    if (newClientId) {
      redirect(`/dashboard/clients/${newClientId}?status=success&action=created`);
    }

    return { message: "Success: New client created successfully" };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    console.error("CREATE_CLIENT_ERROR", error);
    return { message: "Failed to create client due to an unexpected error." };
  }
}

/**
 * UPDATE CLIENT
 */
export async function updateClient(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  const clientId = formData.get("id") as string;
  try {
    const currentUser = await checkAuth();

    const name = formData.get("name") as string;
    const companyName = formData.get("companyName") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const status = formData.get("status") as ClientStatus;

    if (!clientId || !name || !status) {
      return { message: "Error: Missing required fields for update." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: clientId },
        data: {
          name: name.trim(),
          companyName: companyName?.trim() || null,
          contactEmail: email.trim(),
          phone: phone,
          status: status,
        },
      });

      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentUser.id,
        currentUser.role,
        "CLIENT_UPDATE",
        clientId,
        `Updated info for contact "${name.trim()}". Status: ${status}`
      );
    });

    revalidatePath("/dashboard/clients");
    revalidatePath(`/dashboard/clients/${clientId}`);
    revalidatePath(`/dashboard/clients/${clientId}/edit`);

    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(name.trim())}&action=updated`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("UPDATE_CLIENT_ERROR", error);
    redirect(`/dashboard/clients?status=error&message=${encodeURIComponent("Update failed.")}`);
  }
}

/**
 * DELETE CLIENT
 */
export async function deleteClient(
  clientId: string
): Promise<DeleteActionResult> {
  try {
    const currentUser = await checkAuth();

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: { name: true },
    });
    
    if (!client) return { success: false, message: "Client not found." };

    await prisma.$transaction(async (tx) => {
      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentUser.id,
        currentUser.role,
        "CLIENT_DELETE",
        clientId,
        `DELETED: Contact "${client.name}".`
      );

      await tx.client.delete({
        where: { id: clientId },
      });
    });

    revalidatePath("/dashboard/clients");
    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(client.name)}&action=deleted`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("DELETE_CLIENT_ERROR", error);
    redirect(
      `/dashboard/clients?status=error&message=${encodeURIComponent("Deletion failed.")}`
    );
  }
}