// src/actions/client.profile.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { UserRole, ClientStatus } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

interface ClientFormState {
  message: string;
  isSuccess: boolean;
}

/**
 * UPDATES CLIENT PROFILE
 * Purges cache for both the Detail page and the Global List.
 */
export async function updateClientDetails(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  const session = await auth();
  
  // 1. Authentication Check
  if (!session?.user?.id) {
    return { message: "Error: You must be logged in.", isSuccess: false };
  }

  // 2. Authorization (RBAC)
  const role = (session.user as { role: UserRole }).role;
  const isAuthorized = role === UserRole.ADMIN || role === UserRole.MANAGER;

  if (!isAuthorized) {
    return { message: "Error: Not authorized to manage client profiles.", isSuccess: false };
  }

  // 3. Extract Data
  const clientId = formData.get("clientId") as string;
  const name = formData.get("name") as string; 
  const companyName = formData.get("companyName") as string; 
  const status = formData.get("status") as ClientStatus;
  
  const industry = formData.get("industry") as string;
  const website = formData.get("website") as string;
  const address = formData.get("address") as string;
  const gstId = formData.get("gstId") as string;
  const companySize = formData.get("companySize") as string;
  const ceoName = formData.get("ceoName") as string;
  const pocName = formData.get("pocName") as string;
  const pocEmail = formData.get("pocEmail") as string;
  const pocMobile = formData.get("pocMobile") as string;

  // Validation
  if (!name || name.trim().length === 0) {
    return { message: "Error: Contact Person Name is required.", isSuccess: false };
  }

  try {
    // 4. Update Transaction (Database + Audit Log)
    await prisma.$transaction(async (tx) => {
      const updatedClient = await tx.client.update({
        where: { id: clientId },
        data: {
          name: name.trim(),
          companyName: companyName?.trim() || null,
          status: status,
          industry: industry?.trim() || null,
          website: website?.trim() || null,
          address: address?.trim() || null,
          gstId: gstId?.trim() || null,
          companySize: companySize?.trim() || null,
          ceoName: ceoName?.trim() || null,
          pocName: pocName?.trim() || null,
          pocEmail: pocEmail?.trim() || null,
          pocMobile: pocMobile?.trim() || null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.user.id as string,
          userRole: role,
          action: "CLIENT_UPDATE",
          targetId: clientId,
          details: `Updated profile for: ${updatedClient.name} @ ${updatedClient.companyName || "N/A"}`,
        },
      });
    });

    // 5. CACHE REVALIDATION (The Secret Sauce)
    // This refreshes the "Left Card" and "Header" on the current page
    revalidatePath(`/dashboard/clients/${clientId}`);
    
    // This refreshes the "Client Action List" table to show name/company changes
    revalidatePath(`/dashboard/clients`); 
    
    return { message: "Success: Profile synchronized successfully.", isSuccess: true };

  } catch (error) {
    console.error("CLIENT_UPDATE_ERROR", error);
    return { message: "Error: Failed to update database record.", isSuccess: false };
  }
}