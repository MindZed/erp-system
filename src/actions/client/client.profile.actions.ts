// src/actions/client.profile.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { UserRole, ClientStatus } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { recordAudit } from "@/lib/audit"; // 1. TACTICAL IMPORT
import { isManagerOrAdmin } from "@/lib/rbac";

interface ClientFormState {
  message: string;
  isSuccess: boolean;
}

/**
 * TACTICAL RBAC CHECK (CLIENT PROFILE)
 * Records breach attempts and extracts unauthorized users.
 */
const checkAuth = async () => {
  const session = await auth();
  const user = session?.user;
  const role = user?.role as UserRole | undefined;

  if (!user || !role || !isManagerOrAdmin(role)) {
    // 2. TACTICAL LOG: Record the unauthorized breach attempt
    if (user?.id) {
      await recordAudit(
        user.id,
        role || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "CLIENT_PROFILE_GATE",
        `User attempted unauthorized modification of client profile data.`
      );
    }
    redirect("/unauthorized");
  }

  return { id: user.id!, role };
};

/**
 * UPDATES CLIENT PROFILE
 * Purges cache for both the Detail page and the Global List.
 */
export async function updateClientDetails(
  prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  
  try {
    // 1 & 2. Unified Auth & RBAC Check
    const currentUser = await checkAuth();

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

    // 4. Update Transaction (Database + Centralized Audit Log)
    await prisma.$transaction(async (tx) => {
      const updatedClient = await tx.client.update({
        where: { id: clientId },
        data: {
          name: name.trim(),
          companyName: companyName?.trim() || null,
          status: status,
          industry: industry?.trim() || null,
          website: website?.trim() || null,
          address: formData.has("address") ? address?.trim() || null : undefined,
          gstId: gstId?.trim() || null,
          companySize: companySize?.trim() || null,
          ceoName: ceoName?.trim() || null,
          pocName: pocName?.trim() || null,
          pocEmail: pocEmail?.trim() || null,
          pocMobile: pocMobile?.trim() || null,
        },
      });

      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentUser.id,
        currentUser.role,
        "CLIENT_PROFILE_UPDATE",
        clientId,
        `Updated profile for: ${updatedClient.name} @ ${updatedClient.companyName || "N/A"}`
      );
    });

    // 5. CACHE REVALIDATION
    revalidatePath(`/dashboard/clients/${clientId}`);
    revalidatePath(`/dashboard/clients`); 
    
    return { message: "Success: Profile synchronized successfully.", isSuccess: true };

  } catch (error) {
    // Ensure Next.js redirects are not caught as errors
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    
    console.error("CLIENT_UPDATE_ERROR", error);
    return { message: "Error: Failed to update database record.", isSuccess: false };
  }
}