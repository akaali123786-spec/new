"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function updateGradeSection(
  gradeSectionId: string,
  section: string
) {
  await isAdmin();

  if (!section.trim()) {
    throw new Error("Section name is required");
  }

  // Get the grade section
  const gradeSection = await db.gradeSection.findUnique({
    where: { id: gradeSectionId },
    include: {
      grade: true,
      academicYear: true,
    },
  });

  if (!gradeSection) {
    throw new Error("Grade section not found");
  }

  const normalizedSection = section.trim().toUpperCase();

  // Check if another section with the same name already exists for this grade and academic year
  const duplicate = await db.gradeSection.findFirst({
    where: {
      gradeId: gradeSection.gradeId,
      academicYearId: gradeSection.academicYearId,
      section: normalizedSection,
      id: { not: gradeSectionId },
    },
  });

  if (duplicate) {
    throw new Error(
      `Section "${normalizedSection}" already exists for ${gradeSection.grade.name} in ${gradeSection.academicYear.year}`
    );
  }

  try {
    const auth = await getAuthOrRedirect();
    const oldSection = gradeSection.section;
    
    // Update the section
    const updated = await db.gradeSection.update({
      where: { id: gradeSectionId },
      data: {
        section: normalizedSection,
      },
      include: {
        grade: {
          select: {
            id: true,
            name: true,
          },
        },
        academicYear: {
          select: {
            id: true,
            year: true,
          },
        },
      },
    });

    // Update all related enrollments to reflect the new section name
    await db.studentEnrollment.updateMany({
      where: {
        gradeSectionId: gradeSectionId,
      },
      data: {
        section: normalizedSection,
      },
    });

    await logSuccess("UPDATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated section name from "${oldSection}" to "${updated.section}" for grade "${updated.grade.name}" in academic year "${updated.academicYear.year}"`,
      metadata: { gradeSectionId, oldSection, newSection: updated.section, gradeId: updated.grade.id, gradeName: updated.grade.name, academicYear: updated.academicYear.year },
    });

    return {
      id: updated.id,
      section: updated.section,
      grade: updated.grade.name,
      academicYear: updated.academicYear.year,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update grade section (ID: ${gradeSectionId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

