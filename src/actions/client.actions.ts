// src/actions/client.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { ClientStatus, UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

interface ClientFormState {
  message: string;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

const checkAuth = async () => {
  const session = await auth();
  const role = (session?.user as any)?.role;
  const allowedAuth = [UserRole.ADMIN, UserRole.MANAGER];

  if (!session || !session.user || !allowedAuth.includes(role)) {
    throw new Error("Not Authorized: Access Denied");
  }
  return {
    id: session.user.id,
    role: role
  };
};

export async function createClient(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  try {
    const currentUser = await checkAuth();

    const name = formData.get("name") as string;
    const contactEmail = formData.get("contactEmail") as string;
    const phone = formData.get("phone") as string;
    const status = formData.get("status") as ClientStatus;

    if (!name || name.trim().length === 0) {
      return { message: "Error: Client name is required." };
    }

    // ✅ Transaction: Create Client + Log
    await prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          name: name.trim(),
          contactEmail: contactEmail.trim() || null,
          phone: phone.trim() || null,
          status: status,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_CREATE",
          targetId: client.id,
          details: `Created new client: "${name.trim()}" | Contact: ${contactEmail || "N/A"}`,
        },
      });
    });

    revalidatePath("/dashboard/clients");
    return { message: `Success: New client ${name} created successfully` };
  } catch (error) {
    console.error("CREATE_CLIENT_ERROR", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return { message: "Error: A client with this name already exists." };
    }
    return { message: "Failed to create client due to an unexpected error." };
  }
}

export async function updateClient(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  try {
    const currentUser = await checkAuth();

    const clientId = formData.get("id") as string;
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const status = formData.get("status") as ClientStatus;

    if (!clientId || !email || !name || !status) {
      return { message: "Error: Missing required fields for update." };
    }

    // ✅ Transaction: Update Client + Log
    await prisma.$transaction([
      prisma.client.update({
        where: { id: clientId },
        data: {
          name: name.trim(),
          contactEmail: email.trim(),
          phone: phone,
          status: status,
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_UPDATE",
          targetId: clientId,
          details: `Updated client info for "${name.trim()}". Status changed to: ${status}`,
        },
      }),
    ]);

    revalidatePath("/dashboard/clients");
    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(name.trim())}&action=updated`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("UPDATE_CLIENT_ERROR", error);
    redirect(`/dashboard/clients?status=error&message=${encodeURIComponent("Update failed.")}`);
  }
}

export async function deleteClient(
  clientId: string
): Promise<DeleteActionResult> {
  try {
    const currentUser = await checkAuth();

    if (!clientId) {
      redirect(`/dashboard/clients?status=error&message=${encodeURIComponent("Missing Client ID for deletion.")}`);
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: { name: true },
    });
    
    if (!client) return { success: false, message: "Client not found." };

    // ✅ Transaction: Log + Delete
    await prisma.$transaction([
      prisma.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "CLIENT_DELETE",
          targetId: clientId,
          details: `DELETED: Client "${client.name}". All associated project records may be affected.`,
        },
      }),
      prisma.client.delete({
        where: { id: clientId },
      }),
    ]);

    revalidatePath("/dashboard/clients");
    redirect(
      `/dashboard/clients?status=success&name=${encodeURIComponent(client.name)}&action=deleted`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    console.error("DELETE_CLIENT_ERROR", error);
    redirect(
      `/dashboard/clients?status=error&message=${encodeURIComponent(
        "Failed to delete client. Check for related records (e.g. active projects)."
      )}`
    );
  }
}