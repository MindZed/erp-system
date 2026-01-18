// src/actions/admin/user.actions.ts

"use server";

import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { redirect } from 'next/navigation';
import { auth, signOut } from "@/auth";

// --- Types ---
interface UserFormState {
  message: string;
  isSuccess: boolean;
}

interface DeleteActionResult {
  success: boolean;
  message: string;
}

// --- RBAC CHECK (Friend's Logic) ---
// Throws an error if the user is not authenticated or not an ADMIN.
const checkAuth = async () => {
  const session = await auth();
  const role = (session?.user as any)?.role;
  const allowedAuth = [UserRole.ADMIN];

  if (!session || !session.user || !allowedAuth.includes(role)) {
    throw new Error("Not Authorized: Access Denied");
  }
  return session.user;
};
// --- End RBAC Check ---


// src/actions/admin/user.actions.ts

// ====================================================
// 1. CREATE USER
// ====================================================

export async function createUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  // 1. Check permissions immediately
  let currentAdmin;
  try {
    currentAdmin = await checkAuth();
  } catch (error) {
    return { message: "Error: You are not authorized to create users.", isSuccess: false };
  }

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as UserRole;

  if (!email || !password || !name || !role) {
    return { message: "Error: All fields are required.", isSuccess: false };
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);

    // ✅ Transaction: Create User + Log
    await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: email.trim(),
          name: name.trim(),
          hashedPassword,
          role,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_CREATE",
          targetId: newUser.id,
          details: `Created new user: "${name.trim()}" (${email.trim()}) with role: ${role}`,
        },
      });
    });

    return {
      message: `Success: New user '${name.trim()}' created successfully. (ID: ${Date.now()})`,
      isSuccess: true,
    };
  } catch (error) {
    console.error("CREATE_USER_ERROR", error);
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return { message: `Error: A user with this email already exists. ${Date.now()}`, isSuccess: false };
    }

    return { message: `Failed to create user due to an unexpected error. ${Date.now()}`, isSuccess: false };
  }
}

// ====================================================
// 2. UPDATE USER
// ====================================================

export async function updateUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  let currentAdmin;
  try {
    currentAdmin = await checkAuth();
  } catch (error) {
    throw new Error("Not Authorized: Access Denied");
  }

  const userId = formData.get("id") as string;
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const role = formData.get("role") as UserRole;

  if (!userId || !email || !name || !role) {
    return { message: "Error: Missing required fields for update.", isSuccess: false };
  }

  try {
    // ✅ Transaction: Update User + Log
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { name: name.trim(), email: email.trim(), role },
      }),
      prisma.auditLog.create({
        data: {
          userId: currentAdmin.id,
          userRole: currentAdmin.role,
          action: "USER_UPDATE",
          targetId: userId,
          details: `Updated user profile for "${name.trim()}". New Role: ${role}`,
        },
      }),
    ]);

    redirect(`/dashboard/admin/users?status=success&name=${encodeURIComponent(name.trim())}&action=updated`);
  } catch (error) {
    console.error("UPDATE_USER_ERROR", error);
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;
    
    const errMsg = (error && typeof error === "object" && "code" in error && error.code === "P2002") 
      ? "User already exists." 
      : "Update failed.";
    
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent(errMsg)}`);
  }
}

// ====================================================
// 3. DELETE USER
// ====================================================

export async function deleteUser(userId: string): Promise<DeleteActionResult> {
  let currentUser;
  try {
    currentUser = await checkAuth();
  } catch (error) {
    return { success: false, message: "Not Authorized: Access Denied" };
  }

  if (!userId) {
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Missing User ID for deletion.")}`);
  }

  try {
    const isSelfDeletion = currentUser.id === userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });
    
    if (!user) return { success: false, message: "User not found" };

    // ✅ Transaction: Log + Delete
    await prisma.$transaction([
      prisma.auditLog.create({
        data: {
          userId: currentUser.id,
          userRole: currentUser.role,
          action: "USER_DELETE",
          targetId: userId,
          details: `DELETED: User "${user.name}" (${user.email}). ${isSelfDeletion ? "Self-deletion performed." : ""}`,
        },
      }),
      prisma.user.delete({
        where: { id: userId },
      }),
    ]);

    if (isSelfDeletion) {
      await signOut({ redirectTo: "/login", redirect: true });
    }

    redirect(`/dashboard/admin/users?status=success&name=${encodeURIComponent(user.name || "User")}&action=deleted`);
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) throw error;

    console.error("DELETE_USER_ERROR", error);
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent("Failed to delete user. Check for related records.")}`);
  }
}