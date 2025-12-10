"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function createGrade(name: string) {
  await isAdmin();

  if (!name.trim()) {
    throw new Error("Grade name is required");
  }

  // Check if grade with same name already exists
  const existing = await db.grade.findFirst({
    where: {
      name: name.trim(),
    },
  });

  if (existing) {
    throw new Error(`Grade "${name.trim()}" already exists`);
  }

  try {
    const auth = await getAuthOrRedirect();
    const grade = await db.grade.create({
      data: {
        name: name.trim(),
      },
    });

    await logSuccess("CREATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created new grade: "${grade.name}"`,
      metadata: { gradeId: grade.id, gradeName: grade.name },
    });

    return {
      id: grade.id,
      name: grade.name,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create grade: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

