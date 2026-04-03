// src/actions/user.profile.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { recordAudit } from "@/lib/audit"; 

interface ProfileFormState {
  message: string;
  isSuccess: boolean;
}

/**
 * UPDATES USER PROFESSIONAL PROFILE
 */
export async function updateProfileDetails(
  prevState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const session = await auth();
  const currentUser = session?.user;
  const currentRole = currentUser?.role as UserRole | undefined;

  // 1. Authentication Check
  if (!currentUser?.id) {
    return { message: "Error: You must be logged in.", isSuccess: false };
  }

  const userId = formData.get("userId") as string;
  const bio = formData.get("bio") as string;
  const mobile = formData.get("mobile") as string;
  const cvUrl = formData.get("cvUrl") as string;
  const skillsRaw = formData.get("skills") as string;

  // 2. Authorization (RBAC)
  const isSelf = currentUser.id === userId;
  const isAdmin = currentRole === UserRole.ADMIN;

  if (!isSelf && !isAdmin) {
    await recordAudit(
      currentUser.id,
      currentRole || "UNKNOWN",
      "SECURITY_UNAUTHORIZED_ACCESS",
      "USER_PROFILE_GATE",
      `User attempted to modify unauthorized profile (Target ID: ${userId}).`
    );
    
    redirect("/unauthorized");
  }

  try {
    // 3. Data Processing
    const skillsArray = skillsRaw 
      ? skillsRaw.split(",").map((s) => s.trim()).filter((s) => s !== "") 
      : [];

    // 4. Update Transaction
    await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          bio: bio?.trim() || null,
          mobile: mobile?.trim() || null,
          cvUrl: cvUrl?.trim() || null,  // ✅ No longer restricted
          skills: skillsArray,           // ✅ No longer restricted
        },
      });

      // 5. CENTRALIZED LOGGING
      await recordAudit(
        currentUser.id,
        currentRole!,
        "USER_PROFILE_UPDATE",
        userId,
        isSelf 
          ? "User updated their own professional profile details." 
          : `Admin updated profile for user: ${updatedUser.name || updatedUser.email}`
      );
    });

    revalidatePath("/dashboard/profile");
    if (!isSelf) revalidatePath(`/dashboard/admin/users/${userId}`);

    return { message: "Success: Profile updated successfully.", isSuccess: true };

  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    
    console.error("PROFILE_UPDATE_ERROR", error);
    return { 
      message: "Error: Failed to update profile record.", 
      isSuccess: false 
    };
  }
}