// src/actions/auth/user.password.actions.ts

"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth"; 
import { randomInt } from "crypto";
import { sendPasswordResetEmail } from "@/lib/mail";
import { recordAudit } from "@/lib/audit";
import { UserRole } from "@prisma/client";

/**
 * 1. AUTHENTICATED UPDATE (Logged-in users only)
 */
export async function updatePassword(prevState: any, formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { isSuccess: false, message: "Unauthorized user." };
    }

    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmNewPassword = formData.get("confirmNewPassword") as string;

    if (newPassword !== confirmNewPassword) {
      return { isSuccess: false, message: "New passwords do not match." };
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) return { isSuccess: false, message: "User not found." };

    const isValid = await bcrypt.compare(currentPassword, user.hashedPassword || "");
    if (!isValid) return { isSuccess: false, message: "Current password is incorrect." };

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // ✅ SUCCESS GATE: Update and Log
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { email: session.user.email as string },
        data: { hashedPassword },
      });

      await recordAudit(
        session.user.id as string,
        (session.user as any).role as UserRole,
        "PASSWORD_UPDATE",
        session.user.id as string,
        "User successfully updated their password via profile settings."
      );
    });

    return { isSuccess: true, message: "✅ Password updated successfully." };
  } catch (error) {
    console.error("UPDATE_PASSWORD_ERROR:", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}

/**
 * 2. REQUEST OTP (Forgot Password Flow)
 * (No Logging here as per instructions - only on success/completion)
 */
export async function requestPasswordReset(email: string) {
  // ... (Existing code remains same)
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { isSuccess: true, message: "If an account exists, a clearance code has been sent." };

    const otp = randomInt(100000, 999999).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { email } }),
      prisma.passwordResetToken.create({ data: { email, token: otp, expires } }),
    ]);

    const mailRes = await sendPasswordResetEmail(email, otp);
    if (!mailRes.success) return { isSuccess: false, message: "System failed to dispatch email." };

    return { isSuccess: true, message: "Clearance code dispatched to registered email." };
  } catch (error) {
    console.error("OTP_REQUEST_ERROR", error);
    return { isSuccess: false, message: "System error during reset request." };
  }
}

/**
 * 3. OVERRIDE PASSWORD (Forgot Password Completion)
 */
export async function resetPasswordWithOtp(formData: FormData) {
  try {
    const email = formData.get("email") as string;
    const otp = formData.get("otp") as string;
    const newPassword = formData.get("newPassword") as string;

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: otp },
    });

    if (!resetToken || resetToken.email !== email || new Date() > resetToken.expires) {
      return { isSuccess: false, message: "Invalid or expired clearance code." };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // ✅ SUCCESS GATE: Database update completed, now record the audit
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { email },
        data: { hashedPassword },
      });

      // Token clean-up
      await tx.passwordResetToken.delete({ where: { token: otp } });

      // LOGGING: User is not in session, so we identify by email/id from the update result
      await recordAudit(
        user.id,
        user.role,
        "PASSWORD_FORGOT_RESET",
        user.id,
        `Password reset successfully via OTP verification for: ${email}`
      );
    });

    return { isSuccess: true, message: "Clearance granted. Credentials have been updated." };
  } catch (error) {
    console.error("RESET_PASSWORD_ERROR", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}