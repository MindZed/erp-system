import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { recordAudit } from "@/lib/audit";
import { authConfig } from "@/auth.config";

export const authOptions: NextAuthConfig = {
  ...authConfig,
  adapter: PrismaAdapter(prisma) as any,

  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        if (
          !credentials ||
          typeof credentials.email !== "string" ||
          typeof credentials.password !== "string"
        ) {
          throw new Error("Invalid credentials");
        }

        const normalizedEmail = credentials.email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!user || !user.hashedPassword) {
          await recordAudit(
            "SYSTEM",
            "GUEST",
            "AUTH_FAILURE",
            "LOGIN_FORM",
            `Failed login attempt: Email ${normalizedEmail} not found.`
          );
          throw new Error("Invalid Email or Password!");
        }

        if (!user.isActive) {
          await recordAudit(
            user.id,
            user.role,
            "AUTH_BLOCKED_DEACTIVATED",
            user.id,
            `Blocked login attempt for deactivated account: ${user.email}.`
          );
          throw new Error("Account deactivated. Contact System Administrator.");
        }

        const valid = await bcrypt.compare(
          credentials.password,
          user.hashedPassword
        );

        if (!valid) {
          await recordAudit(
            user.id,
            user.role,
            "AUTH_FAILURE",
            user.id,
            `Failed login attempt: Incorrect password for ${user.email}.`
          );
          throw new Error("Invalid Email or Password!");
        }

        return user;
      },
    }),
  ],

  events: {
    async signIn({ user }) {
      if (user?.id) {
        await recordAudit(
          user.id,
          (user as any).role || "UNKNOWN",
          "AUTH_SIGN_IN",
          user.id,
          `User ${user.email} successfully established a secure session.`
        );
      }
    },

    async signOut(message) {
      const token = ("token" in message ? message.token : null) as any;
      const session = ("session" in message ? message.session : null) as any;

      const userId = token?.id || session?.user?.id;
      const userRole = token?.role || session?.user?.role || "UNKNOWN";

      if (userId) {
        await recordAudit(
          userId,
          userRole,
          "AUTH_SIGN_OUT",
          "SESSION",
          `User session terminated. Extraction complete.`
        );
      }
    },
  },

  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as any).role as UserRole;
        token.accountRole = token.role;
        token.isActive = (user as any).isActive ?? true;
        token.mustChangePassword = (user as any).mustChangePassword ?? false;
      } else if (token?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, isActive: true, mustChangePassword: true },
        });
        if (!dbUser?.isActive) return null;
        const previous = token.role;
        const requested = trigger === "update" ? session?.workspace : undefined;
        token.accountRole = dbUser.role;
        token.isActive = dbUser.isActive;
        token.mustChangePassword = dbUser.mustChangePassword;
        const allowed = dbUser.role === UserRole.ADMIN && !dbUser.mustChangePassword;
        const selected = Object.values(UserRole).includes(requested) ? requested : previous;
        token.role = allowed && Object.values(UserRole).includes(selected)
          ? selected : dbUser.role;
        if (allowed && requested && token.role !== previous) {
          await recordAudit(token.id as string, previous as string, "WORKSPACE_SWITCH", "SESSION",
            String(previous) + " → " + token.role);
        }
      }
      return token;
    },
  },

  debug: process.env.NODE_ENV === "development",
};

export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);
