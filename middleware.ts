import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

type UserRole = "student" | "security" | "ambulance";

const roleToDashboardPath: Record<UserRole, string> = {
  student: "/dashboard/student",
  security: "/dashboard/teacher",
  ambulance: "/dashboard/ambulance",
};

function isDashboardPath(pathname: string) {
  return pathname.startsWith("/dashboard");
}

function resolveRoleFromPath(pathname: string): UserRole | null {
  if (pathname.startsWith("/dashboard/student")) return "student";
  if (pathname.startsWith("/dashboard/teacher")) return "security";
  if (pathname.startsWith("/dashboard/ambulance")) return "ambulance";
  return null;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isDashboardPath(pathname) && pathname !== "/signin" && pathname !== "/signup") {
    return NextResponse.next();
  }

  const token = request.cookies.get("auth_token")?.value;
  const role = request.cookies.get("auth_role")?.value as UserRole | undefined;

  if (isDashboardPath(pathname) && (!token || !role || !roleToDashboardPath[role])) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }

  if ((pathname === "/signin" || pathname === "/signup") && token && role && roleToDashboardPath[role]) {
    return NextResponse.redirect(new URL(roleToDashboardPath[role], request.url));
  }

  if (isDashboardPath(pathname) && role) {
    const expectedPath = roleToDashboardPath[role];
    const roleFromPath = resolveRoleFromPath(pathname);

    if (!roleFromPath || roleFromPath !== role) {
      return NextResponse.redirect(new URL(expectedPath, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/signin", "/signup", "/dashboard/:path*"],
};
