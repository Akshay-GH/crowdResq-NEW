"use client";

import type { UserRole } from "@/lib/auth";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

const AUTH_TOKEN_KEY = "token";
const AUTH_USER_KEY = "auth_user";

export function getDashboardPathForRole(role: UserRole): string {
  if (role === "security") return "/dashboard/teacher";
  return `/dashboard/${role}`;
}

export function saveAuthSession(token: string, user: AuthUser) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const maxAge = 60 * 60 * 24;
  document.cookie = `auth_token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  document.cookie = `auth_role=${encodeURIComponent(user.role)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function getAuthUser(): AuthUser | null {
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  localStorage.removeItem("user");

  document.cookie = "auth_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie = "auth_role=; Path=/; Max-Age=0; SameSite=Lax";
}
