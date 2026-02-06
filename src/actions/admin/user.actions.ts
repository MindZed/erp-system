// src/actions/admin/user.actions.ts

"use server";

import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { redirect } from 'next/navigation';
import { auth, signOut } from "@/auth";
import { recordAudit } from "@/lib/audit"; // 1. TACTICAL IMPORT

// --- Types ---
interface UserFormState {
  message: string;
  isSuccess: boolean;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

/**
 * TACTICAL RBAC CHECK (USER SECTOR)
 * Strictly Admin-only. Records breach attempts and extracts to /unauthorized.
 */
const checkAuth = async () => {
  const session = await auth();
  const user = session?.user;
  const role = user?.role as UserRole | undefined;

  // STRICT RULE: Only ADMIN can touch user records
  if (!user || !role || role !== UserRole.ADMIN) {
    // 2. TACTICAL LOG: Record the unauthorized breach attempt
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
// 1. CREATE USER
// ====================================================

export async function createUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  try {
    // Check permissions via the new Gate
    const currentAdmin = await checkAuth();

    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const role = formData.get("role") as UserRole;

    if (!email || !password || !name || !role) {
      return { message: "Error: All fields are required.", isSuccess: false };
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: email.trim(),
          name: name.trim(),
          hashedPassword,
          role,
        },
      });

      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentAdmin.id,
        currentAdmin.role,
        "USER_CREATE",
        newUser.id,
        `Created new user: "${name.trim()}" (${email.trim()}) with role: ${role}`
      );
    });

    return {
      message: `Success: New user '${name.trim()}' created successfully.`,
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

    const userId = formData.get("id") as string;
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const role = formData.get("role") as UserRole;

    if (!userId || !email || !name || !role) {
      return { message: "Error: Missing required fields for update.", isSuccess: false };
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { name: name.trim(), email: email.trim(), role },
      });

      // 3. CENTRALIZED LOGGING
      await recordAudit(
        currentAdmin.id,
        currentAdmin.role,
        "USER_UPDATE",
        userId,
        `Updated user profile for "${name.trim()}". New Role: ${role}`
      );
    });

    redirect(`/dashboard/admin/users?status=success&name=${encodeURIComponent(name.trim())}&action=updated`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    console.error("UPDATE_USER_ERROR", error);
    
    const errMsg = (error && typeof error === "object" && "code" in error && error.code === "P2002") 
      ? "User already exists." 
      : "Update failed.";
    
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent(errMsg)}`);
  }
}

// ====================================================
// 3. DELETE USER
// ====================================================

// src/actions/admin/user.actions.ts

export async function deleteUser(userId: string): Promise<DeleteActionResult> {
  try {
    const currentAdmin = await checkAuth();

    if (!userId) {
       redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Missing User ID.")}`);
    }

    const isSelfDeletion = currentAdmin.id === userId;

    // Fetch user details first so we can log them before they vanish
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });
    
    if (!user) return { success: false, message: "User not found" };

    await prisma.$transaction(async (tx) => {
      // 1. DISCONNECT OLD LOGS
      // This is your safety net. It orphans existing logs so they don't block the delete.
      await tx.auditLog.updateMany({
        where: { userId: userId },
        data: { userId: null } 
      });

      // 2. LOG THE DELETION EVENT
      // Note: We use 'userId' as the targetId HERE because the user 
      // record still exists for this microsecond.
      await recordAudit(
        currentAdmin.id,
        currentAdmin.role,
        "USER_DELETE",
        userId, // We keep the targetId here for the history record
        `DELETED: User "${user.name}" (${user.email}). ${isSelfDeletion ? "Self-deletion performed." : ""}`
      );

      // 3. ACTUAL DELETION
      await tx.user.delete({
        where: { id: userId },
      });
    });

    // 4. POST-DELETION LOGIC
    if (isSelfDeletion) {
      await signOut({ redirectTo: "/login", redirect: true });
    }

    redirect(`/dashboard/admin/users?status=success&name=${encodeURIComponent(user.name || "User")}&action=deleted`);
  } catch (error) {
    // Standard Next.js Redirect handling
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;

    console.error("DELETE_USER_ERROR", error);
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Failed to delete user.")}`);
  }
}