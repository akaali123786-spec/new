"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function enrollStudent(
  studentId: string,
  gradeSectionId: string
) {
  await isAdmin();
  
  const academicYear = await getActiveAcademicYear();
  
  // Get the grade section to get gradeId and section
  const gradeSection = await db.gradeSection.findUnique({
    where: { id: gradeSectionId },
    include: {
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!gradeSection) {
    throw new Error("Grade section not found");
  }

  // Check if enrollment already exists for this academic year
  const existingEnrollment = await db.studentEnrollment.findUnique({
    where: {
      studentId_academicYearId: {
        studentId,
        academicYearId: academicYear.id,
      },
    },
  });

  try {
    const auth = await getAuthOrRedirect();
    let enrollment;
    let isNew = false;

    if (existingEnrollment) {
      // Update existing enrollment
      enrollment = await db.studentEnrollment.update({
        where: { id: existingEnrollment.id },
        data: {
          gradeId: gradeSection.gradeId,
          gradeSectionId: gradeSection.id,
          section: gradeSection.section,
        },
        include: {
          student: {
            include: {
              grade: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });
    } else {
      // Create new enrollment
      isNew = true;
      enrollment = await db.studentEnrollment.create({
        data: {
          studentId,
          academicYearId: academicYear.id,
          gradeId: gradeSection.gradeId,
          gradeSectionId: gradeSection.id,
          section: gradeSection.section,
        },
        include: {
          student: {
            include: {
              grade: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });
    }

    await logSuccess(isNew ? "CREATE" : "UPDATE", "StudentEnrollment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `${isNew ? "Enrolled" : "Updated enrollment for"} student "${enrollment.student.firstName} ${enrollment.student.lastName}" (${enrollment.student.primaryEmail || "N/A"}) to grade section "${gradeSection.grade.name}-${gradeSection.section}" in academic year "${academicYear.year}"`,
      metadata: {
        enrollmentId: enrollment.id,
        studentId,
        studentName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
        studentEmail: enrollment.student.primaryEmail,
        gradeId: gradeSection.gradeId,
        gradeName: gradeSection.grade.name,
        gradeSectionId: gradeSection.id,
        section: gradeSection.section,
        academicYearId: academicYear.id,
        academicYear: academicYear.year,
        rollNumber: enrollment.rollNumber,
      },
    });

    return {
      id: enrollment.student.id,
      firstName: enrollment.student.firstName,
      lastName: enrollment.student.lastName,
      displayName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
      email: enrollment.student.primaryEmail,
      rollNumber: enrollment.rollNumber,
      grade: enrollment.student.grade?.name || gradeSection.grade.name,
      section: enrollment.section || gradeSection.section,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "StudentEnrollment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to enroll student: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

