import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { recordAudit } from "@/lib/audit";

export const authOptions: NextAuthConfig = {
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

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.hashedPassword) {
          await recordAudit(
            "SYSTEM",
            "GUEST",
            "AUTH_FAILURE",
            "LOGIN_FORM",
            `Failed login attempt: Email ${credentials.email} not found.`
          );
          throw new Error("Invalid Email or Password!");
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

  session: {
    strategy: "jwt",
  },

  secret: process.env.AUTH_SECRET,

  pages: {
    signIn: "/login",
  },

  // --- 🛡️ HARDENED EVENT MONITORING ---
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
      // 🕵️ TACTICAL FIX: During signOut, the session is often null.
      // We extract data from the 'token' which is the last object to be cleared.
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
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },

  debug: process.env.NODE_ENV === "development",
};

export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);