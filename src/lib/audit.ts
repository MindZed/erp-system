// src/lib/audit.ts

import prisma from "@/lib/prisma";

/**
 * TACTICAL AUDIT LOGGER
 * Centralized function to record system and security events.
 */
export async function recordAudit(
  userId: string,
  role: string,
  action: string,
  targetId: string,
  details: string
) {
  try {
    // 🛡️ TACTICAL: Return the promise so the caller can 'await' completion
    return await prisma.auditLog.create({
      data: {
        userId,
        userRole: role,
        action: action.toUpperCase(),
        targetId,
        details,
      },
    });
  } catch (error) {
    console.error("AUDIT_LOG_FAILURE:", error);
    // Return null so the UI doesn't crash if logging fails
    return null;
  }
}