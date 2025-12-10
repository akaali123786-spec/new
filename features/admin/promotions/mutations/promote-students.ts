"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

interface PromoteStudentParams {
  studentId: string;
  fromEnrollmentId: string;
  toGradeId: string;
  toGradeSectionId: string;
  toAcademicYearId: string;
  notes?: string;
}

export async function promoteStudents(
  promotions: PromoteStudentParams[]
) {
  await isAdmin();
  const { user } = await getAuthOrRedirect(true);
  
  const currentAcademicYear = await getActiveAcademicYear();
  
  // Validate all promotions
  for (const promotion of promotions) {
    // Get from enrollment
    const fromEnrollment = await db.studentEnrollment.findUnique({
      where: { id: promotion.fromEnrollmentId },
      include: {
        student: true,
        grade: true,
        gradeSection: true,
        academicYear: true,
      },
    });

    if (!fromEnrollment) {
      throw new Error(`Enrollment not found for student ${promotion.studentId}`);
    }

    if (fromEnrollment.studentId !== promotion.studentId) {
      throw new Error(`Student ID mismatch for enrollment ${promotion.fromEnrollmentId}`);
    }

    // Get to grade section
    const toGradeSection = await db.gradeSection.findUnique({
      where: { id: promotion.toGradeSectionId },
      include: {
        grade: true,
        academicYear: true,
      },
    });

    if (!toGradeSection) {
      throw new Error(`Target grade section not found: ${promotion.toGradeSectionId}`);
    }

    if (toGradeSection.gradeId !== promotion.toGradeId) {
      throw new Error(`Grade ID mismatch for section ${promotion.toGradeSectionId}`);
    }

    if (toGradeSection.academicYearId !== promotion.toAcademicYearId) {
      throw new Error(`Academic year mismatch for section ${promotion.toGradeSectionId}`);
    }

    // Check if student already enrolled in target year
    const existingEnrollment = await db.studentEnrollment.findUnique({
      where: {
        studentId_academicYearId: {
          studentId: promotion.studentId,
          academicYearId: promotion.toAcademicYearId,
        },
      },
    });

    if (existingEnrollment) {
      throw new Error(
        `Student ${fromEnrollment.student.firstName} ${fromEnrollment.student.lastName} is already enrolled in academic year ${toGradeSection.academicYear.year}`
      );
    }
  }

  // Perform all promotions in a single transaction
  const results = await db.$transaction(async (tx) => {
    const promotionResults = [];

    for (const promotion of promotions) {
      // Get from enrollment details
      const fromEnrollment = await tx.studentEnrollment.findUniqueOrThrow({
        where: { id: promotion.fromEnrollmentId },
        include: {
          student: true,
          grade: true,
          gradeSection: true,
          academicYear: true,
        },
      });

      // Get to grade section details
      const toGradeSection = await tx.gradeSection.findUniqueOrThrow({
        where: { id: promotion.toGradeSectionId },
        include: {
          grade: true,
          academicYear: true,
        },
      });

      // Create new enrollment in target academic year
      const newEnrollment = await tx.studentEnrollment.create({
        data: {
          studentId: promotion.studentId,
          academicYearId: promotion.toAcademicYearId,
          gradeId: promotion.toGradeId,
          gradeSectionId: promotion.toGradeSectionId,
          section: toGradeSection.section,
        },
      });

      // Create promotion record
      const promotionRecord = await tx.studentPromotion.create({
        data: {
          studentId: promotion.studentId,
          fromAcademicYearId: fromEnrollment.academicYearId,
          toAcademicYearId: promotion.toAcademicYearId,
          fromGradeId: fromEnrollment.gradeId,
          toGradeId: promotion.toGradeId,
          fromGradeSectionId: fromEnrollment.gradeSectionId,
          toGradeSectionId: promotion.toGradeSectionId,
          fromSection: fromEnrollment.section,
          toSection: toGradeSection.section,
          promotedBy: user.id,
          notes: promotion.notes || null,
        },
      });

      promotionResults.push({
        studentId: promotion.studentId,
        studentName: `${fromEnrollment.student.firstName} ${fromEnrollment.student.lastName}`,
        from: {
          academicYear: fromEnrollment.academicYear.year,
          grade: fromEnrollment.grade.name,
          section: fromEnrollment.section || "",
        },
        to: {
          academicYear: toGradeSection.academicYear.year,
          grade: toGradeSection.grade.name,
          section: toGradeSection.section,
        },
        promotionId: promotionRecord.id,
        enrollmentId: newEnrollment.id,
      });
    }

    return promotionResults;
  });

  try {
    // Get promotion details for logging
    const promotionDetails = await Promise.all(
      results.map(async (r) => {
        const student = await db.student.findUnique({
          where: { id: r.studentId },
          select: { firstName: true, lastName: true },
        });
        return {
          studentId: r.studentId,
          studentName: student ? `${student.firstName} ${student.lastName}` : r.studentId,
        };
      })
    );

    const studentNames = promotionDetails.map(d => d.studentName).slice(0, 5).join(", ");
    const remainingCount = promotionDetails.length > 5 ? ` and ${promotionDetails.length - 5} more` : "";

    await logSuccess("UPDATE", "StudentEnrollment", {
      userId: user.id,
      userEmail: user.email,
      details: `Promoted ${results.length} student(s) to new academic year: ${studentNames}${remainingCount}`,
      metadata: {
        promotionCount: results.length,
        studentIds: results.map(r => r.studentId),
        studentNames: promotionDetails.map(d => d.studentName),
        enrollmentIds: results.map(r => r.enrollmentId),
      },
    });
  } catch (logError) {
    console.error("Failed to log promotions:", logError);
  }

  return results;
}

