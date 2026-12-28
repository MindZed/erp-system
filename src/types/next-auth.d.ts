import { DefaultSession } from "next-auth";
import { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface User {
    role: UserRole;
    isActive?: boolean;
    mustChangePassword?: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      accountRole?: UserRole;
      isActive?: boolean;
      mustChangePassword?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
    isActive?: boolean;
    mustChangePassword?: boolean;
  }
}

declare module "*.css";
