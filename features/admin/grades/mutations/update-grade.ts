"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function updateGrade(gradeId: string, name: string) {
  await isAdmin();

  if (!name.trim()) {
    throw new Error("Grade name is required");
  }

  // Check if grade exists
  const existingGrade = await db.grade.findUnique({
    where: { id: gradeId },
  });

  if (!existingGrade) {
    throw new Error("Grade not found");
  }

  // Check if another grade with the same name already exists
  const duplicate = await db.grade.findFirst({
    where: {
      name: name.trim(),
      id: { not: gradeId },
    },
  });

  if (duplicate) {
    throw new Error(`Grade "${name.trim()}" already exists`);
  }

  try {
    const auth = await getAuthOrRedirect();
    const grade = await db.grade.update({
      where: { id: gradeId },
      data: {
        name: name.trim(),
      },
    });

    await logSuccess("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated grade name from "${existingGrade.name}" to "${grade.name}"`,
      metadata: { gradeId: grade.id, oldName: existingGrade.name, newName: grade.name },
    });

    return {
      id: grade.id,
      name: grade.name,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update grade (ID: ${gradeId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

