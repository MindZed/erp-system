// src/actions/auth/logout.action.ts

"use server";

import { recordAudit } from "@/lib/audit";
import { signOut } from "@/auth";
import { UserRole } from "@prisma/client";

export async function handleSignOut(userId: string, role: UserRole) {
  try {
    // 🛡️ TACTICAL: Log FIRST.
    if (userId) {
      await recordAudit(
        userId,
        role,
        "AUTH_SIGN_OUT",
        "SESSION",
        "User manually terminated their active session."
      );
    }
  } catch (error) {
    console.error("LOGOUT_AUDIT_ERROR:", error);
  }

  // 🛡️ TACTICAL: Redirect SECOND. 
  // We use the server-side signOut from @/auth
  await signOut({ redirectTo: "/login" });
}