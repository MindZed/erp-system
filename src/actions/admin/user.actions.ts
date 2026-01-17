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


// ====================================================
// 1. CREATE USER
// ====================================================

export async function createUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  // 1. Check permissions immediately
  try {
    await checkAuth();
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

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof name !== "string"
  ) {
    return { message: "Error: Invalid field format.", isSuccess: false };
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        email: email.trim(),
        name: name.trim(),
        hashedPassword,
        role,
      },
    });

    // Success flow (returns message/state to the form)
    return {
      message: `Success: New user '${name.trim()}' created successfully. (ID: ${Date.now()})`,
      isSuccess: true,
    };
  } catch (error) {
    console.error("CREATE_USER_ERROR", error);

    if ((error as Error).message.includes("NEXT_REDIRECT")) {
      throw error;
    }
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        message: `Error: A user with this email already exists. ${Date.now()}`,
        isSuccess: false,
      };
    }

    return {
      message: `Failed to create user due to an unexpected error. ${Date.now()}`,
      isSuccess: false,
    };
  }
}

// ====================================================
// 2. UPDATE USER
// ====================================================

export async function updateUser(
  prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  // 1. Check permissions immediately
  try {
    await checkAuth();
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
    await prisma.user.update({
      where: { id: userId },
      data: { name: name.trim(), email: email.trim(), role },
    });

    // Success flow (redirects with status flag)
    redirect(
      `/dashboard/admin/users?status=success&name=${encodeURIComponent(
        name.trim()
      )}&action=updated`
    );
  } catch (error) {
    console.error("UPDATE_USER_ERROR", error);

    // Check for NEXT_REDIRECT signal and re-throw it.
    if ((error as Error).message.includes("NEXT_REDIRECT")) {
      throw error;
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      redirect(
        `/dashboard/admin/users?status=error&message=${encodeURIComponent(
          "User already exists."
        )}`
      );
    }

    redirect(
      `/dashboard/admin/users?status=error&message=${encodeURIComponent(
        "Update failed."
      )}`
    );
  }
}

// ====================================================
// 3. DELETE USER
// ====================================================

export async function deleteUser(userId: string): Promise<DeleteActionResult> {
  // 1. Check permissions and get current user session
  let currentUser;
  try {
    currentUser = await checkAuth(); // checkAuth already calls auth() and returns the user
  } catch (error) {
    return { success: false, message: "Not Authorized: Access Denied" };
  }

  if (!userId) {
    redirect(
      `/dashboard/admin/users?status=error&message=${encodeURIComponent(
        "Missing User ID for deletion."
      )}`
    );
  }

  try {
    // 2. Identify if this is a self-deletion
    const isSelfDeletion = currentUser.id === userId;

    // Fetch user name BEFORE deletion
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });
    const userName = user?.name || "User";

    // 3. Perform the deletion
    await prisma.user.delete({
      where: { id: userId },
    });

    // 4. If the user deleted themselves, force a logout
    if (isSelfDeletion) {
      // This will clear the session and redirect them to the login page
      await signOut({ redirectTo: "/login", redirect: true });
    }

    // SUCCESS: Normal redirect for deleting other users
    redirect(
      `/dashboard/admin/users?status=success&name=${encodeURIComponent(
        userName
      )}&action=deleted`
    );
  } catch (error) {
    if ((error as Error).message.includes("NEXT_REDIRECT")) {
      throw error;
    }

    console.error("DELETE_USER_ERROR", error);
    redirect(
      `/dashboard/admin/users?status=error&message=${encodeURIComponent(
        "Failed to delete user. Check for active sessions or related records."
      )}`
    );
  }
}