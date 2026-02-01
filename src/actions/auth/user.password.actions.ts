// src/actions/auth/user.password.actions.ts

"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth"; 

// prevState is required for useActionState
export async function updatePassword(prevState: any, formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { isSuccess: false, message: "Unauthorized user." };
    }

    // Extract data from FormData
    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmNewPassword = formData.get("confirmNewPassword") as string;

    // Validation
    if (newPassword !== confirmNewPassword) {
      return { isSuccess: false, message: "New passwords do not match." };
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return { isSuccess: false, message: "User not found." };
    }

    // Handle hashed password comparison
    const isValid = await bcrypt.compare(currentPassword, user.hashedPassword || "");
    if (!isValid) {
      return { isSuccess: false, message: "Current password is incorrect." };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { email: session.user.email },
      data: { hashedPassword },
    });

    return { isSuccess: true, message: "✅ Password updated successfully." };
  } catch (error) {
    console.error("UPDATE_PASSWORD_ERROR:", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}