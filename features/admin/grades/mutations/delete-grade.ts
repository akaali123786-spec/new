"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function deleteGrade(gradeId: string) {
  await isAdmin();

  // Check if grade exists
  const grade = await db.grade.findUnique({
    where: { id: gradeId },
    include: {
      studentEnrollments: {
        take: 1,
      },
      gradeSections: {
        take: 1,
      },
    },
  });

  if (!grade) {
    throw new Error("Grade not found");
  }

  // Check if grade has any enrollments
  if (grade.studentEnrollments.length > 0) {
    throw new Error("Cannot delete grade with existing student enrollments");
  }

  // Check if grade has any sections
  if (grade.gradeSections.length > 0) {
    throw new Error("Cannot delete grade with existing sections. Please delete all sections first.");
  }

  try {
    const auth = await getAuthOrRedirect();
    const gradeName = grade.name;
    
    await db.grade.delete({
      where: { id: gradeId },
    });

    await logSuccess("DELETE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted grade: "${gradeName}"`,
      metadata: { gradeId, gradeName },
    });

    return { success: true };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("DELETE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete grade (ID: ${gradeId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

