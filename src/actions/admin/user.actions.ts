// src/actions/admin/user.actions.ts

"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/auth";
import { recordAudit } from "@/lib/audit";
import { sendOnboardingEmail } from "@/lib/mail";
import { createUserSchema, updateUserSchema } from "@/lib/validations/schemas";
import { invalidateDashboardCache, invalidateUserSecurityCache } from "@/lib/perf-cache";

interface UserFormState {
  message: string;
  isSuccess: boolean;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

const checkAuth = async () => {
  const session = await auth();
  const user = session?.user;
  const role = user?.role as UserRole | undefined;

  if (!user || !role || role !== UserRole.ADMIN) {
    if (user?.id) {
      await recordAudit(
        user.id,
        role || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "ADMIN_USER_GATE",
        `User attempted unauthorized access to ADMIN User Management sector.`
      );
    }

    redirect("/unauthorized");
  }

  return { id: user.id!, role };
};

// ====================================================
// 1. CREATE USER (Admin/HR Only + Welcome Email + Forced Rotation)
// ====================================================

export async function createUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  try {
    const currentAdmin = await checkAuth();

    const parsed = createUserSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
      department: (formData.get("department") as string) || null,
      designation: (formData.get("designation") as string) || null,
    });

    if (!parsed.success) {
      return {
        message: `Error: ${parsed.error.issues[0]?.message || "Invalid input."}`,
        isSuccess: false,
      };
    }

    const { name, email, password, role, department, designation } = parsed.data;
    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          name,
          hashedPassword,
          role,
          department: department || null,
          designation: designation || null,
          isActive: true,
          mustChangePassword: true,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_CREATE",
          targetId: newUser.id,
          details: `Provisioned user "${name}" (${email}) with role ${role}. Mandatory password change enabled.`,
        },
      });
    });

    const roleLabel = role.charAt(0) + role.slice(1).toLowerCase();
    const mailResult = await sendOnboardingEmail(email, name, password, roleLabel);

    invalidateDashboardCache();
    revalidatePath("/dashboard/admin/users");

    if (!mailResult.success) {
      console.warn(`User ${email} created, but onboarding email failed to send.`);
      return {
        message: `Warning: User '${name}' created, but welcome email dispatch failed.`,
        isSuccess: true,
      };
    }

    return {
      message: `Success: '${name}' provisioned and welcome credentials emailed.`,
      isSuccess: true,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;

    console.error("CREATE_USER_ERROR", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return { message: "Error: A user with this email already exists.", isSuccess: false };
    }
    return { message: "Failed to create user due to an unexpected error.", isSuccess: false };
  }
}

// ====================================================
// 2. UPDATE USER
// ====================================================

export async function updateUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  try {
    const currentAdmin = await checkAuth();

    const parsed = updateUserSchema.safeParse({
      id: formData.get("id"),
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
      department: (formData.get("department") as string) || null,
      designation: (formData.get("designation") as string) || null,
    });

    if (!parsed.success) {
      return {
        message: `Error: ${parsed.error.issues[0]?.message || "Invalid input."}`,
        isSuccess: false,
      };
    }

    const { id: userId, name, email, role, department, designation } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          name,
          email,
          role,
          ...(department !== undefined ? { department } : {}),
          ...(designation !== undefined ? { designation } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_UPDATE",
          targetId: userId,
          details: `Updated user profile for "${name}". Role: ${role}`,
        },
      });
    });

    invalidateUserSecurityCache(userId);
    invalidateDashboardCache();
    revalidatePath("/dashboard/admin/users");
    redirect(`/dashboard/admin/users?status=success&name=${encodeURIComponent(name)}&action=updated`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    console.error("UPDATE_USER_ERROR", error);

    const errMsg =
      error && typeof error === "object" && "code" in error && error.code === "P2002"
        ? "User email already exists."
        : "Update failed.";

    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent(errMsg)}`);
  }
}

// ====================================================
// 3. NON-DESTRUCTIVE OFFBOARD / DEACTIVATE USER (Zero Hard Delete)
// ====================================================

export async function deleteUser(
  userId: string,
  reason: string = "Offboarded by Administrator"
): Promise<DeleteActionResult> {
  try {
    const currentAdmin = await checkAuth();

    if (!userId) {
      redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Missing User ID.")}`);
    }

    const isSelfDeactivation = currentAdmin.id === userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, role: true, isActive: true },
    });

    if (!user) return { success: false, message: "User not found" };

    if (user.role === UserRole.ADMIN && currentAdmin.id !== userId) {
      return { success: false, message: "Security Breach: You cannot deactivate another Administrator!" };
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedBy: currentAdmin.id,
          deactivateReason: reason,
        },
      });

      // Clear active DB sessions if any exist
      await tx.session.deleteMany({ where: { userId } });

      await tx.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_DEACTIVATE",
          targetId: userId,
          details: `DEACTIVATED (Zero Hard Delete): "${user.name}" (${user.email}). Reason: ${reason}. Historical records preserved.`,
        },
      });
    });

    invalidateUserSecurityCache(userId);
    invalidateDashboardCache();

    if (isSelfDeactivation) {
      await signOut({ redirectTo: "/login", redirect: true });
    }

    revalidatePath("/dashboard/admin/users");
    redirect(
      `/dashboard/admin/users?status=success&name=${encodeURIComponent(user.name || "User")}&action=deactivated`
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;

    console.error("DEACTIVATE_USER_ERROR", error);
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Failed to deactivate user.")}`);
  }
}

export async function reactivateUser(userId: string): Promise<DeleteActionResult> {
  try {
    const currentAdmin = await checkAuth();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, isActive: true },
    });

    if (!user) return { success: false, message: "User not found." };
    if (user.isActive) return { success: false, message: "User is already active." };

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          isActive: true,
          deactivatedAt: null,
          deactivatedBy: null,
          deactivateReason: null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_REACTIVATE",
          targetId: userId,
          details: `REACTIVATED: "${user.name}" (${user.email}) restored to active directory.`,
        },
      });
    });

    invalidateUserSecurityCache(userId);
    invalidateDashboardCache();
    revalidatePath("/dashboard/admin/users");
    return { success: true, message: `User "${user.name}" reactivated.` };
  } catch (error) {
    console.error("REACTIVATE_USER_ERROR", error);
    return { success: false, message: "Failed to reactivate user." };
  }
}
