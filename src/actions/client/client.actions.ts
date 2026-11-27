// src/actions/client/client.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { ClientStatus, UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit";
import { clientCreateSchema, clientUpdateSchema } from "@/lib/validations/schemas";

interface ClientFormState {
  message: string;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

const checkAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  const allowedAuth: UserRole[] = [UserRole.ADMIN, UserRole.MANAGER];

  if (!session || !user || !allowedAuth.includes(user.role)) {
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

    const parsed = clientCreateSchema.safeParse({
      name: formData.get("name"),
      companyName: (formData.get("companyName") as string) || null,
      contactEmail: (formData.get("contactEmail") as string) || null,
      phone: (formData.get("phone") as string) || null,
      status: formData.get("status") || ClientStatus.ACTIVE,
      preferredCurrency: (formData.get("preferredCurrency") as string) || "INR",
    });

    if (!parsed.success) {
      return {
        message: `Error: ${parsed.error.issues[0]?.message || "Invalid client data."}`,
      };
    }

    const { name, companyName, contactEmail, phone, status, preferredCurrency } = parsed.data;

    await prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          name,
          companyName: companyName || null,
          contactEmail: contactEmail || null,
          phone: phone || null,
          status,
          preferredCurrency,
        },
      });

      newClientId = client.id;

      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_CREATE",
          targetId: client.id,
          details: `Registered client "${name}" (${companyName || "Individual"}), Currency: ${preferredCurrency}`,
        },
      });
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
  try {
    const currentUser = await checkAuth();

    const parsed = clientUpdateSchema.safeParse({
      id: formData.get("id"),
      name: formData.get("name"),
      companyName: (formData.get("companyName") as string) || null,
      contactEmail: (formData.get("email") as string) || null,
      phone: (formData.get("phone") as string) || null,
      status: formData.get("status"),
      preferredCurrency: (formData.get("preferredCurrency") as string) || "INR",
    });

    if (!parsed.success) {
      return {
        message: `Error: ${parsed.error.issues[0]?.message || "Missing or invalid client fields."}`,
      };
    }

    const { id: clientId, name, companyName, contactEmail, phone, status, preferredCurrency } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: clientId },
        data: {
          name,
          companyName: companyName || null,
          contactEmail: contactEmail || null,
          phone: phone || null,
          status,
          preferredCurrency,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_UPDATE",
          targetId: clientId,
          details: `Updated info for client "${name}". Status: ${status}, Currency: ${preferredCurrency}`,
        },
      });
    });

    revalidatePath("/dashboard/clients");
    revalidatePath(`/dashboard/clients/${clientId}`);
    revalidatePath(`/dashboard/clients/${clientId}/edit`);

    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(name)}&action=updated`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("UPDATE_CLIENT_ERROR", error);
    redirect(`/dashboard/clients?status=error&message=${encodeURIComponent("Update failed.")}`);
  }
}

/**
 * NON-DESTRUCTIVE ARCHIVE CLIENT (Zero Hard Delete)
 * Preserves all related Projects, Invoices, Gateway logs, and Audit Trails forever.
 */
export async function deleteClient(
  clientId: string,
  reason: string = "Archived by Management"
): Promise<DeleteActionResult> {
  try {
    const currentUser = await checkAuth();

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: { name: true, isArchived: true },
    });

    if (!client) return { success: false, message: "Client not found." };
    if (client.isArchived) return { success: false, message: "Client is already archived." };

    await prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: clientId },
        data: {
          isArchived: true,
          status: ClientStatus.INACTIVE,
          archivedAt: new Date(),
          archivedBy: currentUser.id,
          archiveReason: reason,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_ARCHIVE",
          targetId: clientId,
          details: `ARCHIVED (Zero Hard Delete): Client "${client.name}". Reason: ${reason}. Historical projects, invoices & logs preserved.`,
        },
      });
    });

    revalidatePath("/dashboard/clients");
    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(client.name)}&action=archived`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("ARCHIVE_CLIENT_ERROR", error);
    redirect(
      `/dashboard/clients?status=error&message=${encodeURIComponent("Archival failed.")}`
    );
  }
}

export async function restoreClient(clientId: string): Promise<DeleteActionResult> {
  try {
    const currentUser = await checkAuth();

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: { name: true, isArchived: true },
    });

    if (!client) return { success: false, message: "Client not found." };
    if (!client.isArchived) return { success: false, message: "Client is already active." };

    await prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: clientId },
        data: {
          isArchived: false,
          status: ClientStatus.ACTIVE,
          archivedAt: null,
          archivedBy: null,
          archiveReason: null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_RESTORE",
          targetId: clientId,
          details: `RESTORED: Client "${client.name}" restored to active directory.`,
        },
      });
    });

    revalidatePath("/dashboard/clients");
    return { success: true, message: `Client "${client.name}" restored.` };
  } catch (error) {
    console.error("RESTORE_CLIENT_ERROR", error);
    return { success: false, message: "Failed to restore client." };
  }
}
