import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { UserRole } from "@prisma/client";

const { auth } = NextAuth(authConfig);

const ADMIN_ROUTES = ["/dashboard/admin"];
const MANAGER_OR_ADMIN_ROUTES = [
  "/dashboard/clients",
  "/dashboard/billing",
  "/dashboard/leads",
];

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self)"
  );
  return response;
}

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const user = session?.user;

  // 1. Protect /dashboard routes
  if (pathname.startsWith("/dashboard")) {
    if (!user?.id) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }

    if (user.isActive === false) {
      const loginUrl = new URL("/login?error=deactivated", req.url);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }

    const role = user.role as UserRole | undefined;

    if (ADMIN_ROUTES.some((prefix) => pathname.startsWith(prefix))) {
      if (role !== UserRole.ADMIN) {
        return applySecurityHeaders(
          NextResponse.redirect(new URL("/unauthorized", req.url))
        );
      }
    }

    if (MANAGER_OR_ADMIN_ROUTES.some((prefix) => pathname.startsWith(prefix))) {
      if (role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
        return applySecurityHeaders(
          NextResponse.redirect(new URL("/unauthorized", req.url))
        );
      }
    }
  }

  return applySecurityHeaders(NextResponse.next());
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/unauthorized",
  ],
};
