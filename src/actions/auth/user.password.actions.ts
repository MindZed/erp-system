// src/actions/auth/user.password.actions.ts

"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth"; 
import { randomInt } from "crypto";
import { sendPasswordResetEmail } from "@/lib/mail";

/**
 * 1. AUTHENTICATED UPDATE (Logged-in users only)
 * For updating password via profile settings.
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

    if (!user) {
      return { isSuccess: false, message: "User not found." };
    }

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

/**
 * 2. REQUEST OTP (Forgot Password Flow)
 * Generates OTP and dispatches via Resend.
 */
export async function requestPasswordReset(email: string) {
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    // Security: Return success even if user doesn't exist to prevent email harvesting
    if (!user) {
      return { isSuccess: true, message: "If an account exists, a clearance code has been sent." };
    }

    const otp = randomInt(100000, 999999).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 Minute window

    // Save to DB (Transactional)
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { email } }),
      prisma.passwordResetToken.create({
        data: { email, token: otp, expires },
      }),
    ]);

    // Dispatch via Resend Mailer
    const mailRes = await sendPasswordResetEmail(email, otp);

    if (!mailRes.success) {
      return { isSuccess: false, message: "System failed to dispatch email. Please try again later." };
    }

    // Still log for local debugging
    console.log(`[TACTICAL DISPATCH] OTP for ${email}: ${otp}`); 

    return { isSuccess: true, message: "Clearance code dispatched to registered email." };
  } catch (error) {
    console.error("OTP_REQUEST_ERROR", error);
    return { isSuccess: false, message: "System error during reset request." };
  }
}

/**
 * 3. OVERRIDE PASSWORD (Forgot Password Completion)
 * Validates OTP and sets the new password.
 */
export async function resetPasswordWithOtp(formData: FormData) {
  try {
    const email = formData.get("email") as string;
    const otp = formData.get("otp") as string;
    const newPassword = formData.get("newPassword") as string;

    // 1. Validate Token identity and expiration
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: otp },
    });

    if (!resetToken || resetToken.email !== email || new Date() > resetToken.expires) {
      return { isSuccess: false, message: "Invalid or expired clearance code." };
    }

    // 2. Hash and Update credentials
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    await prisma.$transaction([
      prisma.user.update({
        where: { email },
        data: { hashedPassword },
      }),
      // Burn the token immediately after successful use
      prisma.passwordResetToken.delete({
        where: { token: otp },
      }),
    ]);

    return { isSuccess: true, message: "Clearance granted. Credentials have been updated." };
  } catch (error) {
    console.error("RESET_PASSWORD_ERROR", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}