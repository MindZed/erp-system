import type { NextAuthConfig } from "next-auth";
import { UserRole } from "@prisma/client";

/**
 * Edge-compatible NextAuth configuration (no Prisma / Node-only imports).
 * Shared by both src/middleware.ts (Edge) and src/auth.ts (Node.js).
 */
export const authConfig = {
  providers: [],
  session: {
    strategy: "jwt",
  },
  secret: process.env.AUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as any).role as UserRole;
        token.isActive = (user as any).isActive ?? true;
        token.mustChangePassword = (user as any).mustChangePassword ?? false;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.accountRole = (token.accountRole ?? token.role) as UserRole;
        session.user.isActive = Boolean(token.isActive ?? true);
        session.user.mustChangePassword = Boolean(token.mustChangePassword ?? false);
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
