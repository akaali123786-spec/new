"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function transferStudent(
  enrollmentId: string,
  toGradeSectionId: string
) {
  await isAdmin();
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  // Get current enrollment
  const currentEnrollment = await db.studentEnrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      student: true,
      grade: true,
      gradeSection: true,
    },
  });

  if (!currentEnrollment) {
    throw new Error("Enrollment not found");
  }

  // Get target grade section
  const targetSection = await db.gradeSection.findUnique({
    where: { id: toGradeSectionId },
    include: {
      grade: true,
      academicYear: true,
    },
  });

  if (!targetSection) {
    throw new Error("Target section not found");
  }

  // Check if target section is in the same academic year (transfer) or different (promotion)
  if (targetSection.academicYearId !== academicYear.id) {
    throw new Error("Cannot transfer to a different academic year. Use promotion instead.");
  }

  try {
    const auth = await getAuthOrRedirect();
    // Update enrollment
    const updatedEnrollment = await db.studentEnrollment.update({
      where: { id: enrollmentId },
      data: {
        gradeId: targetSection.gradeId,
        gradeSectionId: targetSection.id,
        section: targetSection.section,
      },
      include: {
        student: true,
        grade: true,
      },
    });

    await logSuccess("UPDATE", "StudentEnrollment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Transferred student "${updatedEnrollment.student.firstName} ${updatedEnrollment.student.lastName}" (${updatedEnrollment.student.primaryEmail || "N/A"}) from grade section "${currentEnrollment.grade.name}-${currentEnrollment.section || ""}" to "${targetSection.grade.name}-${targetSection.section}"`,
      metadata: {
        enrollmentId,
        studentId: updatedEnrollment.student.id,
        studentName: `${updatedEnrollment.student.firstName} ${updatedEnrollment.student.lastName}`,
        studentEmail: updatedEnrollment.student.primaryEmail,
        fromGrade: currentEnrollment.grade.name,
        fromGradeId: currentEnrollment.gradeId,
        fromSection: currentEnrollment.section,
        toGrade: targetSection.grade.name,
        toGradeId: targetSection.gradeId,
        toSection: targetSection.section,
      },
    });

    return {
      id: updatedEnrollment.student.id,
      firstName: updatedEnrollment.student.firstName,
      lastName: updatedEnrollment.student.lastName,
      displayName: `${updatedEnrollment.student.firstName} ${updatedEnrollment.student.lastName}`,
      fromGrade: currentEnrollment.grade.name,
      fromSection: currentEnrollment.section || "",
      toGrade: targetSection.grade.name,
      toSection: targetSection.section,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "StudentEnrollment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to transfer student: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

