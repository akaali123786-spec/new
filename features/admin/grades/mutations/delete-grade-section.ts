"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function deleteGradeSection(gradeSectionId: string) {
  await isAdmin();

  // Check if grade section exists
  const gradeSection = await db.gradeSection.findUnique({
    where: { id: gradeSectionId },
    include: {
      studentEnrollments: {
        take: 1,
      },
      grade: true,
      academicYear: true,
    },
  });

  if (!gradeSection) {
    throw new Error("Grade section not found");
  }

  // Check if section has any enrollments
  if (gradeSection.studentEnrollments.length > 0) {
    throw new Error(
      `Cannot delete section "${gradeSection.section}" with existing student enrollments. Please remove or transfer students first.`
    );
  }

  try {
    const auth = await getAuthOrRedirect();
    const sectionInfo = {
      grade: gradeSection.grade.name,
      section: gradeSection.section,
      academicYear: gradeSection.academicYear.year,
    };
    
    await db.gradeSection.delete({
      where: { id: gradeSectionId },
    });

    await logSuccess("DELETE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted section "${sectionInfo.section}" from grade "${sectionInfo.grade}" in academic year "${sectionInfo.academicYear}"`,
      metadata: { gradeSectionId, ...sectionInfo },
    });

    return {
      success: true,
      ...sectionInfo,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("DELETE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete grade section (ID: ${gradeSectionId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

