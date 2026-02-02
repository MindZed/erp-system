// src/actions/user.profile.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

interface ProfileFormState {
  message: string;
  isSuccess: boolean;
}

/**
 * UPDATES USER PROFESSIONAL PROFILE
 * Strictly Build-Safe & ESLint-Safe
 */
export async function updateProfileDetails(
  prevState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const session = await auth();
  
  // 1. Authentication & ID Check
  if (!session?.user?.id) {
    return { message: "Error: You must be logged in.", isSuccess: false };
  }

  const userId = formData.get("userId") as string;
  const bio = formData.get("bio") as string;
  const mobile = formData.get("mobile") as string;
  const cvUrl = formData.get("cvUrl") as string;
  const skillsRaw = formData.get("skills") as string;

  // 2. Authorization (RBAC)
  const isSelf = session.user.id === userId;
  const isAdmin = (session.user as { role: UserRole }).role === UserRole.ADMIN;

  if (!isSelf && !isAdmin) {
    return { message: "Error: Not authorized to edit this profile.", isSuccess: false };
  }

  try {
    // 3. Data Processing
    const skillsArray = skillsRaw 
      ? skillsRaw.split(",").map((s) => s.trim()).filter((s) => s !== "") 
      : [];

    // 4. Update Transaction (Database + Audit Log)
    await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          bio: bio?.trim() || null,
          mobile: mobile?.trim() || null,
          // Users update their bio; Admins can update the CV Link and skills
          ...(isAdmin && {
            cvUrl: cvUrl?.trim() || null,
            skills: skillsArray,
          }),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.user.id as string,
          userRole: (session.user as { role: UserRole }).role,
          action: "USER_UPDATE",
          targetId: userId,
          details: isSelf 
            ? "User updated their own professional profile details." 
            : `Admin updated profile for user: ${updatedUser.name || updatedUser.email}`,
        },
      });
    });

    revalidatePath("/dashboard/profile");
    return { message: "Success: Profile updated successfully.", isSuccess: true };

  } catch (error) {
    console.error("PROFILE_UPDATE_ERROR", error);
    return { 
      message: `Error: Failed to update profile. ${Date.now()}`, 
      isSuccess: false 
    };
  }
}