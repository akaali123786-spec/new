"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { lucia } from "@/lib/lucia/lucia";
import { signInSchema } from "@/features/auth/schema";
import { DASHBOARD_ROUTES } from "@/lib/school_constants";
import { UserRole } from "@prisma/client";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type SignInInput = {
  email: string;
  password: string; 
};

export async function signIn({ email, password }: SignInInput): Promise<{ ok: true; role: string } | { ok: false; message: string }> {
  const parsed = signInSchema.safeParse({ email, password });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, message: first?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.password) {
    // Log failed login attempt
    await logFailure("LOGIN", "User", {
      userEmail: email,
      details: "Login failed: User not found or no password set",
    });
    return { ok: false, message: "Incorrect email or password" };
  }

  const isValid = user.password === password;
  if (!isValid) {
    // Log failed login attempt
    await logFailure("LOGIN", "User", {
      userId: user.id,
      userEmail: email,
      details: "Login failed: Invalid password",
    });
    return { ok: false, message: "Incorrect email or password" };
  }

  // Update last login timestamp
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() },
  });

  const session = await lucia.createSession(user.id, {});
  const sessionCookie = lucia.createSessionCookie(session.id);
  const cookieStore = await cookies();
  cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);

  // Log successful login
  await logSuccess("LOGIN", "User", {
    userId: user.id,
    userEmail: email,
    details: `User logged in with role: ${user.role}`,
    metadata: { role: user.role },
  });

  // Redirect based on user role
  const dashboardPath = user.role === UserRole.ADMIN 
    ? DASHBOARD_ROUTES.admin
    : user.role === UserRole.TEACHER 
    ? DASHBOARD_ROUTES.teacher
    : DASHBOARD_ROUTES.student;
  
  redirect(dashboardPath);
}


