"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { randomInt } from "crypto";
import { sendPasswordResetEmail, sendPasswordChangeWelcomeEmail } from "@/lib/mail";
import { recordAudit } from "@/lib/audit";
import { UserRole } from "@prisma/client";
import { sha256Digest } from "@/lib/crypto";
import { updatePasswordSchema, resetPasswordOtpSchema } from "@/lib/validations/schemas";
import { invalidateUserSecurityCache } from "@/lib/perf-cache";

const MAX_OTP_ATTEMPTS = 5;

/**
 * 1. AUTHENTICATED UPDATE (Logged-in users only)
 */
export async function updatePassword(prevState: any, formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { isSuccess: false, message: "Unauthorized user." };
    }

    const parsed = updatePasswordSchema.safeParse({
      currentPassword: formData.get("currentPassword"),
      newPassword: formData.get("newPassword"),
      confirmNewPassword: formData.get("confirmNewPassword"),
    });

    if (!parsed.success) {
      return {
        isSuccess: false,
        message: parsed.error.issues[0]?.message || "Invalid password input.",
      };
    }

    const { currentPassword, newPassword } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user || !user.isActive) {
      return { isSuccess: false, message: "Account not found or deactivated." };
    }

    const isValid = await bcrypt.compare(currentPassword, user.hashedPassword || "");
    if (!isValid) return { isSuccess: false, message: "Current password is incorrect." };

    const wasFirstLogin = Boolean(user.mustChangePassword);
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { email: session.user.email as string },
        data: {
          hashedPassword,
          mustChangePassword: false,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.user.id as string,
          userRole: (session.user as any).role as UserRole,
          action: "PASSWORD_UPDATE",
          targetId: session.user.id as string,
          details: "User updated their password via Update Password interface.",
        },
      });
    });

    invalidateUserSecurityCache(session.user.id as string);

    // Dispatch welcome & credentials secured email
    if (user.email) {
      sendPasswordChangeWelcomeEmail(
        user.email,
        user.name || "Team Member",
        wasFirstLogin
      ).catch((err) => {
        console.error("[Mail] Failed to dispatch welcome/password change email:", err);
      });
    }

    return {
      isSuccess: true,
      message: wasFirstLogin
        ? "Temporary password updated successfully. Terminating initial setup session for security verification..."
        : "✅ Password updated successfully.",
      wasFirstLogin,
    };
  } catch (error) {
    console.error("UPDATE_PASSWORD_ERROR:", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}

/**
 * 2. REQUEST OTP (Forgot Password Flow)
 */
export async function requestPasswordReset(email: string) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.isActive) {
      return { isSuccess: true, message: "If an account exists, a clearance code has been sent." };
    }

    const otp = randomInt(100000, 999999).toString();
    const tokenHash = sha256Digest(`${normalizedEmail}:${otp}`);
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { email: normalizedEmail } }),
      prisma.passwordResetToken.create({
        data: { email: normalizedEmail, tokenHash, attempts: 0, expires },
      }),
    ]);

    const mailRes = await sendPasswordResetEmail(normalizedEmail, otp);
    if (!mailRes.success) return { isSuccess: false, message: "System failed to dispatch email." };

    return { isSuccess: true, message: "Clearance code dispatched to registered email." };
  } catch (error) {
    console.error("OTP_REQUEST_ERROR", error);
    return { isSuccess: false, message: "System error during reset request." };
  }
}

/**
 * 3. OVERRIDE PASSWORD (Forgot Password Completion with Brute-Force Protection)
 */
export async function resetPasswordWithOtp(formData: FormData) {
  try {
    const parsed = resetPasswordOtpSchema.safeParse({
      email: formData.get("email"),
      otp: formData.get("otp"),
      newPassword: formData.get("newPassword"),
    });

    if (!parsed.success) {
      return {
        isSuccess: false,
        message: parsed.error.issues[0]?.message || "Invalid reset request.",
      };
    }

    const { email, otp, newPassword } = parsed.data;

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: { email },
      orderBy: { createdAt: "desc" },
    });

    if (!resetToken || new Date() > resetToken.expires) {
      return { isSuccess: false, message: "Invalid or expired clearance code." };
    }

    if (resetToken.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.passwordResetToken.delete({ where: { id: resetToken.id } });
      return {
        isSuccess: false,
        message: "Too many incorrect attempts. Please request a new clearance code.",
      };
    }

    const providedHash = sha256Digest(`${email}:${otp}`);
    if (resetToken.tokenHash !== providedHash) {
      await prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { attempts: { increment: 1 } },
      });
      const remaining = MAX_OTP_ATTEMPTS - (resetToken.attempts + 1);
      return {
        isSuccess: false,
        message:
          remaining > 0
            ? `Incorrect clearance code (${remaining} attempt${remaining === 1 ? "" : "s"} remaining).`
            : "Too many incorrect attempts. Please request a new clearance code.",
      };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const updatedUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { email },
        data: { hashedPassword, mustChangePassword: false },
      });

      await tx.passwordResetToken.deleteMany({ where: { email } });

      await recordAudit(
        user.id,
        user.role,
        "PASSWORD_FORGOT_RESET",
        user.id,
        `Password reset successfully via OTP verification for: ${email}`
      );
      return { id: user.id, email: user.email, name: user.name };
    });

    invalidateUserSecurityCache(updatedUser.id);

    if (updatedUser.email) {
      sendPasswordChangeWelcomeEmail(
        updatedUser.email,
        updatedUser.name || "Team Member",
        false
      ).catch((err) => {
        console.error("[Mail] Failed to dispatch password reset confirmation email:", err);
      });
    }

    return { isSuccess: true, message: "Clearance granted. Credentials have been updated." };
  } catch (error) {
    console.error("RESET_PASSWORD_ERROR", error);
    return { isSuccess: false, message: "An unexpected error occurred." };
  }
}
