"use server";

import { redirect } from "next/navigation";
import { getAuthOrRedirect } from "./get-auth-or-redirect";
import { DASHBOARD_ROUTES } from "@/lib/school_constants";

/**
 * Guard that ensures the current user is an admin.
 * - If unauthenticated → redirects to login.
 * - If authenticated but not ADMIN → redirects to that role's dashboard (or /dashboard).
 * - If ADMIN → returns true and allows rendering to continue.
 */
export async function isAdmin() {
  const { user } = await getAuthOrRedirect(true);

  if (!user) {
    return redirect("/auth/login");
  }

  if (user.role !== "ADMIN") {
    const roleKey = user.role.toLowerCase() as keyof typeof DASHBOARD_ROUTES;
    const fallbackRoute = "/auth/login" as const;
    const targetRoute = DASHBOARD_ROUTES[roleKey] ?? fallbackRoute;

    return redirect(targetRoute);
  }

  return true;
}